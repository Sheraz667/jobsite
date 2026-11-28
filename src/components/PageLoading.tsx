export function PageLoading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center px-4 text-sm text-slate-600">
      {label}
    </div>
  )
}
