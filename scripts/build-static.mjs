// Post-build step: writes sitemap.xml and a pre-rendered HTML file for every public page.
//
// The site is a client-side React app, so without this step every URL returns the same empty
// shell with the homepage title and canonical. Here each route gets its own <title>, meta
// description, canonical, Open Graph tags, JSON-LD and a readable copy of the page content inside
// #root. React replaces that markup when it starts, so visitors see the normal app.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { loadEnv } from 'vite'

const siteUrl = 'https://pakjobinfo.com'
const siteName = 'PakJobInfo'
const distDirectory = path.resolve('dist')
const activeJobStatuses = ['Published', 'Open', 'Closing Soon', 'Coming Soon']
const staticPageSlugs = ['about', 'contact', 'disclaimer', 'privacy-policy', 'terms', 'editorial-policy']

// Keep in sync with src/lib/categoryPath.ts
const shortCategoryPaths = {
  government: '/government',
  'government-jobs': '/government',
  private: '/private',
  'private-jobs': '/private',
  internship: '/internship',
  apprenticeship: '/apprenticeship',
  police: '/police',
  banking: '/banking',
  teaching: '/teaching',
  healthcare: '/healthcare',
  engineering: '/engineering',
  it: '/it',
  other: '/other',
}
const categoryPath = (slug) => shortCategoryPaths[slug] ?? `/category/${slug}`
// Public URLs end with a slash (/about/): the host serves /about/index.html for them.
const slashUrl = (route) => (route === '/' || route.endsWith('/') ? route : `${route}/`)

// ---------- helpers ----------

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

const escapeXml = escapeHtml

const allowedTags = new Set(['a', 'b', 'blockquote', 'br', 'div', 'em', 'h2', 'h3', 'i', 'li', 'ol', 'p', 'span', 'strong', 'u', 'ul'])
const voidTags = new Set(['br'])

function safeHref(value) {
  const href = String(value ?? '').trim().replaceAll('&amp;', '&')
  if (href.startsWith('/') && !href.startsWith('//') && !href.includes('\\')) return href
  try {
    const url = new URL(href)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : ''
  } catch {
    return ''
  }
}

