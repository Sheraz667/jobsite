import { useInternalLinkGroups } from '../lib/internalLinks'
import type { InternalLinkOption } from '../lib/internalLinks'

interface InternalLinkPickerProps {
  onPick: (option: InternalLinkOption) => void
  className?: string
}

// Dropdown of the site's own pages, so admins can add internal links without typing URLs.
export function InternalLinkPicker({ onPick, className = '' }: InternalLinkPickerProps) {
  const groups = useInternalLinkGroups()
  const options = groups.flatMap((group) => group.options)

  return (
    <select
      aria-label="Choose a page on this website"
      value=""
      onChange={(event) => {
        const option = options.find((item) => item.url === event.target.value)
        if (option) onPick(option)
      }}
      className={`h-10 min-w-0 rounded-lg border border-emerald-700/30 bg-emerald-50 px-2 text-sm font-medium text-[#013d2d] outline-none focus:border-[#005b3f] ${className}`}
    >
      <option value="">Choose a page on PakJobInfo…</option>
      {groups.map((group) => (
        <optgroup key={group.label} label={group.label}>
          {group.options.map((option) => <option key={option.url} value={option.url}>{option.label}</option>)}
        </optgroup>
      ))}
    </select>
  )
}
