import { useSyncExternalStore } from 'react'
import { isSupabaseConfigured, supabase } from './supabase'
import { staticPages } from '../content/staticPages'
import type { ManagedPage } from '../types.page'

export const defaultPages: ManagedPage[] = staticPages

const listeners = new Set<() => void>()
let pageSnapshot = defaultPages

function notify() {
  listeners.forEach((listener) => listener())
}

export function usePages() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => pageSnapshot,
    () => defaultPages,
  )
}

export function getPagesSnapshot() {
  return pageSnapshot
}

export async function reloadPages() {
  if (!isSupabaseConfigured) return
  const { data, error } = await supabase.from('static_pages').select('*')
  if (error) {
    console.error('Page content load failed:', error.message)
    return
  }
  const storedPages = (data ?? []).map((row) => ({
    slug: String(row.slug),
    title: String(row.title),
    intro: String(row.intro ?? ''),
    list: Array.isArray(row.content_list) ? row.content_list.map(String) : [],
    actionHref: row.action_href ? String(row.action_href) : undefined,
    actionLabel: row.action_label ? String(row.action_label) : undefined,
    updatedAt: String(row.updated_at ?? '').slice(0, 10),
  }))
  pageSnapshot = defaultPages.map((defaultPage) => storedPages.find((page) => page.slug === defaultPage.slug) ?? defaultPage)
  notify()
}

export async function savePage(page: ManagedPage): Promise<string | null> {
  if (!isSupabaseConfigured) {
    pageSnapshot = pageSnapshot.map((item) => item.slug === page.slug ? page : item)
    notify()
    return null
  }

  const { error } = await supabase.from('static_pages').upsert({
    slug: page.slug,
    title: page.title,
    intro: page.intro,
    content_list: page.list,
    action_href: page.actionHref || null,
    action_label: page.actionLabel || null,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'slug' })
  if (error) return error.message
  pageSnapshot = pageSnapshot.map((item) => item.slug === page.slug ? page : item)
  notify()
  return null
}

// Settles when the first load has finished (or failed); main.tsx waits for it before rendering.
export const pagesReady: Promise<void> = isSupabaseConfigured ? reloadPages().then(() => undefined) : Promise.resolve()