// Minimal allow-list sanitiser for admin-written rich text (mirrors src/lib/sanitizeRichText.ts).
function sanitizeRichText(html, { allowLinks = true } = {}) {
  const source = String(html ?? '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed|template|noscript)\b[\s\S]*?<\/\1\s*>/gi, '')
  let output = ''
  // Each entry remembers the source tag and the HTML that closes what was written for it.
  const open = []
  const tagPattern = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g
  const attribute = (attributes, name) => attributes.match(new RegExp(`${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))?.slice(2).find(Boolean) ?? ''
  let lastIndex = 0
  for (const match of source.matchAll(tagPattern)) {
    output += textToHtml(source.slice(lastIndex, match.index))
    lastIndex = match.index + match[0].length
    const tag = match[1].toLowerCase()
    if (match[0].startsWith('</')) {
      const position = open.findLastIndex((entry) => entry.tag === tag)
      if (position === -1) continue
      while (open.length > position) output += open.pop().close
      continue
    }
    if (voidTags.has(tag)) {
      if (allowedTags.has(tag)) output += `<${tag}>`
      continue
    }
    if (match[0].endsWith('/>')) continue

    // Inline styles used by Google Docs/Word become real formatting tags.
    const style = attribute(match[2], 'style').toLowerCase()
    const weight = style.match(/font-weight\s*:\s*([a-z0-9]+)/)?.[1] ?? ''
    const isBold = weight === 'bold' || Number(weight) >= 600
    const isNormalWeight = weight === 'normal' || /^[1-4]00$/.test(weight)
    const styleTags = [
      isBold && !['b', 'strong', 'h2', 'h3'].includes(tag) ? 'strong' : '',
      /font-style\s*:\s*italic/.test(style) && !['i', 'em'].includes(tag) ? 'em' : '',
      /text-decoration[a-z-]*\s*:[^;]*underline/.test(style) && tag !== 'u' ? 'u' : '',
    ].filter(Boolean)

    let opening = ''
    let close = ''
    const keepTag = allowedTags.has(tag) && !(tag === 'a' && !allowLinks) && !(['b', 'strong'].includes(tag) && isNormalWeight) && tag !== 'span'
    if (keepTag && tag === 'a') {
      const href = safeHref(attribute(match[2], 'href'))
      if (href) {
        opening = `<a href="${escapeHtml(href.startsWith('/') && !/[?#.]/.test(href) ? slashUrl(href) : href)}"${href.startsWith('/') ? '' : ' target="_blank" rel="noopener noreferrer"'}>`
        close = '</a>'
      }
    } else if (keepTag) {
      opening = `<${tag}>`
      close = `</${tag}>`
    }
    for (const styleTag of styleTags) {
      opening += `<${styleTag}>`
      close = `</${styleTag}>${close}`
    }
    output += opening
    open.push({ tag, close })
  }
  output += textToHtml(source.slice(lastIndex))
  while (open.length) output += open.pop().close
  return output
}

// Text between tags is already HTML-encoded by the editor; only stray "<" or ">" need escaping.
function textToHtml(text) {
  return text.replaceAll('<', '&lt;').replaceAll('>', '&gt;').replace(/\r\n?|\n/g, '<br>')
}

function plainText(html) {
  return String(html ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replace(/\s+/g, ' ')
    .trim()
}

function shortDescription(text) {
  const clean = plainText(text)
  if (clean.length <= 160) return clean
  return `${clean.slice(0, 157).replace(/\s+\S*$/, '')}...`
}

function normalizeImageUrl(value) {
  const trimmed = String(value ?? '').trim()
  if (!trimmed) return ''
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return `${siteUrl}${trimmed}`
  try {
    const url = new URL(trimmed)
    if (url.hostname === 'drive.google.com' || url.hostname === 'www.drive.google.com') {
      const fileId = url.pathname.match(/\/file\/d\/([^/]+)/)?.[1] ?? url.searchParams.get('id')
      if (fileId) return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1200`
    }
    return url.protocol === 'https:' || url.protocol === 'http:' ? trimmed : ''
  } catch {
    return ''
  }
}

function pakistanToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}

const today = pakistanToday()
const isJobUnavailable = (job) => ['Closed', 'Expired', 'Draft'].includes(job.status) || (Boolean(job.deadline) && job.deadline < today)
const byNewest = (a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? ''))
const day = (value) => String(value ?? '').slice(0, 10)
const jsonLd = (data) => `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`

// ---------- data ----------

const env = { ...loadEnv('production', process.cwd(), 'VITE_'), ...process.env }
const data = { jobs: [], blogs: [], categories: [], pages: [], updates: [] }

if (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY) {
  const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)
  const queries = {
    jobs: supabase.from('jobs').select('*').neq('status', 'Draft'),
    blogs: supabase.from('blogs').select('*').eq('status', 'Published'),
    categories: supabase.from('categories').select('slug, name, description').order('name'),
    pages: supabase.from('static_pages').select('*'),
    updates: supabase.from('academic_updates').select('*').eq('status', 'Published'),
  }
  await Promise.all(Object.entries(queries).map(async ([key, query]) => {
    const { data: rows, error } = await query
    if (error) console.warn(`Could not load ${key}: ${error.message}`)
    else data[key] = (rows ?? []).sort(byNewest)
  }))
} else {
  console.warn('Supabase env is missing; only static pages will be pre-rendered.')
}

// ---------- page template ----------

const template = await readFile(path.join(distDirectory, 'index.html'), 'utf8')
if (!template.includes('<!--prerender:start-->') || !template.includes('<!--prerender:end-->')) {
  throw new Error('dist/index.html is missing the <!--prerender:start/end--> markers.')
}

