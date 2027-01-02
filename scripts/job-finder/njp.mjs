// Free daily job finder: reads live jobs from the National Jobs Portal (njp.gov.pk) and saves new
// ones as DRAFT jobs for the admin to review, rewrite and publish. No AI and no paid service.
//
// Run (GitHub Actions does this every morning, see .github/workflows/daily-job-drafts.yml):
//   NODE_EXTRA_CA_CERTS=automation/certs/official-sites-intermediates.pem AI_DRAFTS_TOKEN=... node scripts/job-finder/njp.mjs
// Options: --dry-run (print what would be sent), --show (with --dry-run: print the first draft in full),
//          --limit N (max new drafts, default 15)
import { readFileSync } from 'node:fs'
import https from 'node:https'
import tls from 'node:tls'
import { requireToken, rpc, slugify } from '../ai-drafts/lib.mjs'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const limit = Number(args[args.indexOf('--limit') + 1]) || 15
const listingPages = ['https://njp.gov.pk/jobs/live', 'https://njp.gov.pk/jobs/balochistan']
const maxPagesPerListing = 10
// Runs every two hours, so a few quick tries per run are enough.
const attempts = 3
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// NJP and FPSC send an incomplete certificate chain; trust the system roots plus the two official
// intermediates shipped in the repository, so certificate checks stay fully on.
const certificateAuthorities = [...tls.rootCertificates, readFileSync(new URL('../../automation/certs/official-sites-intermediates.pem', import.meta.url), 'utf8')]

// GETs a page with a long connect timeout: NJP can be slow to accept connections from far away.
function request(url, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, {
      ca: certificateAuthorities,
      timeout: 60000,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PakJobInfoJobFinder/1.0; +https://pakjobinfo.com/editorial-policy/)', Accept: 'text/html' },
    }, (response) => {
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location && redirectsLeft > 0) {
        response.resume()
        resolve(request(new URL(response.headers.location, url).href, redirectsLeft - 1))
        return
      }
      if (response.statusCode !== 200) { response.resume(); reject(new Error(`HTTP ${response.statusCode}`)); return }
      let body = ''
      response.setEncoding('utf8')
      response.on('data', (chunk) => { body += chunk })
      response.on('end', () => resolve(body))
    })
    req.on('timeout', () => req.destroy(Object.assign(new Error('timed out'), { code: 'ETIMEDOUT' })))
    req.on('error', reject)
  })
}

async function getHtml(url) {
  // NJP sometimes does not answer data-centre servers at first, so retry with growing pauses.
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await request(url)
    } catch (error) {
      if (attempt === attempts) throw new Error(`${url}: ${error.code ?? error.message}`)
      await sleep(10000 * attempt)
    }
  }
}

