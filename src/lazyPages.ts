import { createElement, lazy } from 'react'
import type { ComponentType } from 'react'

// A lazily loaded page that renders straight away, without a Suspense fallback, once its code has
// been fetched. main.tsx preloads the current page's code before the first render, so a visitor
// never sees "Loading page…" push the footer down (a layout shift).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyProps = any

function lazyPage(load: () => Promise<ComponentType<AnyProps>>) {
  let Loaded: ComponentType<AnyProps> | null = null
  let pending: Promise<ComponentType<AnyProps>> | null = null
  const preload = () => (pending ??= load().then((component) => (Loaded = component)))
  const Lazy = lazy(() => preload().then((component) => ({ default: component })))
  function Page(props: AnyProps) {
    return createElement(Loaded ?? Lazy, props)
  }
  return Object.assign(Page, { preload })
}

export const AcademicUpdatesPage = lazyPage(() => import('./pages/AcademicUpdatesPage').then((module) => module.AcademicUpdatesPage))
export const BlogDetailPage = lazyPage(() => import('./pages/BlogDetailPage').then((module) => module.BlogDetailPage))
export const BlogsPage = lazyPage(() => import('./pages/BlogsPage').then((module) => module.BlogsPage))
export const CategoryPage = lazyPage(() => import('./pages/CategoryPage').then((module) => module.CategoryPage))
export const JobDetailPage = lazyPage(() => import('./pages/JobDetailPage').then((module) => module.JobDetailPage))
export const JobsPage = lazyPage(() => import('./pages/JobsPage').then((module) => module.JobsPage))
export const NotFoundPage = lazyPage(() => import('./pages/NotFoundPage').then((module) => module.NotFoundPage))
export const StaticPage = lazyPage(() => import('./pages/StaticPage').then((module) => module.StaticPage))
export const AdminDashboardPage = lazyPage(() => import('./pages/AdminDashboardPage').then((module) => module.AdminDashboardPage))

const staticSlugs = new Set(['about', 'contact', 'disclaimer', 'privacy-policy', 'terms', 'editorial-policy'])

// Fetches the code of the page for this path (mirrors the routes in App.tsx).
export function preloadPageFor(pathname: string): Promise<unknown> {
  const parts = pathname.split('/').filter(Boolean)
  if (parts.length === 0) return Promise.resolve() // home page is not lazy
  const [first, second] = parts
  if (first === 'jobs') return second ? JobDetailPage.preload() : JobsPage.preload()
  if (first === 'blogs') return second ? BlogDetailPage.preload() : BlogsPage.preload()
  if (first === 'admissions' || first === 'results') return AcademicUpdatesPage.preload()
  if (first === 'admin') return AdminDashboardPage.preload()
  if (staticSlugs.has(first)) return StaticPage.preload()
  // Category pages (/government/, /category/<slug>/); unknown paths also go through CategoryPage.
  if (first === 'category' || parts.length === 1) return Promise.all([CategoryPage.preload(), NotFoundPage.preload()])
  return NotFoundPage.preload()
}