const navLinks = [
  ['/', 'Home'], ['/jobs', 'All Jobs'],
  ...data.categories.map((category) => [categoryPath(category.slug), category.name]),
  ['/admissions', 'Admissions'], ['/results', 'Results'], ['/blogs', 'Blogs'], ['/about', 'About'], ['/contact', 'Contact'],
]
const footerLinks = [
  ['/about', 'About Us'], ['/contact', 'Contact Us'], ['/privacy-policy', 'Privacy Policy'],
  ['/terms', 'Terms & Conditions'], ['/disclaimer', 'Disclaimer'], ['/editorial-policy', 'Editorial Policy'],
]
const linkList = (links, className) => links.map(([href, label]) => `<a href="${escapeHtml(slashUrl(href))}" class="${className}">${escapeHtml(label)}</a>`).join('')

function shell(main) {
  return `
      <div class="min-h-screen bg-slate-50 text-slate-800">
        <header class="mx-3 mt-3 rounded-[1.5rem] bg-[#012b20] px-4 py-4 text-white sm:mx-5 lg:mx-8">
          <div class="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2">
            <a href="/" class="mr-4 text-xl font-black">${siteName}</a>
            <nav aria-label="Main navigation" class="flex flex-wrap gap-x-3 gap-y-1 text-sm">${linkList(navLinks, 'text-emerald-50 hover:underline')}</nav>
          </div>
        </header>
        <main class="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">${main}</main>
        <footer class="bg-[#013d2d] px-4 py-8 text-sm text-emerald-50">
          <div class="mx-auto max-w-7xl">
            <p class="max-w-2xl">We are an independent job information and updates website, not a government body. We share information from official sources for public awareness only and are not affiliated with any government department, recruitment agency or hiring authority.</p>
            <nav aria-label="Footer navigation" class="mt-4 flex flex-wrap gap-x-4 gap-y-2">${linkList(footerLinks, 'hover:underline')}</nav>
            <p class="mt-4 text-emerald-100/80">&copy; ${new Date().getFullYear()} ${siteName}. All rights reserved.</p>
          </div>
        </footer>
      </div>
    `
}

function setMeta(html, attribute, key, value) {
  const tag = `<meta ${attribute}="${key}" content="${escapeHtml(value)}" />`
  const pattern = new RegExp(`<meta ${attribute}="${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}" content="[^"]*"\\s*/?>`)
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace('</head>', `    ${tag}\n  </head>`)
}

function renderPage({ route, title, description, main, robots = 'index,follow', type = 'website', image, structuredData = [] }) {
  const canonical = `${siteUrl}${slashUrl(route)}`
  const metaDescription = shortDescription(description)
  let html = template
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
  html = html.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${escapeHtml(canonical)}" />`)
  html = setMeta(html, 'name', 'description', metaDescription)
  html = setMeta(html, 'name', 'robots', robots.startsWith('index') ? `${robots},max-image-preview:large` : robots)
  html = setMeta(html, 'property', 'og:title', title)
  html = setMeta(html, 'property', 'og:description', metaDescription)
  html = setMeta(html, 'property', 'og:type', type)
  html = setMeta(html, 'property', 'og:url', canonical)
  html = setMeta(html, 'name', 'twitter:title', title)
  html = setMeta(html, 'name', 'twitter:description', metaDescription)
  html = setMeta(html, 'name', 'twitter:card', image ? 'summary_large_image' : 'summary')
  // Pages without their own image share the site logo.
  html = setMeta(html, 'property', 'og:image', image || `${siteUrl}/icon-512.png`)
  html = setMeta(html, 'name', 'twitter:image', image || `${siteUrl}/icon-512.png`)
  if (structuredData.length) html = html.replace('</head>', `    ${structuredData.map(jsonLd).join('\n    ')}\n  </head>`)
  const start = html.indexOf('<!--prerender:start-->') + '<!--prerender:start-->'.length
  const end = html.indexOf('<!--prerender:end-->')
  return html.slice(0, start) + shell(main) + html.slice(end)
}

const pages = new Map()
function addPage(options) {
  pages.set(options.route, renderPage(options))
}

