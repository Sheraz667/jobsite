import { ArrowRight, BookOpenText, CalendarDays } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useBlogs, useBlogsLoaded } from '../lib/blogStore'
import { sanitizeRichText } from '../lib/sanitizeRichText'
import { sortByNewest } from '../lib/sortByNewest'
import type { BlogArticle } from '../types.blog'

const articleCount = 7
// Desktop columns for the smaller cards, chosen so no card is left alone on the last row.
const desktopColumns: Record<number, string> = { 1: 'lg:grid-cols-2', 2: 'lg:grid-cols-2', 4: 'lg:grid-cols-4' }

// Image that shows a shimmer until it has loaded, then fades in.
function FadeImage({ src, className = '', eager = false }: { src: string; className?: string; eager?: boolean }) {
  const imageRef = useRef<HTMLImageElement>(null)
  const [state, setState] = useState<'loading' | 'loaded' | 'failed'>(src ? 'loading' : 'failed')

  useEffect(() => {
    const image = imageRef.current
    if (image?.complete) setState(image.naturalWidth > 0 ? 'loaded' : 'failed')
  }, [src])

  return (
    <div className={`media-frame ${state !== 'loading' ? 'is-loaded' : ''} ${className}`}>
      <div className="media-skeleton" aria-hidden="true" />
      {state === 'failed' ? (
        // Missing or broken thumbnail: show a calm brand placeholder instead of a broken image.
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-emerald-50 to-emerald-100 text-[#005b3f]/40" aria-hidden="true">
          <BookOpenText className="h-10 w-10" />
        </div>
      ) : (
        <img
          ref={imageRef}
          src={src}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setState('loaded')}
          onError={() => setState('failed')}
          className="media-img h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      )}
    </div>
  )
}

function Excerpt({ html, className }: { html: string; className: string }) {
  return <div className={`rich-article rich-preview ${className}`} dangerouslySetInnerHTML={{ __html: sanitizeRichText(html, { allowLinks: false }) }} />
}

function FeaturedArticle({ article }: { article: BlogArticle }) {
  return (
    <Link
      to={`/blogs/${article.slug}/`}
      className="reveal group grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl lg:grid-cols-[1.1fr_0.9fr]"
    >
      <FadeImage src={article.thumbnailUrl} eager className="aspect-[16/10] lg:aspect-auto lg:min-h-[20rem]" />
      <div className="flex flex-col justify-center p-6 sm:p-8">
        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#f7d154]/30 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[#013d2d]">Latest guide</span>
        <h3 className="mt-4 text-2xl font-black leading-tight text-slate-900 sm:text-3xl">{article.title}</h3>
        <Excerpt html={article.excerpt} className="mt-3 line-clamp-4 text-base leading-7 text-slate-600" />
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-sm text-slate-500"><CalendarDays className="h-4 w-4" /> {article.createdAt}</span>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#013d2d] px-5 py-2.5 text-sm font-semibold text-white transition group-hover:bg-[#005b3f]">
            Read guide <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </Link>
  )
}

function ArticleCard({ article }: { article: BlogArticle }) {
  return (
    <Link
      to={`/blogs/${article.slug}/`}
      className="reveal group flex gap-4 overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg sm:flex-col sm:gap-0 sm:p-0"
    >
      <FadeImage src={article.thumbnailUrl} className="aspect-square w-24 shrink-0 rounded-xl sm:aspect-[16/10] sm:w-full sm:rounded-none" />
      <div className="flex min-w-0 flex-1 flex-col sm:p-5">
        <span className="text-xs font-semibold text-[#005b3f]">{article.createdAt}</span>
        <h3 className="mt-1 line-clamp-3 font-bold leading-snug text-slate-900 sm:mt-2 sm:text-lg">{article.title}</h3>
        <div className="hidden sm:block">
          <Excerpt html={article.excerpt} className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600" />
        </div>
        <span className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-[#005b3f] sm:pt-4">
          Read <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  )
}

function ArticlesSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-6">
      <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white lg:grid-cols-[1.1fr_0.9fr]">
        <div className="media-frame aspect-[16/10] lg:aspect-auto lg:min-h-[20rem]"><div className="media-skeleton" /></div>
        <div className="space-y-3 p-8">
          <div className="media-frame h-5 w-28 rounded-full"><div className="media-skeleton" /></div>
          <div className="media-frame h-8 w-4/5 rounded-lg"><div className="media-skeleton" /></div>
          <div className="media-frame h-4 w-full rounded"><div className="media-skeleton" /></div>
          <div className="media-frame h-4 w-2/3 rounded"><div className="media-skeleton" /></div>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-3 sm:flex-col sm:p-0">
            <div className="media-frame aspect-square w-24 rounded-xl sm:aspect-[16/10] sm:w-full sm:rounded-none"><div className="media-skeleton" /></div>
            <div className="flex-1 space-y-2 sm:p-5">
              <div className="media-frame h-4 w-24 rounded"><div className="media-skeleton" /></div>
              <div className="media-frame h-5 w-full rounded"><div className="media-skeleton" /></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// Homepage section with the newest guides: one featured article and a grid of recent ones.
export function HomeArticles() {
  const blogs = useBlogs()
  const loaded = useBlogsLoaded()
  const [featured, ...others] = sortByNewest(blogs.filter((article) => article.status === 'Published')).slice(0, articleCount)

  if (loaded && !featured) return null

  return (
    <section aria-labelledby="home-articles-heading" className="bg-gradient-to-b from-emerald-50/70 to-white py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#005b3f]"><BookOpenText className="h-4 w-4" /> Career guides</p>
            <h2 id="home-articles-heading" className="mt-2 text-3xl font-black text-slate-900">Latest guides & articles</h2>
            <p className="mt-2 max-w-2xl text-slate-600">Step-by-step help with applications, documents, admissions and government programmes in Pakistan.</p>
          </div>
          <Link to="/blogs/" className="group inline-flex items-center gap-2 rounded-full border border-[#013d2d]/20 bg-white px-4 py-2 text-sm font-semibold text-[#013d2d] shadow-sm transition hover:border-[#013d2d] hover:bg-[#013d2d] hover:text-white">
            All guides <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {!featured ? <ArticlesSkeleton /> : (
          <div className="space-y-6">
            <FeaturedArticle article={featured} />
            {others.length > 0 && (
              <div className={`grid gap-4 sm:grid-cols-2 sm:gap-6 ${desktopColumns[others.length] ?? 'lg:grid-cols-3'}`}>
                {others.map((article) => <ArticleCard key={article.id} article={article} />)}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
