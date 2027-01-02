// Watches FPSC and SPSC for new recruitment advertisements (they publish one PDF listing many posts)
// and saves each new one as a DRAFT job pointing at the official PDF. The admin opens the PDF, fills
// in the posts, eligibility and last date, and publishes.
//
// Usage: AI_DRAFTS_TOKEN=... node scripts/job-finder/advertisements.mjs [--dry-run] [--include-closed]
import { getHtml } from './http.mjs'
import { requireToken, rpc, slugify } from '../ai-drafts/lib.mjs'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const includeClosed = args.includes('--include-closed') // only for testing the parser

const decode = (text) => String(text ?? '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
const clean = (html) => decode(String(html ?? '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()

function links(html, baseUrl) {
  const found = []
  for (const match of html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    try { found.push({ href: new URL(decode(match[1]), baseUrl).href, label: clean(match[2]) }) } catch { /* ignore */ }
  }
  return found
}

// Each source returns [{ organisation, number, pdf, label }] for advertisements that are open.
const sources = [
  {
    name: 'SPSC',
    organisation: 'Sindh Public Service Commission',
    async find() {
      const page = 'https://spsc.gov.pk/'
      const html = await getHtml(page)
      return links(html, page)
        .filter((link) => /\/advertisement\/\d{4}\/adv-[\w-]+\.pdf$/i.test(link.href))
        .filter((link) => includeClosed || !/closed/i.test(link.label))
        .map((link) => ({ number: link.label.match(/(\d{1,2}\s*\/\s*\d{2,4})/)?.[1]?.replace(/\s+/g, '') ?? link.href.match(/adv-([\w-]+)\.pdf/i)?.[1], pdf: link.href, label: link.label }))
    },
  },
  {
    name: 'FPSC',
    organisation: 'Federal Public Service Commission',
    async find() {
      const found = []
      for (const section of ['GR', 'CSS', 'OTHER']) {
        const page = `https://www.fpsc.gov.pk/Jobs?section=${section}`
        const html = await getHtml(page)
        if (/No active Jobs available in this section/i.test(html) && !includeClosed) continue
        for (const link of links(html, page)) {
          if (!/\.pdf(\?|$)/i.test(link.href) || /guideline/i.test(link.href + link.label)) continue
          found.push({ number: link.label.match(/(\d{1,3}\s*\/\s*\d{2,4})/)?.[1]?.replace(/\s+/g, '') ?? link.label.slice(0, 40), pdf: link.href, label: link.label || `${section} advertisement` })
        }
      }
      return found
    },
  },
]

function toDraft(source, advert) {
  const year = advert.number?.match(/\/(\d{2,4})$/)?.[1] ?? String(new Date().getFullYear())
  const fullYear = year.length === 2 ? `20${year}` : year
  const title = `${source.name} Advertisement No. ${advert.number}`
  return {
    title,
    slug: slugify(`${source.name} advertisement ${advert.number} jobs ${fullYear}`),
    department: source.organisation,
    category_slug: 'government',
    description: [
      `<p>The ${source.organisation} (${source.name}) has published <strong>Advertisement No. ${advert.number}</strong>. It lists the posts, number of vacancies, qualification, age limit, domicile and the last date to apply.</p>`,
      '<h2>How to apply</h2>',
      `<ol><li>Open the official advertisement PDF linked on this page and find your post.</li><li>Check the eligibility, required documents and the last date.</li><li>Apply online on the ${source.name} website before the closing date.</li></ol>`,
      '<p>Always confirm the details in the official advertisement before you apply.</p>',
    ].join('\n'),
    official_source_url: advert.pdf,
    advertisement_url: advert.pdf,
    seo_title: `${source.name} Jobs ${fullYear} – Advertisement ${advert.number}`.slice(0, 60),
    seo_description: `${source.name} Advertisement No. ${advert.number}: posts, eligibility, last date and how to apply online. Official PDF and details.`.slice(0, 160),
    seo_keywords: [`${source.name.toLowerCase()} jobs ${fullYear}`, `${source.name.toLowerCase()} advertisement ${advert.number}`, 'government jobs pakistan'],
  }
}

const token = dryRun ? '' : requireToken()
const existing = dryRun ? { jobs: [] } : await rpc('ai_existing_content', { token })
const known = new Set(existing.jobs.map((job) => job.source).filter(Boolean))
const report = { created: [], duplicate: [], unreachable: [] }

for (const source of sources) {
  let adverts
  try {
    adverts = await source.find()
  } catch (error) {
    report.unreachable.push(`${source.name}: ${error.message}`)
    continue
  }
  console.log(`${source.name}: ${adverts.length} open advertisement(s)`)
  for (const advert of adverts) {
    if (known.has(advert.pdf)) { report.duplicate.push(`${source.name} ${advert.number}`); continue }
    const draft = toDraft(source, advert)
    if (dryRun) { report.created.push(`${draft.title} -> ${draft.official_source_url}`); continue }
    const result = await rpc('ai_submit_job_draft', { token, draft })
    report[result === 'created' ? 'created' : 'duplicate'].push(draft.title)
  }
}

for (const [label, items] of Object.entries(report)) {
  console.log(`\n${label.toUpperCase()} (${items.length})`)
  for (const item of items) console.log(`  - ${item}`)
}
