export function normalizeImageUrl(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return ''

  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\')) return trimmed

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
// Asks Google Drive / Googleusercontent for a WebP copy no wider than `width` pixels (capped at 720:
// at larger sizes Google tends to serve the original, which for a Drive PNG can be 0.5-1.3 MB, while
// a 640-720px WebP copy is about 50-70 KB). Other images are returned unchanged.
const maxGoogleWidth = 720

export function sizedImageUrl(value: string, width: number) {
  if (!value) return value
  const size = `w${Math.min(width, maxGoogleWidth)}-rw`
  if (/^https:\/\/drive\.google\.com\/thumbnail\?/.test(value)) return value.replace(/([?&]sz=)[^&]*/, `$1${size}`)
  if (/^https:\/\/lh\d\.googleusercontent\.com\//.test(value)) return value.replace(/=[whs]\d+[^/]*$/, '') + `=${size}`
  return value
}
