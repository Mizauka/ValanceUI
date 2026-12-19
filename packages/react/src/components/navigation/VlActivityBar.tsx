import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { useLocale } from '../../hooks/useLocale'

export interface ActivityBarItem {
  id: string
  icon: IconName
  label: string
  title?: string
  tone?: 'primary' | 'secondary'
  active?: boolean
  badge?: string | number
}

export type ActivityBarGroupAlign = 'start' | 'center' | 'end' | 'custom' | 'top' | 'bottom'

export interface ActivityBarGroup {
  id: string
  align?: ActivityBarGroupAlign
  offset?: string
  items: ActivityBarItem[]
}

export interface VlActivityBarProps {
  items?: ActivityBarItem[]
  centerItems?: ActivityBarItem[]
  bottomItems?: ActivityBarItem[]
  groups?: ActivityBarGroup[]
  activeId?: string
  value?: string
  activeVisible?: boolean
  mobile?: boolean
  expanded?: boolean
  ariaLabel?: string
  bottom?: ReactNode
  onChange?: (id: string) => void
  onSelect?: (item: ActivityBarItem) => void
  className?: string
  style?: CSSProperties
}

function normalizeAlign(align?: ActivityBarGroupAlign): 'start' | 'center' | 'end' | 'custom' {
  if (align === 'top' || align === 'start' || !align) return 'start'
  if (align === 'bottom' || align === 'end') return 'end'
  return align
}

export function VlActivityBar({
  items = [],
  centerItems = [],
  bottomItems = [],
  groups,
  activeId,
  value,
  activeVisible = true,
  mobile = false,
  expanded = false,
  ariaLabel,
  bottom,
  onChange,
  onSelect,
  className = '',
  style,
}: VlActivityBarProps) {
  const { messages } = useLocale()
  const currentId = activeId ?? value

  const normalizedGroups = useMemo(() => {
    if (groups && groups.length > 0) {
      return groups.map((g) => ({
        ...g,
        align: normalizeAlign(g.align),
      }))
    }
    const list: Array<Omit<ActivityBarGroup, 'align'> & { align: 'start' | 'center' | 'end' | 'custom' }> = []
    if (items.length > 0) list.push({ id: '__start', align: 'start', items })
    if (centerItems.length > 0) list.push({ id: '__center', align: 'center', items: centerItems })
    if (bottomItems.length > 0) list.push({ id: '__end', align: 'end', items: bottomItems })
    return list
  }, [groups, items, centerItems, bottomItems])

  const hasCenterGroup = useMemo(
    () => normalizedGroups.some((g) => g.align === 'center'),
    [normalizedGroups],
  )

  const firstEndIdx = useMemo(
    () => normalizedGroups.findIndex((g) => g.align === 'end'),
    [normalizedGroups],
  )

  const isItemActive = useCallback(
    (item: ActivityBarItem): boolean => {
      if (typeof item.active === 'boolean') return item.active
      if (!activeVisible) return false
      return currentId === item.id
    },
    [activeVisible, currentId],
  )

  const navRef = useRef<HTMLElement | null>(null)
  const btnMapRef = useRef(new Map<string, HTMLButtonElement>())
  const [stripTop, setStripTop] = useState<number | null>(null)
  const [stripSecondary, setStripSecondary] = useState(false)
  const [stripReady, setStripReady] = useState(false)

  const measureActiveStrip = useCallback(() => {
    const nav = navRef.current
    if (!nav) return
    let activeItem: ActivityBarItem | null = null
    for (const g of normalizedGroups) {
      for (const item of g.items) {
        if (isItemActive(item)) {
          activeItem = item
          break
        }
      }
      if (activeItem) break
    }
    if (!activeItem) {
      setStripTop(null)
      return
    }
    const el = btnMapRef.current.get(activeItem.id)
    if (!el) return
    const navRect = nav.getBoundingClientRect()
    const btnRect = el.getBoundingClientRect()
    if (btnRect.height <= 0) return
    setStripTop(btnRect.top - navRect.top + btnRect.height / 2 - 11)
    setStripSecondary(activeItem.tone === 'secondary')
    setStripReady(true)
  }, [isItemActive, normalizedGroups])

  useLayoutEffect(() => {
    measureActiveStrip()
  }, [measureActiveStrip, expanded, mobile])

  useEffect(() => {
    const nav = navRef.current
    if (!nav || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measureActiveStrip)
    ro.observe(nav)
    return () => ro.disconnect()
  }, [measureActiveStrip])

  const handleClick = (item: ActivityBarItem) => {
    onSelect?.(item)
    if (typeof item.active !== 'boolean') {
      onChange?.(item.id)
    }
  }

  return (
    <nav
      ref={navRef}
      className={`vl-activity-bar shape-rect${mobile ? ' mobile' : ''}${expanded ? ' expanded' : ''}${hasCenterGroup ? ' has-center' : ''} ${className}`.trim()}
      style={style}
      aria-label={ariaLabel ?? messages.nav.activityBarAria}
    >
      {stripTop !== null && stripReady && (
        <span
          className={`vl-act-shared-strip shape-rect${stripSecondary ? ' secondary' : ''}`}
          style={{ transform: `translate3d(0, ${stripTop.toFixed(1)}px, 0)` }}
          aria-hidden="true"
        />
      )}

      {normalizedGroups.map((group, gIdx) => {
        const isFirstEnd = group.align === 'end' && gIdx === firstEndIdx
        return (
          <div
            key={group.id}
            className={`vl-activity-group align-${group.align}${isFirstEnd && !hasCenterGroup ? ' push-bottom' : ''}`}
            style={group.align === 'custom' && group.offset ? { marginTop: group.offset } : undefined}
          >
            {isFirstEnd && bottom}
            {group.items.map((item) => {
              const active = isItemActive(item)
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    if (el) btnMapRef.current.set(item.id, el)
                    else btnMapRef.current.delete(item.id)
                  }}
                  type="button"
                  className={`vl-activity-btn ${item.tone === 'secondary' ? 'secondary-mode' : 'primary-mode'}${active ? ' active' : ''}${expanded ? ' expanded' : ''}`}
                  title={item.title ?? item.label}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleClick(item)}
                >
                  <span className="vl-act-strip shape-rect" aria-hidden="true" />
                  <span className="vl-act-icon">
                    <VlIcon name={item.icon} size={18} />
                    {item.badge !== undefined && (
                      <span className="vl-act-badge shape-pill">{item.badge}</span>
                    )}
                  </span>
                  {expanded && <span className="vl-act-label">{item.label}</span>}
                </button>
              )
            })}
          </div>
        )
      })}

      {firstEndIdx === -1 && bottom && (
        <div className="vl-activity-group align-end push-bottom">{bottom}</div>
      )}
    </nav>
  )
}
