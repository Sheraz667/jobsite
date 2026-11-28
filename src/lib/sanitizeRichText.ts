const allowedTags = new Set(['A', 'B', 'BLOCKQUOTE', 'BR', 'DIV', 'EM', 'FONT', 'H2', 'H3', 'I', 'LI', 'OL', 'P', 'SPAN', 'STRONG', 'U', 'UL'])
const highlightedColors = new Set(['#fff3a3', 'rgb(255, 243, 163)'])
const alignableTags = new Set(['BLOCKQUOTE', 'DIV', 'H2', 'H3', 'LI', 'P'])

interface SanitizeOptions {
  allowLinks?: boolean
}

// Allows only http(s) URLs and same-site paths; anything else (javascript:, data:) becomes .
export function safeHref(value: string) {
  const href = value.trim()
  if (href.startsWith('/') && !href.startsWith('//')) return href

  try {
    const url = new URL(href)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

export function sanitizeRichText(html: string, { allowLinks = true }: SanitizeOptions = {}) {
  if (typeof document === 'undefined') return html

  const parsed = new DOMParser().parseFromString(html, 'text/html')
  const output = document.createElement('div')

  const copyNode = (node: Node, parent: HTMLElement) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const lines = (node.textContent ?? '').split(/\r\n?|\n/)
      lines.forEach((line, index) => {
        if (index > 0) parent.append(document.createElement('br'))
        if (line) parent.append(document.createTextNode(line))
      })
      return
    }
    if (!(node instanceof HTMLElement)) return

    const tag = node.tagName
    if (tag === 'A' && !allowLinks) {
      node.childNodes.forEach((child) => copyNode(child, parent))
      return
    }
    // Google Docs wraps pasted content in <b style="font-weight:normal">; treat it as plain text.
    if ((tag === 'B' || tag === 'STRONG') && /^(normal|[1-4]00)$/.test(node.style.fontWeight)) {
      node.childNodes.forEach((child) => copyNode(child, parent))
      return
    }

    // Formatting written as inline styles (Google Docs, Word, some browsers) becomes real tags.
    const styleWrappers: string[] = []
    if (!['B', 'STRONG', 'H2', 'H3'].includes(tag) && (node.style.fontWeight === 'bold' || Number(node.style.fontWeight) >= 600)) styleWrappers.push('strong')
    if (!['I', 'EM'].includes(tag) && node.style.fontStyle === 'italic') styleWrappers.push('em')
    if (tag !== 'U' && /underline/.test(node.style.textDecoration || node.style.textDecorationLine)) styleWrappers.push('u')
    if (styleWrappers.length) {
      const outer = document.createElement(styleWrappers[0])
      let inner = outer
      for (const wrapper of styleWrappers.slice(1)) {
        const next = document.createElement(wrapper)
        inner.append(next)
        inner = next
      }
      node.childNodes.forEach((child) => copyNode(child, inner))
      const isPlainSpan = (tag === 'SPAN' || tag === 'FONT') && !highlightedColors.has(node.style.backgroundColor.toLowerCase())
      if (allowedTags.has(tag) && !isPlainSpan) {
        // Keep the element itself (paragraph, heading, highlight…) with the formatting inside it.
        const safeElement = createSafeElement(node, tag)
        safeElement.append(outer)
        parent.append(safeElement)
      } else {
        parent.append(outer)
      }
      return
    }

    if (!allowedTags.has(tag)) {
      node.childNodes.forEach((child) => copyNode(child, parent))
      return
    }

    const safeElement = createSafeElement(node, tag)
    node.childNodes.forEach((child) => copyNode(child, safeElement))
    parent.append(safeElement)
  }

  parsed.body.childNodes.forEach((node) => copyNode(node, output))
  return output.innerHTML
}

function createSafeElement(node: HTMLElement, tag: string) {
    const safeElement = document.createElement(tag === 'FONT' ? 'span' : tag.toLowerCase())
    if (alignableTags.has(tag)) {
      const alignment = (node.style.textAlign || node.getAttribute('align') || '').toLowerCase()
      if (['left', 'center', 'right'].includes(alignment)) safeElement.style.textAlign = alignment
    }
    if ((tag === 'SPAN' || tag === 'FONT') && highlightedColors.has(node.style.backgroundColor.toLowerCase())) {
      safeElement.style.backgroundColor = '#fff3a3'
    }
    if (tag === 'A') {
      const href = safeHref(node.getAttribute('href') ?? '')
      if (href) {
        safeElement.setAttribute('href', href)
        if (/^https?:\/\//i.test(href)) {
          safeElement.setAttribute('target', '_blank')
          safeElement.setAttribute('rel', 'noopener noreferrer')
        }
      }
    }
    return safeElement
}

export function plainTextFromRichText(html: string) {
  if (typeof document === 'undefined') return html.replace(/<[^>]*>/g, ' ').trim()
  return new DOMParser().parseFromString(sanitizeRichText(html), 'text/html').body.textContent?.trim() ?? ''
}