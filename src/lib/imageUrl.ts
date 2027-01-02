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
// Asks Google Drive / Googleusercontent for an image no wider than `width` pixels. Other images are
// returned unchanged. A 1200px Drive image can weigh over 1 MB; a 640px card copy is about 10x lighter.
export function sizedImageUrl(value: string, width: number) {
  if (!value) return value
  if (/^https:\/\/drive\.google\.com\/thumbnail\?/.test(value)) return value.replace(/([?&]sz=)w\d+/, `$1w${width}`)
  if (/^https:\/\/lh\d\.googleusercontent\.com\//.test(value)) return value.replace(/=w\d+(-h\d+)?(-[a-z]+)*$/, '') + `=w${width}`
  return value
}
