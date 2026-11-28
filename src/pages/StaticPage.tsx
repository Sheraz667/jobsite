import { usePageMeta } from '../lib/usePageMeta'
import { usePages } from '../lib/pageStore'
import { plainTextFromRichText, safeHref, sanitizeRichText } from '../lib/sanitizeRichText'

interface StaticPageProps {
  slug: string
}

export function StaticPage({ slug }: StaticPageProps) {
  const page = usePages().find((item) => item.slug === slug)
  const title = page?.title ?? 'Information'
  const intro = page?.intro ?? ''
  const list = page?.list ?? []
  const actionHref = page?.actionHref
  const actionLabel = page?.actionLabel
  usePageMeta({ title: `${title} | PakJobInfo`, description: plainTextFromRichText(intro) })

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-700">PakJobInfo</p>
        <h1 className="mt-3 text-3xl font-black text-slate-900">{title}</h1>
        <div className="rich-article mt-4 text-lg leading-8 text-slate-700" dangerouslySetInnerHTML={{ __html: sanitizeRichText(intro) }} />

        {list.length > 0 && (
          <ul className="mt-6 space-y-3 pl-5 text-slate-700">
            {list.map((item) => (
              <li key={item} className="list-disc leading-7">{item}</li>
            ))}
          </ul>
        )}

        {actionHref && actionLabel && (
          <a
            href={safeHref(actionHref) || undefined}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex items-center justify-center rounded-full bg-[#013d2d] px-6 py-3 text-sm font-semibold text-white shadow-md transition duration-200 hover:-translate-y-0.5 hover:bg-[#005b3f] hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f7d154]"
          >
            {actionLabel}
          </a>
        )}

        {page?.updatedAt && <p className="mt-8 border-t border-slate-100 pt-4 text-sm text-slate-500">Last updated: {page.updatedAt}</p>}
      </div>
    </div>
  )
}
