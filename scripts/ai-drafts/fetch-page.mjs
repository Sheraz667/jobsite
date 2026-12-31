// Reads an official page for the daily task: prints its readable text and the links on it
// (advertisement PDFs and images first). With --save <file>, saves the raw response instead,
// for PDFs and images.
//
// Usage (the certificate file fixes NJP/FPSC, whose servers send an incomplete certificate chain;
// verification stays fully on):
//   NODE_EXTRA_CA_CERTS=automation/certs/official-sites-intermediates.pem node scripts/ai-drafts/fetch-page.mjs <url> [--save file]
import { writeFileSync } from 'node:fs'

const [url, flag, saveTo] = process.argv.slice(2)
if (!url || !/^https?:\/\//.test(url)) {
  console.error('Usage: node scripts/ai-drafts/fetch-page.mjs <url> [--save file]')
  process.exit(1)
}

let response
try {
  response = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(45000),
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PakJobInfoDrafts/1.0; +https://pakjobinfo.com/editorial-policy/)' },
  })
} catch (error) {
  console.error(`Could not reach ${url}: ${error.cause?.code ?? error.message}`)
  process.exit(2)
}

console.log(`URL: ${response.url}\nStatus: ${response.status}\nType: ${response.headers.get('content-type') ?? 'unknown'}\n`)

if (flag === '--save') {
  if (!saveTo) { console.error('--save needs a file name'); process.exit(1) }
  writeFileSync(saveTo, Buffer.from(await response.arrayBuffer()))
  console.log(`Saved to ${saveTo}`)
  process.exit(0)
}

const html = await response.text()
const decode = (text) => text
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>')

const links = []
for (const match of html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
  try {
    const href = new URL(decode(match[1]), response.url).href
    const label = decode(match[2].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
    links.push({ href, label })
  } catch { /* ignore malformed links */ }
}

const text = decode(html
  .replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<\/(p|div|li|tr|h[1-6]|br)>/gi, '\n')
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/<[^>]+>/g, ' '))
  .replace(/[ \t]+/g, ' ')
  .replace(/\n\s*\n+/g, '\n')
  .trim()

const isDocument = (href) => /\.(pdf|jpe?g|png|webp)(\?|$)/i.test(href)
const unique = [...new Map(links.map((link) => [link.href, link])).values()]
console.log('--- DOCUMENT LINKS (PDF/images) ---')
for (const link of unique.filter((item) => isDocument(item.href))) console.log(`${link.label || '(no label)'} -> ${link.href}`)
console.log('\n--- OTHER LINKS ---')
for (const link of unique.filter((item) => !isDocument(item.href)).slice(0, 150)) console.log(`${link.label || '(no label)'} -> ${link.href}`)
console.log('\n--- TEXT ---')
console.log(text.slice(0, 20000))
