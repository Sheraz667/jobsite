import { AlignCenter, AlignLeft, AlignRight, Bold, Heading2, Heading3, Highlighter, Italic, Link2, List, ListOrdered, Underline } from 'lucide-react'
import type { ClipboardEvent, ComponentType, MouseEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { InternalLinkPicker } from './InternalLinkPicker'
import { sanitizeRichText } from '../lib/sanitizeRichText'

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  label?: string
  allowLinks?: boolean
}

interface ToolbarAction {
  label: string
  icon: ComponentType<{ className?: string }>
  action: () => void
  // execCommand name used to show the button as active for the current selection.
  stateCommand?: string
}

const toolbarButtonClass = 'inline-flex h-9 w-9 items-center justify-center rounded-lg border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005b3f]'
const inactiveButtonClass = 'border-slate-200 bg-white text-slate-700 hover:border-[#f7d154] hover:bg-[#013d2d] hover:text-white'
const activeButtonClass = 'border-[#013d2d] bg-[#013d2d] text-white'
const trackedCommands = ['bold', 'italic', 'underline', 'insertUnorderedList', 'insertOrderedList']

// Keeps the current selection inside the editor when a toolbar button is pressed.
const keepEditorSelection = (event: MouseEvent) => event.preventDefault()

export function RichTextEditor({ value, onChange, label = 'Rich text content', allowLinks = true }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null)
  const linkInputRef = useRef<HTMLInputElement>(null)
  const lastEmittedValueRef = useRef<string | null>(null)
  const savedRangeRef = useRef<Range | null>(null)
  const [linkPanelOpen, setLinkPanelOpen] = useState(false)
  const [linkHref, setLinkHref] = useState('')
  const [linkError, setLinkError] = useState('')
  const [activeCommands, setActiveCommands] = useState<string[]>([])

  // Only write to the DOM when the value really changed from outside (loading or resetting a
  // form). Rewriting innerHTML while typing would move the caret to the start of the editor.
  useEffect(() => {
    const editor = editorRef.current
    if (!editor) return
    if (value === lastEmittedValueRef.current || value === editor.innerHTML) return
    const safeValue = sanitizeRichText(value)
    if (editor.innerHTML !== safeValue) {
      editor.innerHTML = safeValue
      savedRangeRef.current = null
    }
  }, [value])

  const selectionInsideEditor = () => {
    const editor = editorRef.current
    const selection = window.getSelection()
    if (!editor || !selection?.rangeCount) return null
    const range = selection.getRangeAt(0)
    return editor.contains(range.commonAncestorContainer) ? range : null
  }

  const refreshActiveCommands = () => {
    setActiveCommands((current) => {
      const next = trackedCommands.filter((command) => {
        try {
          return document.queryCommandState(command)
        } catch {
          return false
        }
      })
      return next.length === current.length && next.every((command, index) => command === current[index]) ? current : next
    })
  }

  // Remember the latest selection inside this editor however it was made (mouse released
  // outside the box, keyboard, double-click, touch), so toolbar buttons act on the right text.
  useEffect(() => {
    const handleSelectionChange = () => {
      const range = selectionInsideEditor()
      if (!range) return
      savedRangeRef.current = range.cloneRange()
      refreshActiveCommands()
    }
    document.addEventListener('selectionchange', handleSelectionChange)
    return () => document.removeEventListener('selectionchange', handleSelectionChange)
  }, [])

  useEffect(() => {
    if (linkPanelOpen) linkInputRef.current?.focus({ preventScroll: true })
  }, [linkPanelOpen])

  const emitChange = () => {
    const editor = editorRef.current
    if (!editor) return
    const nextValue = editor.innerHTML
    lastEmittedValueRef.current = nextValue
    onChange(nextValue)
  }

  // Put the caret back only when focus has left the editor (for example after typing a link
  // URL). If the selection is already inside the editor it is used as is.
  const ensureEditorSelection = (editor: HTMLDivElement) => {
    if (selectionInsideEditor()) return true
    const range = savedRangeRef.current
    const selection = window.getSelection()
    if (!range || !selection || !editor.contains(range.commonAncestorContainer)) return false
    editor.focus({ preventScroll: true })
    selection.removeAllRanges()
    selection.addRange(range)
    return true
  }

  const runCommand = (command: string, commandValue?: string) => {
    const editor = editorRef.current
    if (!editor) return
    if (!ensureEditorSelection(editor)) {
      editor.focus({ preventScroll: true })
      if (!selectionInsideEditor()) return
    }
    document.execCommand('styleWithCSS', false, 'false')
    document.execCommand(command, false, commandValue)
    emitChange()
    refreshActiveCommands()
  }

  const openLinkPanel = () => {
    const range = selectionInsideEditor()
    if (!range || range.collapsed) {
      setLinkError('Select the text for your link first.')
      setLinkPanelOpen(true)
      return
    }

    savedRangeRef.current = range.cloneRange()
    setLinkHref('')
    setLinkError('')
    setLinkPanelOpen(true)
  }

  const applyLink = (href: string = linkHref) => {
    const trimmedHref = href.trim()
    if (!(trimmedHref.startsWith('/') && !trimmedHref.startsWith('//')) && !/^https?:\/\//i.test(trimmedHref)) {
      setLinkError('Use an internal path like /jobs or a full http:// or https:// link.')
      return
    }

    const editor = editorRef.current
    const range = savedRangeRef.current
    if (!editor || !range || range.collapsed || !editor.contains(range.commonAncestorContainer)) {
      setLinkError('Select the link text in the article before inserting a link.')
      return
    }

    ensureEditorSelection(editor)
    document.execCommand('createLink', false, trimmedHref)
    emitChange()
    setLinkPanelOpen(false)
    setLinkError('')
  }

  // Paste from Word, Google Docs or websites as clean formatting instead of their fonts,
  // colours and sizes.
  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    const html = event.clipboardData.getData('text/html')
    const text = event.clipboardData.getData('text/plain')
    if (!html && !text) return
    event.preventDefault()
    if (html) {
      document.execCommand('insertHTML', false, sanitizeRichText(html, { allowLinks }))
    } else {
      document.execCommand('insertText', false, text)
    }
    emitChange()
  }

  const toolbarActions: ToolbarAction[] = [
    { label: 'Bold', icon: Bold, action: () => runCommand('bold'), stateCommand: 'bold' },
    { label: 'Italic', icon: Italic, action: () => runCommand('italic'), stateCommand: 'italic' },
    { label: 'Underline', icon: Underline, action: () => runCommand('underline'), stateCommand: 'underline' },
    { label: 'Highlight', icon: Highlighter, action: () => runCommand('hiliteColor', '#fff3a3') },
    { label: 'Align left', icon: AlignLeft, action: () => runCommand('justifyLeft') },
    { label: 'Align center', icon: AlignCenter, action: () => runCommand('justifyCenter') },
    { label: 'Align right', icon: AlignRight, action: () => runCommand('justifyRight') },
    { label: 'Heading 2', icon: Heading2, action: () => runCommand('formatBlock', 'h2') },
    { label: 'Heading 3', icon: Heading3, action: () => runCommand('formatBlock', 'h3') },
    { label: 'Bulleted list', icon: List, action: () => runCommand('insertUnorderedList'), stateCommand: 'insertUnorderedList' },
    { label: 'Numbered list', icon: ListOrdered, action: () => runCommand('insertOrderedList'), stateCommand: 'insertOrderedList' },
    { label: 'Insert link', icon: Link2, action: openLinkPanel },
  ]

  return (
    <div className="rounded-xl border border-slate-300 bg-white focus-within:border-[#005b3f]">
      {/* Sticky so the toolbar stays reachable while writing a long article. */}
      <div className="sticky top-20 z-20 flex flex-wrap gap-1 rounded-t-xl border-b border-slate-200 bg-slate-50 p-2" role="toolbar" aria-label={`${label} formatting`}>
        {toolbarActions.filter(({ label: actionLabel }) => allowLinks || actionLabel !== 'Insert link').map(({ label: actionLabel, icon: Icon, action, stateCommand }) => {
          const isActive = stateCommand ? activeCommands.includes(stateCommand) : false
          return (
            <button
              key={actionLabel}
              type="button"
              title={actionLabel}
              aria-label={actionLabel}
              aria-pressed={stateCommand ? isActive : undefined}
              onMouseDown={keepEditorSelection}
              onClick={action}
              className={`${toolbarButtonClass} ${isActive ? activeButtonClass : inactiveButtonClass}`}
            >
              <Icon className="h-4 w-4" />
            </button>
          )
        })}
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-label={label}
        aria-multiline="true"
        data-placeholder={`Write ${label.toLowerCase()} here. Select text to format it...`}
        onFocus={() => document.execCommand('defaultParagraphSeparator', false, 'p')}
        onInput={emitChange}
        onPaste={handlePaste}
        className="rich-text-editor rich-article min-h-64 rounded-b-xl p-4 text-sm leading-7 text-slate-800 outline-none"
      />
      {linkPanelOpen && (
        <div className="flex flex-col gap-2 rounded-b-xl border-t border-slate-200 bg-slate-50 p-3 sm:flex-row sm:flex-wrap sm:items-center">
          {/* Linking to our own pages: pick one and the link is added straight away. */}
          <InternalLinkPicker onPick={(option) => { setLinkHref(option.url); applyLink(option.url) }} className="sm:basis-full" />
          <label className="sr-only" htmlFor="article-link-url">Internal path or external URL</label>
          <input
            ref={linkInputRef}
            id="article-link-url"
            type="text"
            value={linkHref}
            onChange={(event) => { setLinkHref(event.target.value); setLinkError('') }}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); applyLink() } }}
            placeholder="/jobs or https://example.com"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#005b3f]"
          />
          <button type="button" onClick={() => applyLink()} className="rounded-lg bg-[#013d2d] px-3 py-2 text-sm font-semibold text-white hover:bg-[#005b3f]">Add link</button>
          <button type="button" onClick={() => { setLinkPanelOpen(false); setLinkError('') }} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">Cancel</button>
          {linkError && <p role="alert" className="text-sm text-red-700 sm:basis-full">{linkError}</p>}
        </div>
      )}
    </div>
  )
}
