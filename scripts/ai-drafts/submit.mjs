// Sends AI-written drafts to Supabase as DRAFT jobs and articles (never published).
// Usage: node scripts/ai-drafts/submit.mjs drafts.json
// drafts.json: { "jobs": [ {...} ], "articles": [ {...} ] }  — fields in automation/daily-drafts.md
import { readFileSync } from 'node:fs'
import { requireToken, rpc, slugify } from './lib.mjs'

const file = process.argv[2]
if (!file) {
  console.error('Usage: node scripts/ai-drafts/submit.mjs drafts.json')
  process.exit(1)
}
const token = requireToken()
const { jobs = [], articles = [] } = JSON.parse(readFileSync(file, 'utf8'))

const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value ?? '')) && !Number.isNaN(Date.parse(value))
const isHttps = (value) => { try { return new URL(value).protocol === 'https:' } catch { return false } }
const words = (html) => String(html ?? '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length

function checkJob(job) {
  const problems = []
  if (!job.title?.trim()) problems.push('title missing')
  if (!job.department?.trim()) problems.push('department missing')
  if (!isHttps(job.official_source_url)) problems.push('official_source_url must be https')
  if (job.official_apply_url && !isHttps(job.official_apply_url)) problems.push('official_apply_url must be https')
  if (!isDate(job.deadline)) problems.push('deadline must be YYYY-MM-DD from the official notice')
  else if (job.deadline < new Date().toISOString().slice(0, 10)) problems.push('deadline already passed')
  if (words(job.description) < 120) problems.push('description shorter than 120 words')
  return problems
}

function checkArticle(article) {
  const problems = []
  if (!article.title?.trim()) problems.push('title missing')
  if (!article.excerpt?.trim()) problems.push('excerpt missing')
  if (words(article.content) < 700) problems.push('article shorter than 700 words')
  return problems
}

const summary = { created: [], duplicate: [], rejected: [] }

for (const job of jobs) {
  const draft = { ...job, slug: slugify(job.slug || job.title) }
  const problems = checkJob(draft)
  if (problems.length) { summary.rejected.push(`job "${job.title}": ${problems.join('; ')}`); continue }
  try {
    const result = await rpc('ai_submit_job_draft', { token, draft })
    summary[result === 'created' ? 'created' : 'duplicate'].push(`job: ${draft.title}`)
  } catch (error) {
    summary.rejected.push(`job "${job.title}": ${error.message}`)
  }
}

for (const article of articles) {
  const draft = { ...article, slug: slugify(article.slug || article.title) }
  const problems = checkArticle(draft)
  if (problems.length) { summary.rejected.push(`article "${article.title}": ${problems.join('; ')}`); continue }
  try {
    const result = await rpc('ai_submit_blog_draft', { token, draft })
    summary[result === 'created' ? 'created' : 'duplicate'].push(`article: ${draft.title}`)
  } catch (error) {
    summary.rejected.push(`article "${article.title}": ${error.message}`)
  }
}

for (const [label, items] of Object.entries(summary)) {
  console.log(`\n${label.toUpperCase()} (${items.length})`)
  for (const item of items) console.log(`  - ${item}`)
}
if (summary.rejected.length && !summary.created.length) process.exitCode = 1
