import { useEffect } from 'react'
import { ArrowUpRight, CalendarDays, FileCheck2, Image as ImageIcon, Landmark } from 'lucide-react'
import { ContentLinksList } from '../components/ContentLinksList'
import { PublicInfoNotice } from '../components/PublicInfoNotice'
import { ShareButton } from '../components/ShareButton'
import { normalizeImageUrl, sizedImageUrl } from '../lib/imageUrl'
import { safeHref, sanitizeRichText } from '../lib/sanitizeRichText'
import { sortByNewest } from '../lib/sortByNewest'
import { usePageMeta } from '../lib/usePageMeta'
import { useUpdates } from '../lib/updateStore'
import type { UpdateKind } from '../types.update'

interface AcademicUpdatesPageProps {
  kind: UpdateKind
}

const pageCopy = {
  admissions: {
    title: 'Admissions in Pakistan | Universities & Colleges',
    description: 'Find the latest university and college admissions in Pakistan. Review eligibility, application dates and official admission links.',
    actionLabel: 'Apply / View admission',
    emptyTitle: 'No admission updates yet',
  },
  results: {
    title: 'Results in Pakistan | Exam Results & Check Links',
    description: 'Check the latest exam and recruitment results in Pakistan with official result links, announcement details and department sources.',
    actionLabel: 'Check result',
    emptyTitle: 'No result updates yet',
  },
} satisfies Record<UpdateKind, { title: string; description: string; actionLabel: string; emptyTitle: string }>

export function AcademicUpdatesPage({ kind }: AcademicUpdatesPageProps) {
  const copy = pageCopy[kind]
  const updates = sortByNewest(useUpdates().filter((item) => item.kind === kind && item.status === 'Published'))
  usePageMeta({ title: `${copy.title} | PakJobInfo`, description: copy.description })

  useEffect(() => {
    const fragment = window.location.hash.slice(1)
    if (!fragment) return

    let targetId: string
    try {
      targetId = decodeURIComponent(fragment)
    } catch {
      return
    }

    document.getElementById(targetId)?.scrollIntoView({ block: 'center' })
  }, [kind, updates.length])

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <header className="mb-8 border-b border-emerald-900/10 pb-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-800">PakJobInfo updates</p>
        <h1 className="mt-2 text-3xl font-black text-slate-950">{copy.title}</h1>
        <p className="mt-2 max-w-3xl leading-6 text-slate-600">{copy.description}</p>
      </header>
      <PublicInfoNotice className="mb-8" />

      {updates.length ? (
        <div className="divide-y divide-slate-200">
          {updates.map((item) => {
            const anchorId = `update-${item.id}`
            const shareUrl = new URL(window.location.href)
            shareUrl.hash = anchorId

            return (
              <article id={anchorId} key={item.id} className="grid gap-4 py-6 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:items-center">
                <div className="flex aspect-square w-24 items-center justify-center overflow-hidden rounded-xl bg-slate-100 text-slate-400 sm:w-24">
                  {item.thumbnailUrl ? <img src={sizedImageUrl(normalizeImageUrl(item.thumbnailUrl), 240)} alt="" loading="lazy" className="h-full w-full object-cover" /> : <ImageIcon className="size-6" />}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800"><Landmark className="size-3.5" />{item.department}</span>
                    <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" />{item.updatedAt}</span>
                  </div>
                  <h2 className="mt-2 text-xl font-bold text-slate-900">{item.title}</h2>
                  <div className="rich-article mt-2 text-sm leading-6 text-slate-600" dangerouslySetInnerHTML={{ __html: sanitizeRichText(item.details) }} />
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <a href={safeHref(item.sourceUrl) || undefined} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-800 hover:underline">
                      Official source <ArrowUpRight className="size-4" />
                    </a>
                    <ShareButton title={`${item.title} | PakJobInfo`} text={item.department} url={shareUrl.toString()} />
                  </div>
                </div>
                <a href={safeHref(item.actionUrl) || undefined} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#013d2d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#005b3f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f7d154]">
                  <FileCheck2 className="size-4" />{copy.actionLabel}
                </a>
                <div className="sm:col-span-3"><ContentLinksList links={item.additionalLinks} /></div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="border-y border-dashed border-slate-300 py-14 text-center">
          <FileCheck2 className="mx-auto size-8 text-slate-400" />
          <h2 className="mt-3 text-lg font-bold text-slate-800">{copy.emptyTitle}</h2>
          <p className="mt-1 text-sm text-slate-500">New published updates will appear here.</p>
        </div>
      )}
    </div>
  )
}
