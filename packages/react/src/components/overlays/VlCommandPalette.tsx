import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlScrollArea } from '../layout'
import { useBackHandler } from '../../hooks/useBackNavigation'
import { useLocale } from '../../hooks/useLocale'
import { useFocusMemory } from '../../styles/motion'

export interface CommandPaletteItem {
  id: string
  label: string
  subtitle?: string
  excerpt?: string
  group?: string
  /** Alias for `group` */
  category?: string
  icon?: IconName
  shortcut?: string
  badge?: string
  keywords?: string[]
}

export interface VlCommandPaletteProps {
  open: boolean
  onClose?: () => void
  onOpenChange?: (open: boolean) => void
  items: CommandPaletteItem[]
  onSelect?: (item: CommandPaletteItem) => void
  placeholder?: string
  emptyText?: string
  allowRegex?: boolean
  enableHotkey?: boolean
  teleport?: boolean
  contained?: boolean
}

interface MatchedSegment {
  text: string
  hit: boolean
}

function splitMatch(source: string, needle: string, regexObj: RegExp | null): MatchedSegment[] {
  if (!source || (!needle && !regexObj)) return [{ text: source, hit: false }]
  const segs: MatchedSegment[] = []
  if (regexObj) {
    const r = new RegExp(
      regexObj.source,
      regexObj.flags.includes('g') ? regexObj.flags : `${regexObj.flags}g`,
    )
    let lastIdx = 0
    let guard = 0
    for (const m of source.matchAll(r)) {
      if (guard++ > 20 || !m[0]) break
      const start = m.index ?? 0
      if (start > lastIdx) segs.push({ text: source.slice(lastIdx, start), hit: false })
      segs.push({ text: m[0], hit: true })
      lastIdx = start + m[0].length
    }
    if (lastIdx < source.length) segs.push({ text: source.slice(lastIdx), hit: false })
    return segs.length ? segs : [{ text: source, hit: false }]
  }

  const lowerSrc = source.toLowerCase()
  const lowerQ = needle.toLowerCase()
  const idx = lowerSrc.indexOf(lowerQ)
  if (idx < 0) return [{ text: source, hit: false }]
  if (idx > 0) segs.push({ text: source.slice(0, idx), hit: false })
  segs.push({ text: source.slice(idx, idx + needle.length), hit: true })
  if (idx + needle.length < source.length) {
    segs.push({ text: source.slice(idx + needle.length), hit: false })
  }
  return segs
}