const decode = (text) => String(text ?? '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&rsquo;/g, "'")
const clean = (html) => decode(String(html ?? '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
const escapeHtml = (text) => String(text ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const months = { jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12' }
// "02 Jan 2027" -> "2027-01-02"
function toIsoDate(text) {
  const match = String(text ?? '').match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/)
  if (!match || !months[match[2].toLowerCase()]) return ''
  return `${match[3]}-${months[match[2].toLowerCase()]}-${match[1].padStart(2, '0')}`
}
function prettyDate(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

// Value shown under a small label card, e.g. <p>Grade</p><p>BPS-17</p>
function cardValue(html, label) {
  const match = html.match(new RegExp(`<p[^>]*>\\s*${label}\\s*</p>\\s*<p[^>]*>([\\s\\S]*?)</p>`, 'i'))
  return match ? clean(match[1]) : ''
}
// Value in the "Quick Overview" rows, e.g. <span>Deadline:</span><span>02 Jan 2027</span>
function overviewValue(html, label) {
  const match = html.match(new RegExp(`<span[^>]*>\\s*${label}:\\s*</span>\\s*<span[^>]*>([\\s\\S]*?)</span>`, 'i'))
  return match ? clean(match[1]) : ''
}

const provinces = [
  [/islamabad|rawalpindi|federal/i, 'Islamabad Capital Territory'],
  [/quetta|balochistan|gwadar|turbat|khuzdar/i, 'Balochistan'],
  [/karachi|hyderabad|sukkur|larkana|sindh/i, 'Sindh'],
  [/peshawar|mardan|abbottabad|swat|khyber|kpk|kp\b/i, 'Khyber Pakhtunkhwa'],
  [/lahore|faisalabad|multan|gujranwala|sialkot|bahawalpur|sargodha|punjab/i, 'Punjab'],
  [/muzaffarabad|mirpur|azad|ajk/i, 'Azad Jammu & Kashmir'],
  [/gilgit|skardu|baltistan/i, 'Gilgit-Baltistan'],
]

function parseJob(html, url) {
  const id = url.match(/\/jobs\/(\d+)/)?.[1] ?? ''
  const title = clean(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1])
  const employer = clean(html.match(/<p class="text-\[18px\] text-\[#FFFFFFE5\]">([\s\S]*?)<\/p>/i)?.[1])
  const descriptionHtml = html.match(/id="job-description-container"[^>]*>([\s\S]*?)<\/div>\s*<div class="mt-5">/i)?.[1] ?? ''
  const descriptionText = clean(descriptionHtml.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|h\d)>/gi, '\n'))
  const location = cardValue(html, 'Location') || descriptionText.match(/Location:\s*([A-Za-z ,.-]{2,60}?)(?=\s+[A-Z][a-z]+:|$)/)?.[1]?.trim() || ''
  const grade = cardValue(html, 'Grade')
  const jobType = cardValue(html, 'Job Type')
  const deadline = toIsoDate(overviewValue(html, 'Deadline'))
  const posted = toIsoDate(overviewValue(html, 'Posted'))
  const vacancies = Number(overviewValue(html, 'Vacancies').match(/\d+/)?.[0]) || 1
  const experience = overviewValue(html, 'Experience')
  const ageLimit = overviewValue(html, 'Age Limit')
  const province = provinces.find(([pattern]) => pattern.test(`${location} ${employer}`))?.[1] ?? ''
  return { id, url, title, employer, location, grade, jobType, deadline, posted, vacancies, experience, ageLimit, province }
}

// Cuts text to a length without breaking a word.
const fitWords = (text, max) => (text.length <= max ? text : text.slice(0, max + 1).replace(/\s+\S*$/, '').replace(/[\s,–-]+$/, ''))

// Shortens a slug at a hyphen, only when it is too long.
const cutSlug = (slug, max) => (slug.length <= max ? slug : slug.slice(0, max + 1).replace(/-[^-]*$/, ''))

// Builds the draft. The description is a neutral outline from the official fields (not the
// notice text, which stays on NJP) for the admin to expand in their own words.
function toDraft(job, categorySlug) {
  const year = job.deadline.slice(0, 4)
  // 'Pakistan Software Export Board (PSEB)' -> 'PSEB'; long names without one keep their key words.
  const shortEmployer = job.employer.match(/\(([^)]+)\)\s*$/)?.[1]
    ?? (job.employer.length > 32 ? fitWords(job.employer.replace(/\b(of|and|the|for|&)\b/gi, ' ').replace(/\s+/g, ' '), 32) : job.employer)
  // 'Admin Officer (PPS7/BPS 17), Prime Minister’s Programme...' -> 'Admin Officer'
  const shortTitle = job.title.split(/[,(]/)[0].trim() || job.title
  const place = job.location ? ` in ${job.location}` : ''
  const gradeText = job.grade && !/lump/i.test(job.grade) ? ` (${job.grade})` : ''
  const typeText = job.jobType ? `${job.jobType.toLowerCase()} ` : ''
  const vacancyText = `${job.vacancies} ${job.vacancies === 1 ? 'vacancy' : 'vacancies'}`
  const eligibility = [
    job.experience && `<li><strong>Experience:</strong> ${escapeHtml(job.experience)}</li>`,
    job.ageLimit && `<li><strong>Age limit:</strong> ${escapeHtml(job.ageLimit)}</li>`,
    job.grade && `<li><strong>Grade / pay:</strong> ${escapeHtml(job.grade)}</li>`,
    job.jobType && `<li><strong>Job type:</strong> ${escapeHtml(job.jobType)}</li>`,
  ].filter(Boolean).join('')

  const description = [
    `<p>${escapeHtml(job.employer)} has announced ${vacancyText} for the ${typeText}post of <strong>${escapeHtml(job.title)}</strong>${gradeText}${escapeHtml(place)}. Applications are accepted online through the National Jobs Portal (NJP) until <strong>${prettyDate(job.deadline)}</strong>.</p>`,
    eligibility && `<h2>Eligibility at a glance</h2><ul>${eligibility}</ul>`,
    '<h2>How to apply</h2>',
    '<ol><li>Open the official NJP link on this page and read the full advertisement, including the required qualification.</li>',
    '<li>Sign in to your NJP account, or create one with your CNIC.</li>',
    `<li>Complete the online application and submit it before ${prettyDate(job.deadline)}.</li></ol>`,
    '<p>Read our guide on <a href="/blogs/how-to-create-an-account-on-national-job-portal-njp/">creating an NJP account</a> if you are applying for the first time. Always confirm the details in the official notice before you apply.</p>',
  ].filter(Boolean).join('\n')

  return {
    title: job.title,
    // Short, readable and unique: post + organisation + year + NJP id.
    slug: [cutSlug(slugify(job.title), 60), cutSlug(slugify(shortEmployer), 30) || 'govt', 'jobs', year, job.id].filter(Boolean).join('-'),
    department: job.employer,
    category_slug: categorySlug,
    description,
    experience: job.experience,
    age_limit: job.ageLimit,
    bps_grade: job.grade && !/lump/i.test(job.grade) ? job.grade : '',
    salary: /lump/i.test(job.grade) ? job.grade : '',
    employment_type: /regular/i.test(job.jobType) ? 'Regular' : /contract/i.test(job.jobType) ? 'Contract' : '',
    vacancies: String(job.vacancies),
    location: job.location,
    city: job.location.split(',')[0]?.trim() ?? '',
    province: job.province,
    start_date: job.posted,
    deadline: job.deadline,
    official_source_url: job.url,
    official_apply_url: 'https://njp.gov.pk/login',
    seo_title: fitWords(`${shortTitle} Jobs ${year} – ${shortEmployer}`, 60),
    seo_description: fitWords(`${shortEmployer} jobs ${year}: ${vacancyText} for ${shortTitle}${place}. Last date ${prettyDate(job.deadline)}. Check eligibility and apply online via NJP.`, 158),
    seo_keywords: [`${shortEmployer} jobs ${year}`, `${shortTitle} jobs`, `njp jobs ${year}`, 'government jobs pakistan', job.location && `jobs in ${job.location.split(',')[0]}`].filter(Boolean).map((keyword) => keyword.toLowerCase()),
  }
}

// ---------- run ----------
const token = dryRun ? '' : requireToken()
const existing = dryRun ? { jobs: [], categories: [{ slug: 'government' }] } : await rpc('ai_existing_content', { token })
const knownSources = new Set(existing.jobs.map((job) => job.source).filter(Boolean))
const categorySlug = existing.categories.find((category) => category.slug.startsWith('government'))?.slug ?? existing.categories[0]?.slug ?? ''
const today = new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10) // Pakistan date
const minimumDeadline = new Date(Date.now() + 5 * 3600_000 + 86_400_000).toISOString().slice(0, 10) // tomorrow

const jobUrls = new Set()
for (const listing of listingPages) {
  for (let page = 1; page <= maxPagesPerListing; page++) {
    let html
    try {
      html = await getHtml(page === 1 ? listing : `${listing}?page=${page}`)
    } catch (error) {
      // NJP often ignores cloud servers for a while. Stop quietly; the next scheduled run retries.
      if (jobUrls.size === 0 && listing === listingPages[0]) {
        console.log(`NJP did not answer this time (${error.message}). The next run will try again.`)
        process.exit(0)
      }
      console.log(`Skipping ${listing} page ${page}: ${error.message}`)
      break
    }
    const before = jobUrls.size
    for (const match of html.matchAll(/https?:\/\/njp\.gov\.pk\/jobs\/(\d+)\b/g)) jobUrls.add(`https://njp.gov.pk/jobs/${match[1]}`)
    if (jobUrls.size === before) break
    await sleep(800)
  }
}
console.log(`Found ${jobUrls.size} live NJP jobs; ${knownSources.size} sources already on the site.`)

const report = { created: [], duplicate: [], skipped: [], failed: [] }
const newest = [...jobUrls].filter((url) => !knownSources.has(url)).sort((a, b) => Number(b.match(/\d+$/)[0]) - Number(a.match(/\d+$/)[0]))
for (const url of newest) {
  if (report.created.length >= limit) break
  try {
    const job = parseJob(await getHtml(url), url)
    if (!job.title || !job.employer) { report.skipped.push(`${url}: could not read title/employer`); continue }
    if (!job.deadline) { report.skipped.push(`${job.title}: no deadline on the page`); continue }
    // Leave out jobs closing within two days: they would close before they can be reviewed.
    if (job.deadline <= minimumDeadline) { report.skipped.push(`${job.title}: closes ${job.deadline}`); continue }
    const draft = toDraft(job, categorySlug)
    if (dryRun && args.includes('--show') && !report.created.length) console.log(JSON.stringify(draft, null, 2))
    if (dryRun) { report.created.push(`${draft.title} | ${draft.department} | ${draft.deadline} | ${draft.slug}`); continue }
    const result = await rpc('ai_submit_job_draft', { token, draft })
    report[result === 'created' ? 'created' : 'duplicate'].push(`${draft.title} (${draft.department}), last date ${draft.deadline}`)
  } catch (error) {
    report.failed.push(`${url}: ${error.message}`)
  }
  await sleep(800)
}

for (const [label, items] of Object.entries(report)) {
  console.log(`\n${label.toUpperCase()} (${items.length})`)
  for (const item of items) console.log(`  - ${item}`)
}
if (report.failed.length && !report.created.length) process.exitCode = 1
