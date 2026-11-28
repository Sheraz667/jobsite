import { ArrowRight, BookOpenText, Building2, CalendarClock, MapPin, Search, ShieldCheck, Sparkles } from 'lucide-react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { JobCard } from '../components/JobCard'
import { useBlogs } from '../lib/blogStore'
import { useCategories } from '../lib/categoryStore'
import { isJobUnavailable } from '../lib/jobDeadline'
import { useJobs } from '../lib/jobStore'
import { pakistanProvinces } from '../lib/provinces'
import { sortByNewest } from '../lib/sortByNewest'
import { sanitizeRichText } from '../lib/sanitizeRichText'
import heroImage from '../assets/logo/hero.webp'
import { usePageMeta } from '../lib/usePageMeta'

const safetyTips = [
  {
    title: 'Check the official source',
    text: 'Every listing links to the department, commission or company that published the advertisement. Open that source and confirm the post, eligibility and last date before you apply.',
  },
  {
    title: 'Never pay to get a job',
    text: 'Genuine employers only charge the published test or application fee, paid through the method in the official advertisement. Anyone asking for money to "confirm" a job is running a scam.',
  },
  {
    title: 'Prepare documents early',
    text: 'Keep scanned copies of your CNIC, domicile, educational certificates, experience letters and recent photographs ready, so you can apply well before the deadline.',
  },
  {
    title: 'Watch the deadline and test date',
    text: 'Deadlines are shown on every job page. Many recruitment bodies such as PPSC, FPSC, SPSC and NTS do not accept late applications, so apply early and keep your roll number slip safe.',
  },
]

