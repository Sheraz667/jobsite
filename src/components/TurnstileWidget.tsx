import { useEffect, useRef } from 'react'

// Cloudflare Turnstile site key for the admin login. It is public (it only identifies the
// widget); the secret key lives in Supabase → Authentication → Attack Protection.
// VITE_TURNSTILE_SITE_KEY overrides it, e.g. Cloudflare's test key 1x00000000000000000000AA locally.
export const turnstileSiteKey: string = import.meta.env.VITE_TURNSTILE_SITE_KEY || '0x4AAAAAAGXRVqlxnmnqZm3m'

interface TurnstileApi {
  render: (element: HTMLElement, options: Record<string, unknown>) => string
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

let scriptPromise: Promise<void> | null = null

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve()
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      scriptPromise = null
      reject(new Error('Turnstile failed to load'))
    }
    document.head.append(script)
  })
  return scriptPromise
}

interface TurnstileWidgetProps {
  onToken: (token: string) => void
  onError?: () => void
}

// Renders the "verify you are human" check. Remount it (change its `key`) to get a new token
// after each sign-in attempt, because a token can be used only once.
export function TurnstileWidget({ onToken, onError }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const callbacksRef = useRef({ onToken, onError })

  useEffect(() => {
    callbacksRef.current = { onToken, onError }
  })

  useEffect(() => {
    if (!turnstileSiteKey) return
    let widgetId: string | undefined
    let cancelled = false

    loadTurnstile()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return
        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: turnstileSiteKey,
          theme: 'light',
          callback: (token: string) => callbacksRef.current.onToken(token),
          'expired-callback': () => callbacksRef.current.onToken(''),
          'error-callback': () => {
            callbacksRef.current.onToken('')
            callbacksRef.current.onError?.()
          },
        })
      })
      .catch(() => callbacksRef.current.onError?.())

    return () => {
      cancelled = true
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId)
    }
  }, [])

  if (!turnstileSiteKey) return null
  return <div ref={containerRef} className="flex min-h-[65px] justify-center" />
}
