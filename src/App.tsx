import { Suspense } from 'react'
import type { ReactNode } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { HomePage } from './pages/HomePage'

import { AcademicUpdatesPage, AdminDashboardPage, BlogDetailPage, BlogsPage, CategoryPage, JobDetailPage, JobsPage, NotFoundPage, StaticPage } from './lazyPages'

function PageSuspense({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="mx-auto flex min-h-[70vh] max-w-xl items-center justify-center px-4 text-sm text-slate-600">Loading page…</div>}>
      {children}
    </Suspense>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="jobs" element={<PageSuspense><JobsPage /></PageSuspense>} />
          <Route path="jobs/:slug" element={<PageSuspense><JobDetailPage /></PageSuspense>} />
          <Route path="blogs" element={<PageSuspense><BlogsPage /></PageSuspense>} />
          <Route path="blogs/:slug" element={<PageSuspense><BlogDetailPage /></PageSuspense>} />
          <Route path="about" element={<PageSuspense><StaticPage slug="about" /></PageSuspense>} />
          <Route path="contact" element={<PageSuspense><StaticPage slug="contact" /></PageSuspense>} />
          <Route path="disclaimer" element={<PageSuspense><StaticPage slug="disclaimer" /></PageSuspense>} />
          <Route path="privacy-policy" element={<PageSuspense><StaticPage slug="privacy-policy" /></PageSuspense>} />
          <Route path="terms" element={<PageSuspense><StaticPage slug="terms" /></PageSuspense>} />
          <Route path="editorial-policy" element={<PageSuspense><StaticPage slug="editorial-policy" /></PageSuspense>} />
          <Route path="admissions" element={<PageSuspense><AcademicUpdatesPage kind="admissions" /></PageSuspense>} />
          <Route path="results" element={<PageSuspense><AcademicUpdatesPage kind="results" /></PageSuspense>} />
          <Route path="admin" element={<PageSuspense><AdminDashboardPage /></PageSuspense>} />
          <Route path="category/:slug" element={<PageSuspense><CategoryPage /></PageSuspense>} />
          {/* Short category URLs such as /government and /private; unknown paths render a noindex 404. */}
          <Route path=":section" element={<PageSuspense><CategoryPage /></PageSuspense>} />
          <Route path="*" element={<PageSuspense><NotFoundPage /></PageSuspense>} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
