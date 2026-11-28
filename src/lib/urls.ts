// Public pages use trailing-slash URLs (/about/, /jobs/some-job/). The host serves the
// pre-rendered /about/index.html for /about/, while /about falls through to the SPA shell.
export function withSlash(path: string) {
  const match = path.match(/^([^?#]*)(.*)$/)
  const pathname = match?.[1] ?? path
  const rest = match?.[2] ?? ''
  if (!pathname.startsWith('/') || pathname.endsWith('/') || /\.[a-z0-9]+$/i.test(pathname)) return path
  return `${pathname}/${rest}`
}
