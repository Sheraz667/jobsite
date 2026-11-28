import { Link, useLocation, useParams } from 'react-router-dom'
import { JobCard } from '../components/JobCard'
import { PageLoading } from '../components/PageLoading'
import { categoryPath } from '../lib/categoryPath'
import { useCategories, useCategoriesLoaded } from '../lib/categoryStore'
import { isJobUnavailable } from '../lib/jobDeadline'
import { useJobs } from '../lib/jobStore'
import { sortByNewest } from '../lib/sortByNewest'
import { sanitizeRichText } from '../lib/sanitizeRichText'
import { usePageMeta } from '../lib/usePageMeta'
import { NotFoundPage } from './NotFoundPage'

export function CategoryPage() {
  const params = useParams()
  const { pathname } = useLocation()
  const categories = useCategories()
  const categoriesLoaded = useCategoriesLoaded()
  const jobs = useJobs()
  const currentPath = `${pathname.replace(/\/+$/, '')}/`
  const category = categories.find((item) => item.slug === params.slug || categoryPath(item.slug) === currentPath)
  const publicJobs = category ? sortByNewest(jobs.filter((job) => !isJobUnavailable(job) && job.category === category.slug)) : []

  usePageMeta({
    title: `${category?.name ?? 'Jobs'} in Pakistan | PakJobInfo`,
    description: category
      ? `Browse the latest ${category.name.toLowerCase()} in Pakistan. Check job requirements, locations, vacancies, deadlines and official application links.`
      : 'Browse current government and private job opportunities across Pakistan.',
    robots: category || !categoriesLoaded ? 'index,follow' : 'noindex,follow',
  })

  if (!category) return categoriesLoaded ? <NotFoundPage /> : <PageLoading />


  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-700">Category</p>
        <h1 className="mt-2 text-3xl font-black text-slate-900">{category.name}</h1>
        <div className="rich-article mt-3 max-w-2xl text-slate-600" dangerouslySetInnerHTML={{ __html: sanitizeRichText(category.description) }} />
        <div className="mt-5 flex items-center gap-3">
          <Link to="/jobs/" className="rounded-full bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">
            Browse all jobs
          </Link>
        </div>
      </div>

      {publicJobs.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {publicJobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-xl font-semibold text-slate-800">No jobs are available in this category right now.</p>
        </div>
      )}
    </div>
  )
}