// Disclaimer shown on job, admission and result pages (same message as src/components/PublicInfoNotice.tsx).
const publicNotice = `
          <aside class="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950">
            <p class="font-bold">Please note</p>
            <p class="mt-1">PakJobInfo is an independent website, not a government department, and is not linked to any recruiting organisation. We share information taken from official sources for public awareness only. We do not recruit or charge anyone. Check the official notice and apply only through the official link.</p>
            <p lang="ur" dir="rtl" class="mt-2">یہ سرکاری ویب سائٹ نہیں ہے۔ ہم صرف سرکاری ذرائع سے لی گئی معلومات عوامی آگاہی کے لیے شائع کرتے ہیں۔ درخواست ہمیشہ سرکاری لنک سے دیں اور کسی کو نوکری کے لیے پیسے نہ دیں۔</p>
          </aside>`

const heading = (eyebrow, title, intro = '') => `
          <p class="text-sm font-semibold uppercase tracking-[0.2em] text-[#005b3f]">${escapeHtml(eyebrow)}</p>
          <h1 class="mt-2 text-3xl font-black text-slate-900">${escapeHtml(title)}</h1>
          ${intro ? `<p class="mt-3 max-w-3xl leading-7 text-slate-600">${escapeHtml(intro)}</p>` : ''}`

const jobItem = (job) => `
            <li class="rounded-2xl border border-slate-200 bg-white p-4">
              <a href="/jobs/${encodeURIComponent(job.slug)}/" class="text-lg font-bold text-slate-900 hover:underline">${escapeHtml(job.title)}</a>
              <p class="text-sm text-slate-600">${escapeHtml(job.department)}${job.city ? ` &middot; ${escapeHtml(job.city)}` : ''}</p>
              <p class="mt-1 text-sm text-slate-500">${escapeHtml(job.vacancies ?? 1)} vacancies &middot; Last date: ${escapeHtml(job.deadline)}</p>
            </li>`

const updateItem = (item) => `
            <li class="rounded-2xl border border-slate-200 bg-white p-4">
              <a href="/${item.kind}/#update-${encodeURIComponent(item.external_id ?? item.id)}" class="text-lg font-bold text-slate-900 hover:underline">${escapeHtml(item.title)}</a>
              <p class="text-sm text-slate-600">${item.kind === 'results' ? 'Result' : 'Admission'}${item.department ? ` &middot; ${escapeHtml(item.department)}` : ''}</p>
            </li>`

const articleItem = (blog) => `
            <li class="rounded-2xl border border-slate-200 bg-white p-4">
              <a href="/blogs/${encodeURIComponent(blog.slug)}/" class="text-lg font-bold text-slate-900 hover:underline">${escapeHtml(blog.title)}</a>
              <p class="mt-1 text-sm leading-6 text-slate-600">${escapeHtml(shortDescription(blog.excerpt))}</p>
            </li>`

const list = (items, render, empty) => items.length
  ? `<ul class="mt-6 grid gap-4 sm:grid-cols-2">${items.map(render).join('')}</ul>`
  : `<p class="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">${escapeHtml(empty)}</p>`

const activeJobs = data.jobs.filter((job) => !isJobUnavailable(job))
const closedJobs = data.jobs.filter((job) => isJobUnavailable(job) && job.status !== 'Draft').sort((a, b) => String(b.deadline).localeCompare(String(a.deadline)))
const organization = { '@type': 'Organization', name: siteName, url: `${siteUrl}/`, logo: `${siteUrl}/icon-512.png` }
const breadcrumbs = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, route], index) => ({ '@type': 'ListItem', position: index + 1, name, item: `${siteUrl}${slashUrl(route)}` })),
})

// ---------- routes ----------

