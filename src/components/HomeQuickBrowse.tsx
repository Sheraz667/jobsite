import { ArrowRight, BookOpenText, BriefcaseBusiness, Building2, FileCheck2, GraduationCap } from 'lucide-react'
import type { ComponentType } from 'react'
import { Link } from 'react-router-dom'
import { useBlogs } from '../lib/blogStore'
import { categoryPath } from '../lib/categoryPath'
import { useCategories } from '../lib/categoryStore'
import { isJobUnavailable } from '../lib/jobDeadline'
import { useJobs } from '../lib/jobStore'
import { plainTextFromRichText } from '../lib/sanitizeRichText'
import { useUpdates } from '../lib/updateStore'

interface Tile {
  key: string
  title: string
  description: string
  to: string
  count: number
  countLabel: string
  icon: ComponentType<{ className?: string }>
}

const categoryDescriptions: Record<string, string> = {
  government: 'Federal & provincial departments and commissions',
  private: 'Companies, banks, hospitals, schools & NGOs',
  'private-jobs': 'Companies, banks, hospitals, schools & NGOs',
}

// Columns on large screens, picked so the row is always full.
const largeColumns: Record<number, string> = { 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5', 6: 'lg:grid-cols-6' }

// Row of tiles under the hero that shows every section of the site at a glance.
export function HomeQuickBrowse() {
  const categories = useCategories()
  const jobs = useJobs()
  const updates = useUpdates().filter((item) => item.status === 'Published')
  const blogs = useBlogs().filter((blog) => blog.status === 'Published')
  const openJobs = jobs.filter((job) => !isJobUnavailable(job))

  const tiles: Tile[] = [
    ...categories.map((category) => ({
      key: category.slug,
      title: category.name,
      description: categoryDescriptions[category.slug] ?? (plainTextFromRichText(category.description) || 'Latest openings in this category'),
      to: categoryPath(category.slug),
      count: openJobs.filter((job) => job.category === category.slug).length,
      countLabel: 'open',
      icon: category.slug.startsWith('government') ? Building2 : BriefcaseBusiness,
    })),
    { key: 'admissions', title: 'Admissions', description: 'University & college admissions', to: '/admissions/', count: updates.filter((item) => item.kind === 'admissions').length, countLabel: 'update', icon: GraduationCap },
    { key: 'results', title: 'Results', description: 'Exam & recruitment results', to: '/results/', count: updates.filter((item) => item.kind === 'results').length, countLabel: 'update', icon: FileCheck2 },
    { key: 'guides', title: 'Career guides', description: 'Step-by-step help & how-tos', to: '/blogs/', count: blogs.length, countLabel: 'guide', icon: BookOpenText },
  ]

  return (
    <section aria-label="Browse the website" className="relative z-20 mx-auto -mt-4 max-w-7xl px-4 sm:-mt-10 sm:px-6 lg:px-8">
      <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 ${largeColumns[tiles.length] ?? 'lg:grid-cols-5'}`}>
        {tiles.map(({ key, title, description, to, count, countLabel, icon: Icon }, index) => (
          <Link
            key={key}
            to={to}
            className={`group flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-lg shadow-emerald-950/5 transition duration-300 hover:-translate-y-1 hover:border-[#013d2d]/30 hover:shadow-xl sm:p-5 ${tiles.length % 2 === 1 && index === tiles.length - 1 ? 'col-span-2 sm:col-span-1' : ''}`}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="flex size-11 items-center justify-center rounded-xl bg-[#013d2d] text-[#f7d154] transition group-hover:scale-105">
                <Icon className="h-5 w-5" />
              </span>
              {count > 0 && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-[#005b3f]">{count} {countLabel}{count > 1 && countLabel !== 'open' ? 's' : ''}</span>}
            </div>
            <h2 className="mt-4 font-black leading-tight text-slate-900">{title}</h2>
            <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500 sm:text-sm">{description}</p>
            <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-[#005b3f]">
              Browse <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
