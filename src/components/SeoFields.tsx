import { Search } from 'lucide-react'

export interface SeoValues {
  seoTitle: string
  seoDescription: string
  seoKeywords: string
}

interface SeoFieldsProps {
  values: SeoValues
  onChange: (patch: Partial<SeoValues>) => void
  // What is used when a field is left empty, shown as the placeholder and in the preview.
  fallbackTitle: string
  fallbackDescription: string
  path: string
}

const titleLimit = 60
const descriptionLimit = 155

function Counter({ length, limit }: { length: number; limit: number }) {
  const tone = length === 0 ? 'text-slate-400' : length > limit ? 'text-red-600' : 'text-emerald-700'
  return <span className={`text-xs font-semibold ${tone}`}>{length}/{limit}</span>
}

// SEO title, description and keywords with live counters and a Google-style preview.
export function SeoFields({ values, onChange, fallbackTitle, fallbackDescription, path }: SeoFieldsProps) {
  const previewTitle = values.seoTitle.trim() || fallbackTitle
  const previewDescription = values.seoDescription.trim() || fallbackDescription

  return (
    <fieldset className="rounded-xl border border-slate-200 p-4">
      <legend className="flex items-center gap-1.5 px-1 text-sm font-semibold text-slate-700"><Search className="size-4" /> Google / SEO (optional)</legend>
      <p className="mb-3 text-xs leading-5 text-slate-500">Leave empty to use the automatic text shown in the preview.</p>
      <div className="space-y-3">
        <label className="block text-sm font-medium text-slate-700">
          <span className="flex items-center justify-between">SEO title <Counter length={values.seoTitle.trim().length} limit={titleLimit} /></span>
          <input value={values.seoTitle} onChange={(event) => onChange({ seoTitle: event.target.value })} placeholder={fallbackTitle} className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#005b3f]" />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          <span className="flex items-center justify-between">Meta description <Counter length={values.seoDescription.trim().length} limit={descriptionLimit} /></span>
          <textarea rows={3} value={values.seoDescription} onChange={(event) => onChange({ seoDescription: event.target.value })} placeholder={fallbackDescription} className="mt-1 w-full resize-y rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#005b3f]" />
        </label>
        <label className="block text-sm font-medium text-slate-700">Keywords <span className="font-normal text-slate-500">(comma separated)</span>
          <input value={values.seoKeywords} onChange={(event) => onChange({ seoKeywords: event.target.value })} placeholder="ppsc jobs 2027, lecturer jobs punjab" className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#005b3f]" />
        </label>
        <div className="rounded-xl border border-slate-200 bg-white p-3" aria-label="Google search preview">
          <p className="text-xs text-slate-500">pakjobinfo.com{path}</p>
          <p className="mt-0.5 line-clamp-1 text-base text-[#1a0dab]">{previewTitle}</p>
          <p className="mt-0.5 line-clamp-2 text-sm leading-5 text-slate-600">{previewDescription}</p>
        </div>
      </div>
    </fieldset>
  )
}