addPage({
  route: '/',
  title: 'Government & Private Jobs, Admissions & Results | PakJobInfo',
  description: 'Find latest government and private jobs in Pakistan, plus admissions, exam results and career guides. Check eligibility, deadlines and official application links.',
  structuredData: [{ '@context': 'https://schema.org', ...organization }],
  main: `
          ${heading('Jobs, admissions & results in Pakistan', 'Find the right job opportunity in Pakistan.', 'Government and private job notices, university admissions, exam results and step-by-step career guides, each with a link to the official source.')}
          <nav aria-label="Browse the website" class="mt-6 flex flex-wrap gap-2">${linkList([...data.categories.map((category) => [categoryPath(category.slug), category.name]), ['/admissions', 'Admissions'], ['/results', 'Results'], ['/blogs', 'Career guides']], 'rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#013d2d] hover:underline')}</nav>
          <h2 class="mt-10 text-2xl font-black text-slate-900">Latest jobs</h2>
          ${list(activeJobs.slice(0, 12), jobItem, 'New jobs will be published here soon.')}
          <h2 class="mt-10 text-2xl font-black text-slate-900">Latest admissions &amp; results</h2>
          ${list(data.updates.slice(0, 6), updateItem, 'New admissions and results will appear here soon.')}
          <h2 class="mt-10 text-2xl font-black text-slate-900">Latest guides &amp; articles</h2>
          ${list(data.blogs.slice(0, 6), articleItem, 'New guides will be published here soon.')}
          <h2 class="mt-10 text-2xl font-black text-slate-900">Job information you can verify</h2>
          <p class="mt-3 leading-7 text-slate-700">PakJobInfo collects public job advertisements, admission notices and exam results from Pakistani government departments, public service commissions, universities and private employers. For every post we summarise the eligibility, qualification, age limit, location and closing date, and link back to the original advertisement so you can confirm the details yourself.</p>
          <p class="mt-3 leading-7 text-slate-700">We are an independent information website. We do not recruit candidates, charge job seekers, or act on behalf of any hiring authority.</p>`,
})

addPage({
  route: '/jobs',
  title: 'Latest Government & Private Jobs in Pakistan | PakJobInfo',
  description: 'Search new government jobs, private jobs and internships in Pakistan. Check eligibility, locations, vacancies, deadlines and official application links.',
  main: `${heading('Jobs', 'Latest career opportunities')}${list(activeJobs, jobItem, 'No jobs are open right now. Please check back soon.')}${closedJobs.length ? `<h2 class="mt-10 text-2xl font-black text-slate-900">Closed jobs</h2><p class="mt-2 text-slate-600">The last date for these jobs has passed.</p>${list(closedJobs.slice(0, 24), jobItem, '')}` : ''}`,
})

addPage({
  route: '/blogs',
  title: 'Career Guides & Articles | PakJobInfo',
  description: 'Practical career guides and information about jobs and applications in Pakistan.',
  main: `${heading('Career insights', 'Guides & articles', 'Practical information about jobs, applications, and career opportunities in Pakistan.')}${list(data.blogs, articleItem, 'Articles are coming soon.')}`,
})

for (const category of data.categories) {
  const route = categoryPath(category.slug)
  const jobs = activeJobs.filter((job) => job.category_slug === category.slug)
  addPage({
    route,
    title: `${category.name} in Pakistan | PakJobInfo`,
    description: `Browse the latest ${String(category.name).toLowerCase()} in Pakistan. Check job requirements, locations, vacancies, deadlines and official application links.`,
    structuredData: [breadcrumbs([['Home', '/'], [category.name, route]])],
    main: `
          ${heading('Category', category.name)}
          <div class="rich-article mt-3 max-w-3xl text-slate-600">${sanitizeRichText(category.description)}</div>
          ${list(jobs, jobItem, 'No jobs are available in this category right now.')}`,
  })
}

