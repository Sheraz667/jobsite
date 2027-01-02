// Shared HTTP helpers for the job finders.
import { readFileSync } from 'node:fs'
import https from 'node:https'
import tls from 'node:tls'

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// NJP and FPSC send an incomplete certificate chain; trust the system roots plus the two official
// intermediates shipped in the repository, so certificate checks stay fully on.
const certificateAuthorities = [...tls.rootCertificates, readFileSync(new URL('../../automation/certs/official-sites-intermediates.pem', import.meta.url), 'utf8')]

// GETs a page with a long connect timeout: NJP can be slow to accept connections from far away.
export function request(url, redirectsLeft = 5) {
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

export async function getHtml(url, attempts = 3) {
  // Official sites sometimes do not answer data-centre servers at first, so retry with growing pauses.
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await request(url)
    } catch (error) {
      if (attempt === attempts) throw new Error(`${url}: ${error.code ?? error.message}`)
      await sleep(10000 * attempt)
    }
  }
}