export function VlCommandPalette({
  open,
  onClose,
  onOpenChange,
  items,
  onSelect,
  placeholder,
  emptyText,
  allowRegex = true,
  enableHotkey = false,
  teleport = true,
  contained = false,
}: VlCommandPaletteProps) {
  const { messages } = useLocale()
  const focusMem = useFocusMemory()
  const isClient = typeof window !== 'undefined'

  const [query, setQuery] = useState('')
  const [useRegex, setUseRegex] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const regexCompile = useMemo<{ regex: RegExp | null; error: string | null }>(() => {
    const q = query.trim()
    if (!useRegex || !q) return { regex: null, error: null }
    try {
      return { regex: new RegExp(q, 'i'), error: null }
    } catch (err) {
      return {
        regex: null,
        error: err instanceof Error ? err.message : messages.commandPalette.regexSyntaxError,
      }
    }
  }, [query, useRegex, messages.commandPalette.regexSyntaxError])

  const filteredItems = useMemo(() => {
    const q = query.trim()
    if (!q) return items
    if (useRegex) {
      const rx = regexCompile.regex
      if (!rx) return []
      return items.filter((item) => {
        const hay = `${item.label} ${item.subtitle ?? ''} ${item.excerpt ?? ''} ${item.group ?? item.category ?? ''} ${(item.keywords ?? []).join(' ')}`
        return rx.test(hay)
      })
    }
    const lower = q.toLowerCase()
    return items.filter((item) => {
      const hay =
        `${item.label} ${item.subtitle ?? ''} ${item.excerpt ?? ''} ${item.group ?? item.category ?? ''} ${(item.keywords ?? []).join(' ')}`.toLowerCase()
      return hay.includes(lower)
    })
  }, [items, query, useRegex, regexCompile.regex])

  const close = useCallback(() => {
    onOpenChange?.(false)
    onClose?.()
  }, [onClose, onOpenChange])

  useBackHandler(
    open && !contained,
    () => {
      close()
      return true
    },
    290,
  )

  const prevOpenRef = useRef(open)
  useEffect(() => {
    if (open) {
      if (!prevOpenRef.current) focusMem.capture()
      setQuery('')
      setActiveIndex(0)
      requestAnimationFrame(() => inputRef.current?.focus())
    } else if (prevOpenRef.current) {
      focusMem.restore()
    }
    prevOpenRef.current = open
  }, [open, focusMem])

  useEffect(() => {
    setActiveIndex(0)
  }, [filteredItems.length, query])

  useEffect(() => {
    if (!enableHotkey || typeof document === 'undefined') return
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (open) close()
        else onOpenChange?.(true)
      }
    }
    document.addEventListener('keydown', onGlobalKey)
    return () => document.removeEventListener('keydown', onGlobalKey)
  }, [enableHotkey, open, close, onOpenChange])

  const choose = (item: CommandPaletteItem) => {
    onSelect?.(item)
    close()
  }

  const onInputKeydown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (filteredItems.length) setActiveIndex((i) => (i + 1) % filteredItems.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (filteredItems.length) {
        setActiveIndex((i) => (i - 1 + filteredItems.length) % filteredItems.length)
      }
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const target = filteredItems[activeIndex]
      if (target) choose(target)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      close()
    }
  }

  if (!open) return null

  const trimmed = query.trim()
  const content = (
    <div
      className={`vl-cmd-backdrop${contained ? ' contained' : ''}`}
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="vl-cmd-box shape-rect" role="dialog" aria-label={messages.commandPalette.ariaLabel}>
        <div className="vl-cmd-search-bar">
          <VlIcon name="search" size={15} className="vl-cmd-lead" />
          <input
            ref={inputRef}
            value={query}
            type="text"
            className="vl-cmd-input"
            placeholder={placeholder ?? 'Search commands...'}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKeydown}
          />
          {allowRegex && (
            <button
              type="button"
              className={`vl-cmd-mode shape-pill${useRegex ? ' active' : ''}`}
              title={messages.commandPalette.toggleRegexTitle}
              onClick={() => setUseRegex((v) => !v)}
            >
              .*
            </button>
          )}
          {query && (
            <button
              type="button"
              className="vl-cmd-clear shape-circle"
              aria-label={messages.common.clear}
              onClick={() => setQuery('')}
            >
              <VlIcon name="close" size={10} />
            </button>
          )}
        </div>

        {regexCompile.error && (
          <div className="vl-cmd-error">
            {messages.commandPalette.regexErrorPrefix}
            {regexCompile.error}
          </div>
        )}

        <VlScrollArea maxHeight="340px" className="vl-cmd-results">
          {filteredItems.length === 0 ? (
            <div className="vl-cmd-empty">{emptyText ?? messages.commandPalette.emptyText}</div>
          ) : (
            filteredItems.map((item, idx) => {
              const groupName = item.group ?? item.category
              const secondaryText = item.excerpt || item.subtitle
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`vl-cmd-row shape-rect${idx === activeIndex ? ' active' : ''}`}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => choose(item)}
                >
                  <span className="vl-cmd-bar shape-rect" />
                  {item.icon && <VlIcon name={item.icon} size={15} className="vl-cmd-icon" />}
                  <div className="vl-cmd-body">
                    <div className="vl-cmd-top">
                      <strong className="vl-cmd-label">
                        {splitMatch(item.label, trimmed, regexCompile.regex).map((seg, sIdx) =>
                          seg.hit ? (
                            <mark key={sIdx} className="vl-cmd-mark shape-rect">
                              {seg.text}
                            </mark>
                          ) : (
                            <span key={sIdx}>{seg.text}</span>
                          ),
                        )}
                      </strong>
                      {groupName && <span className="vl-cmd-group">{groupName}</span>}
                    </div>
                    {secondaryText && (
                      <p className="vl-cmd-excerpt">
                        {splitMatch(secondaryText, trimmed, regexCompile.regex).map((seg, sIdx) =>
                          seg.hit ? (
                            <mark key={sIdx} className="vl-cmd-mark shape-rect">
                              {seg.text}
                            </mark>
                          ) : (
                            <span key={sIdx}>{seg.text}</span>
                          ),
                        )}
                      </p>
                    )}
                  </div>
                  {item.badge && <span className="vl-cmd-badge shape-pill">{item.badge}</span>}
                  {item.shortcut && (
                    <span className="vl-cmd-shortcut shape-rect">{item.shortcut}</span>
                  )}
                </button>
              )
            })
          )}
        </VlScrollArea>

        <div className="vl-cmd-foot">
          <span>{messages.commandPalette.navHint}</span>
          <span>{messages.commandPalette.selectHint}</span>
          <span>{messages.commandPalette.closeHint}</span>
        </div>
      </div>
    </div>
  )

  if (teleport && !contained && isClient && typeof document !== 'undefined') {
    return createPortal(content, document.body)
  }
  return content
}