const updateCopy = {
  admissions: { title: 'Admissions in Pakistan | Universities & Colleges', description: 'Find the latest university and college admissions in Pakistan. Review eligibility, application dates and official admission links.', heading: 'Admissions' },
  results: { title: 'Results in Pakistan | Exam Results & Check Links', description: 'Check the latest exam and recruitment results in Pakistan with official result links, announcement details and department sources.', heading: 'Results' },
}
for (const [kind, copy] of Object.entries(updateCopy)) {
  const updates = data.updates.filter((item) => item.kind === kind)
  addPage({
    route: `/${kind}`,
    title: `${copy.title} | PakJobInfo`,
    description: copy.description,
    main: `
          ${heading(copy.heading, copy.title, copy.description)}
          ${publicNotice}
          ${updates.length ? updates.map((item) => `
          <article class="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 class="text-xl font-bold text-slate-900">${escapeHtml(item.title)}</h2>
            ${item.department ? `<p class="text-sm text-slate-500">${escapeHtml(item.department)}</p>` : ''}
            <div class="rich-article mt-2 text-sm leading-6 text-slate-700">${sanitizeRichText(item.details)}</div>
            ${safeHref(item.source_url) ? `<p class="mt-2 text-sm"><a href="${escapeHtml(safeHref(item.source_url))}" target="_blank" rel="noopener noreferrer" class="font-semibold text-[#005b3f] hover:underline">Official source</a></p>` : ''}
          </article>`).join('') : `<p class="mt-6 text-slate-600">New updates will appear here.</p>`}`,
  })
}

