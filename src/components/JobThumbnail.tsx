import { BriefcaseBusiness, CalendarDays } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Job } from '../types'

function formatDate(iso: string) {
  const date = new Date(`${iso}T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

// Pick one of a few brand-coloured backgrounds from the job's id, so cards next to each other differ.
const backgrounds = [
  'from-[#013d2d] via-[#005b3f] to-[#0d724f]',
  'from-[#012b20] via-[#013d2d] to-[#1f6f4a]',
  'from-[#0b4a37] via-[#0d724f] to-[#2f8f5b]',
  'from-[#13322a] via-[#1f4d3c] to-[#005b3f]',
]
function backgroundFor(id: string) {
  let hash = 0
  for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) | 0
  return backgrounds[Math.abs(hash) % backgrounds.length]
}

interface JobThumbnailProps {
  job: Pick<Job, 'id' | 'title' | 'department' | 'deadline' | 'bpsGrade' | 'categoryLabel'>
  categoryName?: string
  size?: 'card' | 'large'
  className?: string
  // Shown in the top-right corner instead of the PakJobInfo label, e.g. the job status.
  corner?: ReactNode
}

// Designed thumbnail for jobs without their own image: title, organisation, grade and last date.
export function JobThumbnail({ job, categoryName, size = 'card', className = '', corner }: JobThumbnailProps) {
  const large = size === 'large'
  return (
    <div role="img" aria-label={`${job.title}, ${job.department}`} className={`relative flex flex-col justify-between overflow-hidden bg-gradient-to-br ${backgroundFor(job.id)} text-white ${large ? 'p-6 sm:p-10' : 'p-5'} ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-white/5" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-8 size-44 rounded-full bg-[#f7d154]/10" />
      <div className="relative flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-50">
          <BriefcaseBusiness className="size-3.5 text-[#f7d154]" /> {categoryName ?? job.categoryLabel ?? 'Jobs'}
        </span>
        {corner ?? <span className="text-[11px] font-black tracking-wide text-[#f7d154]">PakJobInfo</span>}
      </div>
      <div className="relative">
        <p className={`font-black leading-tight ${large ? 'line-clamp-3 text-2xl sm:text-4xl' : 'line-clamp-2 text-lg'}`}>{job.title}</p>
        <p className={`mt-1.5 line-clamp-1 text-emerald-50/85 ${large ? 'text-base sm:text-lg' : 'text-xs'}`}>{job.department}</p>
      </div>
      <div className="relative flex flex-wrap items-center gap-2">
        {job.deadline && (
          <span className={`inline-flex items-center gap-1.5 rounded-lg bg-[#f7d154] font-bold text-[#013d2d] ${large ? 'px-3 py-1.5 text-sm' : 'px-2 py-1 text-[11px]'}`}>
            <CalendarDays className="size-3.5" /> Last date {formatDate(job.deadline)}
          </span>
        )}
        {job.bpsGrade && <span className={`rounded-lg bg-white/10 font-semibold ${large ? 'px-3 py-1.5 text-sm' : 'px-2 py-1 text-[11px]'}`}>{job.bpsGrade}</span>}
      </div>
    </div>
  )
}