export function HomePage() {
  usePageMeta({
    title: 'Government & Private Jobs, Admissions & Results | PakJobInfo',
    description: 'Find latest government and private jobs in Pakistan, plus admissions, exam results and career guides. Check eligibility, deadlines and official application links.',
  })
  const navigate = useNavigate()
  const jobs = useJobs()
  const categories = useCategories()
  const articles = sortByNewest(useBlogs().filter((article) => article.status === 'Published')).slice(0, 3)
  const publicJobs = sortByNewest(jobs.filter((job) => !isJobUnavailable(job)))
  const governmentJobs = publicJobs.filter((job) => job.category === 'government').slice(0, 3)
  const privateJobs = publicJobs.filter((job) => job.category !== 'government').slice(0, 3)
  const deadlines = [...publicJobs].sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime()).slice(0, 4)

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const params = new URLSearchParams()
    for (const key of ['q', 'province', 'category']) {
      const value = String(form.get(key) ?? '').trim()
      if (value && value !== 'All') params.set(key, value)
    }
    const query = params.toString()
    navigate(query ? `/jobs/?${query}` : '/jobs/')
  }

  return (
    <div>
      <section className="flag-hero">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-12 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:px-8 lg:py-20">
          <div className="relative z-10 order-2 flex flex-col justify-center lg:order-1">
            <span className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white shadow-lg shadow-emerald-950/10">
              <Sparkles className="h-3.5 w-3.5 text-[#f7d154]" />
              Jobs, admissions & results in Pakistan
            </span>
            <h1 className="max-w-xl text-4xl font-black leading-[0.95] tracking-[-0.06em] text-white sm:text-5xl lg:text-[5rem]">
              Find the right job opportunity in Pakistan.
            </h1>
            <p className="mt-6 max-w-xl text-xl text-emerald-50/90 leading-8">
              Government and private job notices, university admissions, exam results and step-by-step career guides, each with a link to the official source.
            </p>

            <div className="mt-8 flex flex-wrap gap-3 text-sm text-emerald-50/90">
              <div className="rounded-full border border-white/15 bg-white/5 px-3 py-2">Official source links</div>
              <div className="rounded-full border border-white/15 bg-white/5 px-3 py-2">Deadlines on every listing</div>
              <div className="rounded-full border border-white/15 bg-white/5 px-3 py-2">Free for job seekers</div>
            </div>

            <form onSubmit={handleSearch} role="search" className="mt-8 rounded-[2rem] border border-white/20 bg-white p-3 shadow-[0_25px_70px_rgba(0,0,0,0.20)]">
              <div className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr_auto]">
                <label className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-500">
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Job title</span>
                  <input name="q" type="text" placeholder="e.g. Junior Clerk" className="w-full bg-transparent text-slate-800 outline-none placeholder:text-slate-400" />
                </label>
                <label className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-500">
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Province</span>
                  <select name="province" className="w-full bg-transparent text-slate-800 outline-none">
                    <option>All</option>
                    {pakistanProvinces.map((province) => <option key={province}>{province}</option>)}
                  </select>
                </label>
                <label className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-500">
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Category</span>
                  <select name="category" className="w-full bg-transparent text-slate-800 outline-none">
                    <option>All</option>
                    {categories.map((category) => (
                      <option key={category.slug} value={category.slug}>{category.name}</option>
                    ))}
                  </select>
                </label>
                <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#f7d154] px-5 py-4 text-sm font-bold text-[#013d2d] shadow-md shadow-[#f7d154]/40 transition hover:bg-[#f5cc3d]">
                  <Search className="h-4 w-4" />
                  Search
                </button>
              </div>
            </form>
          </div>
          <div className="relative z-10 order-1 hidden min-h-[300px] items-center justify-center sm:flex lg:order-2">
            <div className="flex h-64 w-full max-w-[26rem] items-center justify-center rounded-3xl bg-white p-5 shadow-[0_24px_50px_rgba(0,20,10,0.3)] sm:h-80 sm:p-7 lg:h-96">
              {/* The hero box is hidden below 640px; the tiny placeholder stops phones downloading the image. */}
              <picture className="h-full w-full">
                <source media="(max-width: 639px)" srcSet="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" />
                <img src={heroImage} alt="Pakistan jobs illustration" width={840} height={840} fetchPriority="high" decoding="async" className="h-full w-full scale-125 object-contain" />
              </picture>
            </div>
          </div>
        </div>
      </section>

      {publicJobs.length > 0 && (
        <section className="relative overflow-hidden bg-white py-12">
          <div className="moon-section" aria-hidden="true" />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="relative z-10 mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#005b3f]">Latest published jobs</p>
                <h2 className="mt-2 text-3xl font-black text-slate-900">Fresh opportunities</h2>
              </div>
              <div className="flex items-center gap-3">
                <Link to="/jobs/" className="text-sm font-semibold text-[#005b3f]">Explore all jobs</Link>
              </div>
            </div>
            <div aria-label="Latest jobs carousel" tabIndex={0} className="relative z-10 flex snap-x snap-mandatory touch-auto gap-3 overflow-x-auto overscroll-x-contain scroll-smooth pb-4 lg:gap-4">
              {publicJobs.map((job) => (
                <div key={job.id} className="w-[86%] min-w-0 shrink-0 snap-start sm:w-[calc((100%_-_0.75rem)/2)] lg:w-[calc((100%_-_3rem)/4)]">
                  <JobCard job={job} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {(governmentJobs.length > 0 || deadlines.length > 0) && (
        <section className="relative isolate overflow-hidden py-12">
          <div className="moon-section jobs-information-backdrop" aria-hidden="true" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-2">
              {governmentJobs.length > 0 && (
                <div>
                  <div className="mb-6 flex items-center gap-2 text-[#005b3f]">
                    <Building2 className="h-5 w-5" />
                    <h2 className="text-sm font-semibold uppercase tracking-[0.2em]">Government jobs</h2>
                  </div>
                  <div className="space-y-4">
                    {governmentJobs.map((job) => (
                      <Link key={job.id} to={`/jobs/${job.slug}/`} className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-lg font-bold text-slate-900">{job.title}</p>
                            <p className="text-sm text-slate-600">{job.department}</p>
                          </div>
                          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">{job.status}</span>
                        </div>
                        <div className="mt-3 flex items-center gap-4 text-sm text-slate-500">
                          {job.city && <span>{job.city}</span>}
                          <span>Deadline: {job.deadline}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {deadlines.length > 0 && (
                <div>
                  <div className="mb-6 flex items-center gap-2 text-[#005b3f]">
                    <CalendarClock className="h-5 w-5 text-[#f7d154]" />
                    <h2 className="text-sm font-semibold uppercase tracking-[0.2em]">Upcoming deadlines</h2>
                  </div>
                  <div className="space-y-4">
                    {deadlines.map((job) => (
                      <Link key={job.id} to={`/jobs/${job.slug}/`} className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="font-semibold text-slate-900">{job.title}</p>
                            <p className="text-sm text-slate-600">{job.department}</p>
                          </div>
                          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">{job.status}</span>
                        </div>
                        <div className="mt-3 flex items-center gap-4 text-sm text-slate-500">
                          {job.city && <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" /> {job.city}</span>}
                          <span>Apply by {job.deadline}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {privateJobs.length > 0 && (
        <section className="bg-slate-100 py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#005b3f]">Private sector</p>
                <h2 className="mt-2 text-3xl font-black text-slate-900">Corporate opportunities</h2>
              </div>
            </div>
            <div className="grid gap-6 lg:grid-cols-3">
              {privateJobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          </div>
        </section>
      )}

      {articles.length > 0 && (
        <section className="bg-white py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#005b3f]"><BookOpenText className="h-4 w-4" /> Career guides</p>
                <h2 className="mt-2 text-3xl font-black text-slate-900">Latest guides & articles</h2>
              </div>
              <Link to="/blogs/" className="text-sm font-semibold text-[#005b3f]">Read all guides</Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {articles.map((article) => (
                <Link key={article.id} to={`/blogs/${article.slug}/`} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                  {article.thumbnailUrl && <img src={article.thumbnailUrl} alt="" loading="lazy" className="h-44 w-full object-cover" />}
                  <div className="p-5">
                    <h3 className="text-lg font-bold text-slate-900">{article.title}</h3>
                    <div className="rich-article rich-preview mt-2 line-clamp-3 text-sm leading-6 text-slate-600" dangerouslySetInnerHTML={{ __html: sanitizeRichText(article.excerpt, { allowLinks: false }) }} />
                    <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#005b3f]">Read guide <ArrowRight className="h-4 w-4" /></span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="bg-slate-50 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#005b3f]"><ShieldCheck className="h-4 w-4" /> About PakJobInfo</p>
              <h2 className="mt-2 text-3xl font-black text-slate-900">Job information you can verify</h2>
              <p className="mt-4 leading-7 text-slate-700">
                PakJobInfo collects public job advertisements, admission notices and exam results from Pakistani government departments, public service commissions, universities and private employers. For every post we summarise the eligibility, qualification, age limit, location and closing date, and link back to the original advertisement so you can confirm the details yourself.
              </p>
              <p className="mt-4 leading-7 text-slate-700">
                We are an independent information website. We do not recruit candidates, charge job seekers, or act on behalf of any hiring authority. Read our <Link to="/editorial-policy/" className="font-semibold text-[#005b3f] hover:underline">editorial policy</Link> to see how listings are checked and updated, or <Link to="/contact/" className="font-semibold text-[#005b3f] hover:underline">contact us</Link> to report a correction.
              </p>
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900">Tips for applying safely</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {safetyTips.map((tip) => (
                  <div key={tip.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="font-bold text-slate-900">{tip.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{tip.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
