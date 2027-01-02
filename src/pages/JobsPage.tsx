import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { pakistanProvinces } from '../lib/provinces'
import { JobCard } from '../components/JobCard'
import { PublicInfoNotice } from '../components/PublicInfoNotice'
import { useCategories } from '../lib/categoryStore'
import { isJobUnavailable } from '../lib/jobDeadline'
import { useJobs } from '../lib/jobStore'
import { sortByNewest } from '../lib/sortByNewest'
import { usePageMeta } from '../lib/usePageMeta'

export function JobsPage() {
  const jobs = useJobs()
  const categories = useCategories()
  usePageMeta({
    title: 'Latest Government & Private Jobs in Pakistan | PakJobInfo',
    description: 'Search new government jobs, private jobs and internships in Pakistan. Check eligibility, locations, vacancies, deadlines and official application links.',
  })
  const [searchParams] = useSearchParams()
  const [search, setSearch] = useState(() => searchParams.get('q') ?? '')
  const [selectedCategory, setSelectedCategory] = useState(() => searchParams.get('category') ?? 'All')
  const [selectedProvince, setSelectedProvince] = useState(() => searchParams.get('province') ?? 'All')

  // Drafts are only visible to a signed-in admin and never belong in public lists.
  const publicJobs = useMemo(() => jobs.filter((job) => job.status !== 'Draft'), [jobs])
  const openCount = publicJobs.filter((job) => !isJobUnavailable(job)).length
  const closedCount = publicJobs.length - openCount
  const requestedTab = searchParams.get('status') === 'closed' ? 'closed' : searchParams.get('status') === 'open' ? 'open' : null
  const [tab, setTab] = useState<'open' | 'closed' | null>(requestedTab)
  // Until the visitor picks a tab, show open jobs, or closed ones when nothing is open.
  const activeTab = tab ?? (openCount === 0 && closedCount > 0 ? 'closed' : 'open')

  const filteredJobs = useMemo(() => {
    const inTab = publicJobs.filter((job) => (activeTab === 'open') === !isJobUnavailable(job))
    const matching = inTab.filter((job) => {
      const matchesSearch =
        job.title.toLowerCase().includes(search.toLowerCase()) ||
        job.department.toLowerCase().includes(search.toLowerCase()) ||
        job.location.toLowerCase().includes(search.toLowerCase())

      const matchesCategory = selectedCategory === 'All' || job.category === selectedCategory
      const matchesProvince = selectedProvince === 'All' || job.province === selectedProvince

      return matchesSearch && matchesCategory && matchesProvince
    })
    // Open jobs: newest first. Closed jobs: most recently closed first.
    return activeTab === 'open' ? sortByNewest(matching) : [...matching].sort((a, b) => b.deadline.localeCompare(a.deadline))
  }, [publicJobs, activeTab, search, selectedCategory, selectedProvince])

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid gap-4 md:grid-cols-[1.3fr_0.8fr_0.8fr]">
          <label className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Search</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Job title, department, city" className="w-full bg-transparent text-slate-800 outline-none" />
          </label>

          <label className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Category</span>
            <select value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)} className="w-full bg-transparent text-slate-800 outline-none">
              <option>All</option>
              {categories.map((category) => (
                <option key={category.slug} value={category.slug}>{category.name}</option>
              ))}
            </select>
          </label>

          <label className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Province</span>
            <select value={selectedProvince} onChange={(event) => setSelectedProvince(event.target.value)} className="w-full bg-transparent text-slate-800 outline-none">
              <option>All</option>
              {pakistanProvinces.map((province) => <option key={province}>{province}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-700">Jobs</p>
          <h1 className="mt-2 text-3xl font-black text-slate-900">{activeTab === 'open' ? 'Latest career opportunities' : 'Closed jobs'}</h1>
          {activeTab === 'closed' && <p className="mt-1 text-sm text-slate-600">The last date for these jobs has passed. They are kept for reference and to show what each organisation usually recruits for.</p>}
        </div>
        <div role="tablist" aria-label="Job status" className="inline-flex rounded-full border border-slate-200 bg-white p-1 shadow-sm">
          {([['open', 'Open jobs', openCount], ['closed', 'Closed jobs', closedCount]] as const).map(([value, label, count]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={activeTab === value}
              onClick={() => setTab(value)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${activeTab === value ? (value === 'open' ? 'bg-[#013d2d] text-white' : 'bg-red-700 text-white') : 'text-slate-600 hover:bg-slate-100'}`}
            >
              {label} <span className="ml-1 opacity-80">({count})</span>
            </button>
          ))}
        </div>
      </div>

      <PublicInfoNotice variant="compact" className="mb-6" />

      {filteredJobs.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 md:gap-6 xl:grid-cols-3">
          {filteredJobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-xl font-semibold text-slate-800">{activeTab === 'open' && openCount === 0 ? 'No jobs are open right now.' : 'No matching jobs found.'}</p>
          <p className="mt-2 text-slate-600">{activeTab === 'open' && openCount === 0 ? 'New jobs are added regularly. Check back soon or browse closed jobs.' : 'Adjust your filters or search term to find more opportunities.'}</p>
        </div>
      )}
    </div>
  )
}
