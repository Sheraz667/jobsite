// Turns "a, b, c" typed in the admin SEO box into a clean keyword list.
export function keywordsFromText(text: string) {
  return text.split(',').map((keyword) => keyword.trim()).filter(Boolean).slice(0, 15)
}
