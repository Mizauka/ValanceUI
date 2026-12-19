import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { useNavScrubGesture } from '../../hooks/useNavScrubGesture'
import { useLocale } from '../../hooks/useLocale'
import { useDockStyle, type VlDockStyle } from '../overlays/vlDockSheetMetrics'

export interface BottomDockItem {
  id: string
  label: string
  icon: IconName
  badge?: string | number
}

export interface VlBottomDockProps {
  /** Active tab ID (aliases `value` for Vue/React ergonomics) */
  activeId?: string
  value?: string
  items: BottomDockItem[]
  onChange?: (id: string) => void
  onPressChange?: (pressed: boolean) => void
  onDragFollow?: (offset: { x: number; y: number; dragging: boolean }) => void
  variant?: 'capsule' | 'bar'
  dockStyle?: VlDockStyle
  contained?: boolean
  embedded?: boolean
  width?: string
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function VlBottomDock({
  activeId,
  value,
  items,
  onChange,
  onPressChange,
  onDragFollow,
  variant,
  dockStyle,
  contained = false,
  embedded = false,
  width = '',
  ariaLabel,
  className = '',
  style,
}: VlBottomDockProps) {
  const { messages } = useLocale()
  const scopedDockStyle = useDockStyle('floating')
  const currentId = activeId ?? value ?? items[0]?.id ?? ''
  const effectiveVariant: 'capsule' | 'bar' =
    variant ?? ((dockStyle ?? scopedDockStyle) === 'flush' ? 'bar' : 'capsule')

  const trackRef = useRef<HTMLDivElement | null>(null)
  const barRef = useRef<HTMLElement | null>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const barItemRefs = useRef<(HTMLButtonElement | null)[]>([])

  const [indX, setIndX] = useState(0)
  const [indW, setIndW] = useState(0)
  const [ready, setReady] = useState(false)
  const [animated, setAnimated] = useState(false)
  const readyRef = useRef(false)
  const latestRef = useRef({ items, currentId, effectiveVariant })
  latestRef.current = { items, currentId, effectiveVariant }

  const measure = useCallback((enableAnim: boolean) => {
    const { items: curItems, currentId: curId, effectiveVariant: curVar } = latestRef.current
    const idx = curItems.findIndex((i) => i.id === curId)
    const list = curVar === 'capsule' ? itemRefs.current : barItemRefs.current
    const btn = list[idx] ?? null
    if (!btn || btn.offsetWidth <= 0) return
    if (enableAnim && readyRef.current) setAnimated(true)
    else if (!enableAnim) setAnimated(false)
    setIndX(btn.offsetLeft)
    setIndW(btn.offsetWidth)
    if (!readyRef.current) {
      readyRef.current = true
      setReady(true)
    }
  }, [])

  const scrub = useNavScrubGesture({
    axis: 'x',
    getContainer: () => (effectiveVariant === 'capsule' ? trackRef.current : barRef.current),
    getItems: () => (effectiveVariant === 'capsule' ? itemRefs.current : barItemRefs.current),
    getActiveIndex: () => items.findIndex((i) => i.id === currentId),
    maxOvershoot: () => (effectiveVariant === 'bar' ? 0 : 12),
    containerFollow: () =>
      effectiveVariant === 'bar' ? false : { maxPrimary: 10, maxCross: 5 },
    onCommit: (idx) => {
      const item = items[idx]
      if (!item || item.id === currentId) return
      const list = effectiveVariant === 'capsule' ? itemRefs.current : barItemRefs.current
      const btn = list[idx] ?? null
      if (btn) {
        setIndX(btn.offsetLeft)
        setIndW(btn.offsetWidth)
      }
      setAnimated(true)
      onChange?.(item.id)
    },
  })

  useEffect(() => {
    onPressChange?.(scrub.pressed)
  }, [scrub.pressed, onPressChange])

  useEffect(() => {
    onDragFollow?.({ x: scrub.followX, y: scrub.followY, dragging: scrub.dragging })
  }, [scrub.followX, scrub.followY, scrub.dragging, onDragFollow])

  useLayoutEffect(() => {
    measure(true)
  }, [currentId, measure])

  useEffect(() => {
    let raf = 0
    measure(false)
    if (typeof requestAnimationFrame !== 'undefined') {
      raf = requestAnimationFrame(() => {
        measure(false)
        if (readyRef.current) setAnimated(true)
      })
    } else if (readyRef.current) {
      setAnimated(true)
    }

    const el = effectiveVariant === 'capsule' ? trackRef.current : barRef.current
    const onResize = () => measure(false)
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined' && el) {
      ro = new ResizeObserver(onResize)
      ro.observe(el)
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', onResize, { passive: true })
    }
    return () => {
      if (raf) cancelAnimationFrame(raf)
      ro?.disconnect()
      if (typeof window !== 'undefined') {
        window.removeEventListener('resize', onResize)
      }
    }
  }, [items.length, effectiveVariant, embedded, width, measure])

  const displayActiveId: string | null =
    scrub.dragging || (scrub.pressed && scrub.pressTargetPos !== null)
      ? scrub.coveredIndex !== null
        ? (items[scrub.coveredIndex]?.id ?? null)
        : null
      : currentId

