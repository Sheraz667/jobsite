// Short, legacy-friendly URLs for categories. Any category not listed here uses /category/<slug>.
// Keep this map in sync with scripts/build-static.mjs.
export const shortCategoryPaths: Record<string, string> = {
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

// Returns the public URL with a trailing slash, e.g. /government/ or /category/remote-jobs/.
export function categoryPath(slug: string) {
  return `${shortCategoryPaths[slug] ?? `/category/${slug}`}/`
}
