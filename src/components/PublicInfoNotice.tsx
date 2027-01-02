import { Info } from 'lucide-react'
import { Link } from 'react-router-dom'

interface PublicInfoNoticeProps {
  // "full" on a single job, admission or result; "compact" above lists.
  variant?: 'full' | 'compact'
  className?: string
}

// States that PakJobInfo is independent, only shares information from official sources for public
// awareness, and never recruits or charges candidates.
export function PublicInfoNotice({ variant = 'full', className = '' }: PublicInfoNoticeProps) {
  if (variant === 'compact') {
    return (
      <p className={`flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900 ${className}`}>
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>
          PakJobInfo is an independent website, not a government body. We list information from official sources for public awareness only. Always apply through the official link. <Link to="/disclaimer/" className="font-semibold underline">Read the disclaimer</Link>
        </span>
      </p>
    )
  }

  return (
    <aside aria-label="Disclaimer" className={`rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-950 ${className}`}>
      <p className="flex items-center gap-2 font-bold"><Info className="size-5 shrink-0" aria-hidden="true" /> Please note</p>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-6">
        <li><strong>PakJobInfo is an independent website.</strong> We are not a government department and are not linked to any recruiting organisation.</li>
        <li>We share information taken from <strong>official sources</strong> (such as the organisation's website, the National Jobs Portal or the official advertisement) for <strong>public awareness</strong> only.</li>
        <li>We do not recruit, shortlist or charge anyone. <strong>Never pay anyone who promises you this job.</strong></li>
        <li>Details can change. <strong>Check the official notice and apply only through the official link.</strong></li>
      </ul>
      <p lang="ur" dir="rtl" className="mt-3 border-t border-amber-200 pt-3 text-sm leading-7">
        یہ سرکاری ویب سائٹ نہیں ہے۔ ہم صرف سرکاری ذرائع سے لی گئی معلومات عوامی آگاہی کے لیے شائع کرتے ہیں۔ درخواست ہمیشہ سرکاری لنک سے دیں اور کسی کو نوکری کے لیے پیسے نہ دیں۔
      </p>
      <p className="mt-2 text-xs"><Link to="/disclaimer/" className="font-semibold underline">Read our full disclaimer</Link></p>
    </aside>
  )
}
