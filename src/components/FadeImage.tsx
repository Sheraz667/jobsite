import { BookOpenText } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

// Image that shows a shimmer until it has loaded, then fades in.
export function FadeImage({ src, className = '', eager = false }: { src: string; className?: string; eager?: boolean }) {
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
