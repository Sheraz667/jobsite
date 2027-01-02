import { useSyncExternalStore } from 'react'
import { isSupabaseConfigured, supabase } from './supabase'
import { normalizeImageUrl } from './imageUrl'
import type { BlogArticle } from '../types.blog'

const storageKey = 'jobsite-blogs'
const listeners = new Set<() => void>()

function readStoredBlogs(): BlogArticle[] {
  try {
    const stored = localStorage.getItem(storageKey)
    if (!stored) return []
    const parsed: unknown = JSON.parse(stored)
    return Array.isArray(parsed) ? parsed as BlogArticle[] : []
  } catch {
    return []
  }
}

let blogSnapshot: BlogArticle[] = isSupabaseConfigured ? [] : readStoredBlogs()
let blogsLoaded = !isSupabaseConfigured

function notify() {
  listeners.forEach((listener) => listener())
}

function handleStorage(event: StorageEvent) {
  if (event.key === storageKey) {
    blogSnapshot = readStoredBlogs()
    notify()
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', handleStorage)
}

// Settles when the first load has finished (or failed); main.tsx waits for it before rendering.
export const blogsReady: Promise<void> = isSupabaseConfigured ? reloadBlogs() : Promise.resolve()

export async function reloadBlogs() {
  if (!isSupabaseConfigured) return
  const { data, error } = await supabase.from('blogs').select('*').order('created_at', { ascending: false })
  blogsLoaded = true
  if (error) {
    console.error('Blog load failed:', error.message)
    notify()
    return
  }
  blogSnapshot = (data ?? []).map((row) => ({
    id: String(row.external_id ?? row.id),
    title: String(row.title),
    slug: String(row.slug),
    excerpt: String(row.excerpt),
    content: String(row.content),
    thumbnailUrl: normalizeImageUrl(String(row.thumbnail_url ?? '')),
    additionalLinks: Array.isArray(row.additional_links) ? row.additional_links as BlogArticle['additionalLinks'] : [],
    relatedArticleIds: Array.isArray(row.related_article_ids) ? row.related_article_ids as string[] : [],
    socialLinks: row.social_links && typeof row.social_links === 'object'
      ? row.social_links as BlogArticle['socialLinks']
      : undefined,
    status: String(row.status) as BlogArticle['status'],
    seoTitle: row.seo_title ? String(row.seo_title) : undefined,
    seoDescription: row.seo_description ? String(row.seo_description) : undefined,
    seoKeywords: Array.isArray(row.seo_keywords) ? row.seo_keywords.map(String) : [],
    aiGenerated: Boolean(row.ai_generated),
    createdAt: String(row.created_at).slice(0, 10),
    updatedAt: String(row.updated_at).slice(0, 10),
  }))
  notify()
}

export function useBlogs() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => blogSnapshot,
    () => [],
  )
}

export function useBlogsLoaded() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => blogsLoaded,
    () => !isSupabaseConfigured,
  )
}

export function saveBlogs(update: BlogArticle[] | ((current: BlogArticle[]) => BlogArticle[])) {
  const previous = blogSnapshot
  blogSnapshot = typeof update === 'function' ? update(blogSnapshot) : update
  try {
    if (isSupabaseConfigured) localStorage.removeItem(storageKey)
    else localStorage.setItem(storageKey, JSON.stringify(blogSnapshot))
  } catch {
    // Keep the current session usable if browser storage is unavailable.
  }
  notify()

  if (isSupabaseConfigured) {
    const previousIds = new Set(previous.map((blog) => blog.id))
    const nextIds = new Set(blogSnapshot.map((blog) => blog.id))
    const changed = blogSnapshot.filter((blog) => !previousIds.has(blog.id) || JSON.stringify(blog) !== JSON.stringify(previous.find((item) => item.id === blog.id)))
    void Promise.all([
      ...changed.map((blog) => supabase.from('blogs').upsert({
        external_id: blog.id,
        title: blog.title,
        slug: blog.slug,
        excerpt: blog.excerpt,
        content: blog.content,
        thumbnail_url: blog.thumbnailUrl,
        additional_links: blog.additionalLinks ?? [],
        related_article_ids: blog.relatedArticleIds ?? [],
        social_links: blog.socialLinks ?? {},
        status: blog.status,
        seo_title: blog.seoTitle || null,
        seo_description: blog.seoDescription || null,
        seo_keywords: blog.seoKeywords ?? [],
        updated_at: blog.updatedAt,
      }, { onConflict: 'external_id' })),
      ...previous.filter((blog) => !nextIds.has(blog.id)).map((blog) => supabase.from('blogs').delete().eq('external_id', blog.id)),
    ]).then((results) => {
      const failed = results.find((result) => result.error)
      if (failed?.error) console.error('Blog save failed:', failed.error.message)
    })
  }
}