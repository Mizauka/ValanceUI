import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { useNavScrubGesture } from '../../hooks/useNavScrubGesture'
import { useLocale } from '../../hooks/useLocale'

export interface NavRailItem {
  id: string
  label: string
  icon: IconName
  badge?: string | number
}

export interface VlNavRailProps {
  activeId?: string
  value?: string
  items: NavRailItem[]
  onChange?: (id: string) => void
  onPressChange?: (pressed: boolean) => void
  onDragFollow?: (offset: { x: number; y: number; dragging: boolean }) => void
  variant?: 'capsule' | 'bar'
  side?: 'left' | 'right'
  contained?: boolean
  showLabels?: boolean
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function VlNavRail({
  activeId,
  value,
  items,
  onChange,
  onPressChange,
  onDragFollow,
  variant = 'capsule',
  side = 'left',
  contained = false,
  showLabels = true,
  ariaLabel,
  className = '',
  style,
}: VlNavRailProps) {
  const { messages } = useLocale()
  const currentId = activeId ?? value ?? items[0]?.id ?? ''

  const capsuleRef = useRef<HTMLElement | null>(null)
  const barRef = useRef<HTMLElement | null>(null)
  const capsuleItemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const barItemRefs = useRef<(HTMLButtonElement | null)[]>([])

  const [indY, setIndY] = useState(0)
  const [indH, setIndH] = useState(0)
  const [ready, setReady] = useState(false)
  const [animated, setAnimated] = useState(false)
  const readyRef = useRef(false)
  const latestRef = useRef({ items, currentId, variant })
  latestRef.current = { items, currentId, variant }

  const measure = useCallback((enableAnim: boolean) => {
    const { items: curItems, currentId: curId, variant: curVar } = latestRef.current
    const idx = curItems.findIndex((i) => i.id === curId)
    const list = curVar === 'capsule' ? capsuleItemRefs.current : barItemRefs.current
    const btn = list[idx] ?? null
    if (!btn || btn.offsetHeight <= 0) return
    if (enableAnim && readyRef.current) setAnimated(true)
    else if (!enableAnim) setAnimated(false)
    setIndY(btn.offsetTop)
    setIndH(btn.offsetHeight)
    if (!readyRef.current) {
      readyRef.current = true
      setReady(true)
    }
  }, [])

  const scrub = useNavScrubGesture({
    axis: 'y',
    getContainer: () => (variant === 'capsule' ? capsuleRef.current : barRef.current),
    getItems: () => (variant === 'capsule' ? capsuleItemRefs.current : barItemRefs.current),
    getActiveIndex: () => items.findIndex((i) => i.id === currentId),
    maxOvershoot: 12,
    containerFollow: () => (variant === 'capsule' ? { maxPrimary: 10, maxCross: 5 } : false),
    onCommit: (idx) => {
      const item = items[idx]
      if (!item || item.id === currentId) return
      const list = variant === 'capsule' ? capsuleItemRefs.current : barItemRefs.current
      const btn = list[idx] ?? null
      if (btn) {
        setIndY(btn.offsetTop)
        setIndH(btn.offsetHeight)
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

    const host = variant === 'capsule' ? capsuleRef.current : barRef.current
    const onResize = () => measure(false)
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined' && host) {
      ro = new ResizeObserver(onResize)
      ro.observe(host)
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
  }, [items.length, variant, measure])

  const displayActiveId: string | null =
    scrub.dragging || (scrub.pressed && scrub.pressTargetPos !== null)
      ? scrub.coveredIndex !== null
        ? (items[scrub.coveredIndex]?.id ?? null)
        : null
      : currentId

  const resolvedY =
    scrub.dragging && scrub.dragStartPos !== null
      ? scrub.dragStartPos
      : scrub.pressed && scrub.pressTargetPos !== null
        ? scrub.pressTargetPos
        : indY

  const resolvedH =
    scrub.dragging && scrub.dragSize !== null
      ? scrub.dragSize
      : scrub.pressed && scrub.pressTargetSize !== null
        ? scrub.pressTargetSize
        : indH

  const indicatorStyle: CSSProperties = {
    height: `${resolvedH}px`,
    transform: `translate3d(0, ${resolvedY}px, 0)`,
    display: ready && indH > 0 ? undefined : 'none',
  }

  const select = (id: string) => {
    if (scrub.consumeSuppressedClick()) return
    if (id === currentId) return
    setAnimated(true)
    onChange?.(id)
  }

  if (variant === 'capsule') {
    const hostFollowStyle: CSSProperties = { ...style }
    if (scrub.followX !== 0 || scrub.followY !== 0) {
      hostFollowStyle.transform = `translate3d(${scrub.followX}px, ${scrub.followY}px, 0)`
    }

    return (
      <div
        className={`vl-nav-rail-host side-${side}${contained ? ' contained' : ''}${scrub.dragging ? ' dragging' : ''} ${className}`.trim()}
        style={hostFollowStyle}
      >
        <nav
          ref={capsuleRef}
          className={`vl-nav-rail-capsule${scrub.pressed ? ' pressed' : ''}${scrub.dragging ? ' dragging' : ''}`}
          style={{ gridTemplateRows: `repeat(${Math.max(1, items.length)}, 1fr)` }}
          aria-label={ariaLabel ?? messages.nav.navRailAria}
          onPointerDown={(e) => scrub.onPointerDown(e)}
        >
          <span
            className={`vl-rail-indicator${animated && !scrub.dragging ? ' animated' : ''}${scrub.pressed ? ' pressed' : ''}${scrub.dragging ? ' dragging' : ''}`}
            style={indicatorStyle}
            aria-hidden="true"
          />
          {items.map((item, idx) => (
            <button
              key={item.id}
              ref={(el) => {
                capsuleItemRefs.current[idx] = el
              }}
              type="button"
              className={`vl-rail-tab${displayActiveId === item.id ? ' active' : ''}`}
              aria-current={currentId === item.id ? 'page' : undefined}
              onPointerDown={(e) => {
                e.stopPropagation()
                scrub.onPointerDown(e, idx)
              }}
              onClick={() => select(item.id)}
            >
              <span className="vl-rail-icon-wrap">
                <VlIcon name={item.icon} size={18} />
                {item.badge !== undefined && <span className="vl-rail-badge">{item.badge}</span>}
              </span>
              {showLabels && <span className="vl-rail-label">{item.label}</span>}
            </button>
          ))}
        </nav>
      </div>
    )
  }

  return (
    <nav
      ref={barRef}
      className={`vl-nav-rail-bar shape-rect side-${side}${contained ? ' contained' : ''}${scrub.pressed ? ' pressed' : ''}${scrub.dragging ? ' dragging' : ''} ${className}`.trim()}
      style={{ gridTemplateRows: `repeat(${Math.max(1, items.length)}, 1fr)`, ...style }}
      aria-label={ariaLabel ?? messages.nav.navRailAria}
      onPointerDown={(e) => scrub.onPointerDown(e)}
    >
      <span
        className={`vl-rail-bar-block shape-rect${animated && !scrub.dragging ? ' animated' : ''}${scrub.pressed ? ' pressed' : ''}${scrub.dragging ? ' dragging' : ''}`}
        style={indicatorStyle}
        aria-hidden="true"
      />
      <span
        className={`vl-rail-bar-line shape-rect side-${side}${animated && !scrub.dragging ? ' animated' : ''}${scrub.pressed ? ' pressed' : ''}${scrub.dragging ? ' dragging' : ''}`}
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
          className={`vl-rail-bar-item shape-rect${displayActiveId === item.id ? ' active' : ''}${!ready ? ' no-glide-fallback' : ''}`}
          aria-current={currentId === item.id ? 'page' : undefined}
          onPointerDown={(e) => {
            e.stopPropagation()
            scrub.onPointerDown(e, idx)
          }}
          onClick={() => select(item.id)}
        >
          <span className="vl-rail-bar-icon">
            <VlIcon name={item.icon} size={18} />
            {item.badge !== undefined && <span className="vl-rail-badge">{item.badge}</span>}
          </span>
          {showLabels && <span className="vl-rail-bar-label">{item.label}</span>}
        </button>
      ))}
    </nav>
  )
}
