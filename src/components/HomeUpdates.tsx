import { sizedImageUrl } from '../lib/imageUrl'
import { ArrowRight, CalendarDays, FileCheck2, GraduationCap } from 'lucide-react'
import type { ComponentType } from 'react'
import { Link } from 'react-router-dom'
import { FadeImage } from './FadeImage'
import { sortByNewest } from '../lib/sortByNewest'
import { useUpdates, useUpdatesLoaded } from '../lib/updateStore'
import type { AcademicUpdate, UpdateKind } from '../types.update'

const itemsPerColumn = 3

const columns: { kind: UpdateKind; title: string; path: string; icon: ComponentType<{ className?: string }> }[] = [
  { kind: 'admissions', title: 'Admissions', path: '/admissions/', icon: GraduationCap },
  { kind: 'results', title: 'Results', path: '/results/', icon: FileCheck2 },
]

function UpdateRow({ item, path }: { item: AcademicUpdate; path: string }) {
  return (
    <li className="reveal">
      <Link
        to={`${path}#update-${encodeURIComponent(item.id)}`}
        className="group flex items-center gap-4 rounded-2xl p-3 transition hover:bg-emerald-50/80"
      >
        <FadeImage src={sizedImageUrl(item.thumbnailUrl, 200)} className="aspect-square w-16 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          {item.department && <p className="truncate text-xs font-semibold text-[#005b3f]">{item.department}</p>}
          <h4 className="mt-0.5 line-clamp-2 font-bold leading-snug text-slate-900">{item.title}</h4>
          <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500"><CalendarDays className="h-3.5 w-3.5" /> {item.createdAt}</p>
        </div>
        <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-[#005b3f]" />
      </Link>
    </li>
  )
}

function ColumnSkeleton() {
  return (
    <div aria-hidden="true" className="rounded-3xl border border-slate-200 bg-white p-5">
      <div className="media-frame mb-4 h-6 w-32 rounded-lg"><div className="media-skeleton" /></div>
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex items-center gap-4 p-3">
          <div className="media-frame aspect-square w-16 rounded-xl"><div className="media-skeleton" /></div>
          <div className="flex-1 space-y-2">
            <div className="media-frame h-3 w-24 rounded"><div className="media-skeleton" /></div>
            <div className="media-frame h-4 w-full rounded"><div className="media-skeleton" /></div>
          </div>
        </div>
      ))}
    </div>
  )
}

// Homepage section with the newest admission and result notices, side by side on desktop.
export function HomeUpdates() {
  const updates = useUpdates()
  const loaded = useUpdatesLoaded()
  const filled = columns
    .map((column) => ({ ...column, items: sortByNewest(updates.filter((item) => item.kind === column.kind && item.status === 'Published')).slice(0, itemsPerColumn) }))
    .filter((column) => column.items.length > 0)

  if (loaded && !filled.length) return null

  return (
    <section aria-labelledby="home-updates-heading" className="bg-white py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#005b3f]">Admissions & results</p>
          <h2 id="home-updates-heading" className="mt-2 text-3xl font-black text-slate-900">Latest admissions & results</h2>
          <p className="mt-2 max-w-2xl text-slate-600">New university admissions and exam results, each linked to the official announcement.</p>
        </div>

        {!loaded ? (
          <div className="grid gap-6 lg:grid-cols-2"><ColumnSkeleton /><ColumnSkeleton /></div>
        ) : (
          <div className={`grid gap-6 ${filled.length > 1 ? 'lg:grid-cols-2' : ''}`}>
            {filled.map(({ kind, title, path, icon: Icon, items }) => (
              <div key={kind} className="rounded-3xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5">
                <div className="mb-2 flex items-center justify-between gap-3 px-3 pt-2">
                  <h3 className="flex items-center gap-2 text-lg font-black text-slate-900">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-[#013d2d] text-[#f7d154]"><Icon className="h-4 w-4" /></span>
                    {title}
                  </h3>
                  <Link to={path} className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#005b3f] hover:underline">
                    View all <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
                <ul className="divide-y divide-slate-100">
                  {items.map((item) => <UpdateRow key={item.id} item={item} path={path} />)}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