  const resolvedX =
    scrub.dragging && scrub.dragStartPos !== null
      ? scrub.dragStartPos
      : scrub.pressed && scrub.pressTargetPos !== null
        ? scrub.pressTargetPos
        : indX

  const resolvedW =
    scrub.dragging && scrub.dragSize !== null
      ? scrub.dragSize
      : scrub.pressed && scrub.pressTargetSize !== null
        ? scrub.pressTargetSize
        : indW

  const indicatorStyle: CSSProperties = {
    width: `${resolvedW}px`,
    transform: `translate3d(${resolvedX}px, 0, 0)`,
    display: ready && indW > 0 ? undefined : 'none',
  }

  const selectTab = (id: string) => {
    if (scrub.consumeSuppressedClick()) return
    if (id === currentId) return
    setAnimated(true)
    onChange?.(id)
  }

  if (effectiveVariant === 'capsule') {
    const hostStyle: CSSProperties = { ...style }
    if (embedded) {
      hostStyle.width = '100%'
    } else {
      if (width) hostStyle.width = width
      if (scrub.followX !== 0 || scrub.followY !== 0) {
        hostStyle.transform = `translate3d(calc(-50% + ${scrub.followX}px), ${scrub.followY}px, 0)`
      }
    }

    const indAnimated = (animated || (scrub.pressed && scrub.pressTargetPos !== null)) && !scrub.dragging

    return (
      <nav
        className={`vl-bottom-dock vl-dock-capsule-host${contained ? ' contained' : ''}${embedded ? ' embedded' : ''}${scrub.pressed ? ' pressed' : ''}${scrub.dragging ? ' dragging' : ''} ${className}`.trim()}
        style={hostStyle}
        aria-label={ariaLabel ?? messages.nav.bottomDockAria}
      >
        <div
          ref={trackRef}
          className={`vl-dock-capsule${scrub.pressed ? ' pressed' : ''}${scrub.dragging ? ' dragging' : ''}`}
          style={{ gridTemplateColumns: `repeat(${Math.max(1, items.length)}, 1fr)` }}
        >
          <span
            className={`vl-dock-indicator${indAnimated ? ' animated' : ''}${scrub.pressed ? ' pressed' : ''}${scrub.dragging ? ' dragging' : ''}`}
            style={indicatorStyle}
            aria-hidden="true"
          />

          {items.map((item, idx) => (
            <button
              key={item.id}
              ref={(el) => {
                itemRefs.current[idx] = el
              }}
              type="button"
              className={`vl-dock-tab${displayActiveId === item.id ? ' active' : ''}`}
              aria-current={currentId === item.id ? 'page' : undefined}
              onPointerDown={(e) => scrub.onPointerDown(e, idx)}
              onClick={() => selectTab(item.id)}
            >
              <span className="vl-dock-icon-wrap">
                <VlIcon name={item.icon} size={18} />
                {item.badge !== undefined && <span className="vl-dock-badge">{item.badge}</span>}
              </span>
              <span className="vl-dock-label">{item.label}</span>
            </button>
          ))}
        </div>
      </nav>
    )
  }

  return (
    <nav
      ref={barRef}
      className={`vl-bottom-dock vl-dock-bar shape-rect${contained ? ' contained' : ''}${embedded ? ' embedded' : ''}${scrub.pressed ? ' pressed' : ''}${scrub.dragging ? ' dragging' : ''} ${className}`.trim()}
      style={{ gridTemplateColumns: `repeat(${Math.max(1, items.length)}, 1fr)`, ...style }}
      aria-label={ariaLabel ?? messages.nav.bottomDockAria}
    >
      <span
        className={`vl-bar-glide-block shape-rect${animated && !scrub.dragging ? ' animated' : ''}${scrub.pressed ? ' pressed' : ''}${scrub.dragging ? ' dragging' : ''}`}
        style={indicatorStyle}
        aria-hidden="true"
      />
      <span
        className={`vl-bar-glide-line shape-rect${animated && !scrub.dragging ? ' animated' : ''}${scrub.pressed ? ' pressed' : ''}${scrub.dragging ? ' dragging' : ''}`}
        style={indicatorStyle}
        aria-hidden="true"
      />

      {items.map((item, idx) => (
        <button
          key={item.id}
          ref={(el) => {
            barItemRefs.current[idx] = el
          }}
          type="button"
          className={`vl-bar-item shape-rect${displayActiveId === item.id ? ' active' : ''}${!ready || indW <= 0 ? ' no-glide-fallback' : ''}`}
          aria-current={currentId === item.id ? 'page' : undefined}
          onPointerDown={(e) => scrub.onPointerDown(e, idx)}
          onClick={() => selectTab(item.id)}
        >
          <span className="vl-bar-icon">
            <VlIcon name={item.icon} size={18} />
            {item.badge !== undefined && <span className="vl-dock-badge">{item.badge}</span>}
          </span>
          <span className="vl-bar-label">{item.label}</span>
        </button>
      ))}
    </nav>
  )
}