for (const slug of staticPageSlugs) {
  const page = data.pages.find((item) => item.slug === slug)
  if (!page) continue
  const items = Array.isArray(page.content_list) ? page.content_list : []
  const actionHref = safeHref(page.action_href)
  addPage({
    route: `/${slug}`,
    title: `${page.title} | PakJobInfo`,
    description: page.intro,
    main: `
          <div class="rounded-3xl border border-slate-200 bg-white p-8">
            ${heading(siteName, page.title)}
            <div class="rich-article mt-4 text-lg leading-8 text-slate-700">${sanitizeRichText(page.intro)}</div>
            ${items.length ? `<ul class="mt-6 list-disc space-y-3 pl-5 text-slate-700">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : ''}
            ${actionHref && page.action_label ? `<p class="mt-8"><a href="${escapeHtml(actionHref)}" target="_blank" rel="noopener noreferrer" class="inline-flex rounded-full bg-[#013d2d] px-6 py-3 text-sm font-semibold text-white">${escapeHtml(page.action_label)}</a></p>` : ''}
            ${page.updated_at ? `<p class="mt-8 border-t border-slate-100 pt-4 text-sm text-slate-500">Last updated: ${escapeHtml(day(page.updated_at))}</p>` : ''}
          </div>`,
  })
}

const employmentTypes = { Regular: 'FULL_TIME', Contract: 'CONTRACTOR' }
for (const job of data.jobs) {
  if (!job.slug) continue
  const route = `/jobs/${encodeURIComponent(job.slug)}`
  const closed = isJobUnavailable(job)
  const category = data.categories.find((item) => item.slug === job.category_slug)
  const area = [job.city, job.province].filter(Boolean).join(', ')
  // The old stock photo counts as no image, so shares fall back to the site logo.
  const image = String(job.thumbnail_url ?? '').includes('photo-1522202176988-66273c2fd55f') ? '' : normalizeImageUrl(job.thumbnail_url)
  const applyUrl = safeHref(job.official_apply_url)
  const sourceUrl = safeHref(job.official_source_url)
  const details = [
    ['Organisation', job.department], ['Qualification', job.qualification], ['Domicile', job.domicile], ['BPS grade', job.bps_grade],
    ['Employment type', job.employment_type], ['Location', job.location], ['Province', job.province], ['Age limit', job.age_limit],
    ['Experience', job.experience], ['Salary', job.salary], ['Vacancies', job.vacancies], ['Last date', job.deadline],
  ].filter(([, value]) => value !== null && value !== undefined && String(value).trim())
  const seoTitle = job.seo_title && !String(job.seo_title).endsWith('| Pakistan Jobs Portal') && job.seo_title !== job.title
    ? job.seo_title
    : `${job.title} Jobs${job.city ? ` in ${job.city}` : ''} | PakJobInfo`
  const description = job.seo_description && job.seo_description !== 'Professional job opening from Pakistan Jobs Portal.'
    ? job.seo_description
    : `${category?.name ?? 'Jobs'}: ${job.title} at ${job.department}${area ? ` in ${area}` : ''}. ${job.vacancies ?? 1} vacancies; deadline ${job.deadline}. Check eligibility and application details.`
  const structuredData = [breadcrumbs([['Home', '/'], ['Jobs', '/jobs'], [job.title, route]])]
  if (!closed && job.deadline) {
    structuredData.push({
      '@context': 'https://schema.org',
      '@type': 'JobPosting',
      title: job.title,
      description: sanitizeRichText(job.description) || escapeHtml(job.title),
      datePosted: day(job.published_at || job.created_at),
      validThrough: `${job.deadline}T23:59:59+05:00`,
      ...(employmentTypes[job.employment_type] ? { employmentType: employmentTypes[job.employment_type] } : {}),
      hiringOrganization: { '@type': 'Organization', name: job.department || siteName, ...(sourceUrl ? { sameAs: sourceUrl } : {}) },
      jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', ...(job.city ? { addressLocality: job.city } : {}), ...(job.province ? { addressRegion: job.province } : {}), addressCountry: 'PK' } },
      ...(job.vacancies ? { totalJobOpenings: Number(job.vacancies) } : {}),
      ...(job.qualification ? { educationRequirements: String(job.qualification) } : {}),
      ...(image ? { image } : {}),
      directApply: false,
    })
  }
  addPage({
    route,
    title: seoTitle,
    description,
    type: 'article',
    image,
    structuredData,
    main: `
          <p class="text-sm font-semibold uppercase tracking-[0.2em] text-[#005b3f]">${escapeHtml(category?.name ?? 'Jobs')}</p>
          <h1 class="mt-2 text-3xl font-black text-slate-900">${escapeHtml(job.title)}</h1>
          <p class="mt-2 text-lg text-slate-600">${escapeHtml(job.department)}</p>
          ${publicNotice}
          ${closed ? '<p class="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">This job is closed. The application deadline has passed.</p>' : ''}
          <h2 class="mt-8 text-2xl font-black text-slate-900">Job description</h2>
          <div class="rich-article mt-3 leading-7 text-slate-700">${sanitizeRichText(job.description)}</div>
          <h2 class="mt-8 text-2xl font-black text-slate-900">Job details</h2>
          <dl class="mt-3 grid gap-2 text-sm sm:grid-cols-2">${details.map(([label, value]) => `<div class="rounded-xl border border-slate-200 bg-white px-4 py-2"><dt class="text-slate-500">${escapeHtml(label)}</dt><dd class="font-medium text-slate-900">${escapeHtml(value)}</dd></div>`).join('')}</dl>
          <h2 class="mt-8 text-2xl font-black text-slate-900">How to apply</h2>
          <ul class="mt-3 list-disc space-y-2 pl-5 text-slate-700">
            <li>Review the official source and ensure you meet all eligibility criteria.</li>
            <li>Prepare the required documents, including educational certificates and CNIC copies.</li>
            <li>Submit your application via the official portal or official source announcement before the deadline.</li>
          </ul>
          <h2 class="mt-8 text-2xl font-black text-slate-900">Official sources</h2>
          <ul class="mt-3 space-y-1 text-sm">
            ${sourceUrl ? `<li>Source: <a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer" class="text-[#005b3f] hover:underline">${escapeHtml(sourceUrl)}</a></li>` : ''}
            ${applyUrl && !closed ? `<li>Apply online: <a href="${escapeHtml(applyUrl)}" target="_blank" rel="noopener noreferrer" class="text-[#005b3f] hover:underline">${escapeHtml(applyUrl)}</a></li>` : ''}
          </ul>
          <p class="mt-6 text-sm text-slate-500">Published ${escapeHtml(day(job.published_at || job.created_at))}</p>`,
  })
}

for (const blog of data.blogs) {
  if (!blog.slug) continue
  const route = `/blogs/${encodeURIComponent(blog.slug)}`
  const image = normalizeImageUrl(blog.thumbnail_url)
  addPage({
    route,
    title: blog.seo_title || `${blog.title} | PakJobInfo`,
    description: blog.seo_description || blog.excerpt || blog.content,
    type: 'article',
    image,
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: String(blog.title).slice(0, 110),
        description: shortDescription(blog.excerpt || blog.content),
        datePublished: day(blog.created_at),
        dateModified: day(blog.updated_at || blog.created_at),
        mainEntityOfPage: `${siteUrl}${slashUrl(route)}`,
        ...(image ? { image: [image] } : {}),
        author: organization,
        publisher: organization,
      },
      breadcrumbs([['Home', '/'], ['Blogs', '/blogs'], [blog.title, route]]),
    ],
    main: `
          <article>
            <p class="text-sm text-slate-500">Published ${escapeHtml(day(blog.created_at))}${day(blog.updated_at) > day(blog.created_at) ? ` · Updated ${escapeHtml(day(blog.updated_at))}` : ''}</p>
            <h1 class="mt-2 text-3xl font-black leading-tight text-slate-900">${escapeHtml(blog.title)}</h1>
            <div class="rich-article mt-4 text-lg leading-8 text-slate-600">${sanitizeRichText(blog.excerpt, { allowLinks: false })}</div>
            <div class="rich-article mt-8 text-base leading-8 text-slate-700">${sanitizeRichText(blog.content)}</div>
          </article>
          <p class="mt-10"><a href="/blogs/" class="font-semibold text-[#005b3f] hover:underline">All articles</a></p>`,
  })
}

// ---------- write files ----------

for (const [route, html] of pages) {
  const file = route === '/'
    ? path.join(distDirectory, 'index.html')
    : path.join(distDirectory, ...route.split('/').filter(Boolean).map(decodeURIComponent), 'index.html')
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, html)
}

await writeFile(path.join(distDirectory, '404.html'), renderPage({
  route: '/404',
  title: 'Page not found | PakJobInfo',
  description: 'The page you requested does not exist or may have moved.',
  robots: 'noindex,follow',
  main: `${heading('404', 'Page not found', 'The page you requested does not exist or may have moved.')}<p class="mt-6"><a href="/" class="font-semibold text-[#005b3f] hover:underline">Return home</a></p>`,
}).replace(/\s*<link rel="canonical" href="[^"]*"\s*\/?>/, ''))

// Sitemap: static routes, categories that exist, open jobs and published articles.
const sitemapEntries = new Map()
const addToSitemap = (route, lastModified) => sitemapEntries.set(route, lastModified ? day(lastModified) : undefined)
for (const route of ['/', '/jobs', '/blogs', '/admissions', '/results']) addToSitemap(route)
for (const slug of staticPageSlugs) addToSitemap(`/${slug}`, data.pages.find((page) => page.slug === slug)?.updated_at)
for (const category of data.categories) addToSitemap(categoryPath(category.slug))
for (const job of data.jobs) if (job.slug && activeJobStatuses.includes(job.status) && !isJobUnavailable(job)) addToSitemap(`/jobs/${encodeURIComponent(job.slug)}`, job.updated_at)
for (const blog of data.blogs) if (blog.slug) addToSitemap(`/blogs/${encodeURIComponent(blog.slug)}`, blog.updated_at)

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...[...sitemapEntries].map(([route, lastModified]) => `  <url><loc>${escapeXml(`${siteUrl}${slashUrl(route)}`)}</loc>${lastModified ? `<lastmod>${escapeXml(lastModified)}</lastmod>` : ''}</url>`),
  '</urlset>',
  '',
].join('\n')
await writeFile(path.join(distDirectory, 'sitemap.xml'), sitemap)

console.log(`Pre-rendered ${pages.size} pages and wrote a sitemap with ${sitemapEntries.size} URLs.`)
