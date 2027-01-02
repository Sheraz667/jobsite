import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { blogsReady } from './lib/blogStore'
import { categoriesReady } from './lib/categoryStore'
import { jobsReady } from './lib/jobStore'
import { preloadPageFor } from './lazyPages'
import { pagesReady } from './lib/pageStore'
import { updatesReady } from './lib/updateStore'

function render() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

// Public pages arrive pre-rendered with their real content. Keep that on screen until the data has
// loaded (at most 3 seconds) so the app replaces it once with the finished page, instead of
// flashing a "Loading…" state that pushes the layout around.
const isAdmin = window.location.pathname.startsWith('/admin')
if (isAdmin) {
  void preloadPageFor(window.location.pathname).finally(render)
} else {
  const dataLoaded = Promise.allSettled([jobsReady, blogsReady, categoriesReady, updatesReady, pagesReady, preloadPageFor(window.location.pathname)])
  const timeLimit = new Promise((resolve) => setTimeout(resolve, 3000))
  void Promise.race([dataLoaded, timeLimit]).then(render)
}
