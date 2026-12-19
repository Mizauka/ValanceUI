import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type AnimationEvent as ReactAnimationEvent,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { useLocale } from '../../hooks/useLocale'

type SlideDirection = 'next' | 'prev'
type AnimParity = 'a' | 'b'
type PagerTransition = 'slide' | 'fade'

export interface VlSnapPagerProps {
  /** Page-ID mode (1:1 Vue parity) */
  value?: string
  pages?: string[]
  direction?: SlideDirection
  transition?: PagerTransition
  preload?: boolean
  ariaLabel?: string
  renderPage?: (pageId: string, active: boolean) => ReactNode
  /** Legacy numeric index scroll-snap mode */
  activeIndex?: number
  onIndexChange?: (index: number) => void
  children?: ReactNode | ((ctx: { pageId: string; active: boolean }) => ReactNode)
  className?: string
}

export function VlSnapPager({
  value,
  pages = [],
  direction,
  transition = 'slide',
  preload = true,
  ariaLabel,
  renderPage,
  activeIndex,
  onIndexChange,
  children,
  className = '',
}: VlSnapPagerProps) {
  const { messages } = useLocale()

  // Legacy horizontal scroll-snap children mode when `value` is not supplied
  const legacyRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    if (value !== undefined || activeIndex === undefined || !legacyRef.current) return
    const el = legacyRef.current
    const targetLeft = activeIndex * el.clientWidth
    if (Math.abs(el.scrollLeft - targetLeft) > 4 && typeof el.scrollTo === 'function') {
      el.scrollTo({ left: targetLeft, behavior: 'smooth' })
    }
  }, [value, activeIndex])

  // Vue-parity persistent mounted page-ID GPU pager
  const trackRef = useRef<HTMLDivElement | null>(null)
  const [mountedIds, setMountedIds] = useState<string[]>(() => (value ? [value] : []))
  const [pageSlots, setPageSlots] = useState<Record<string, number>>(() =>
    value ? { [value]: 0 } : {},
  )
  const [fadeLeavingId, setFadeLeavingId] = useState<string | null>(null)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [animParity, setAnimParity] = useState<AnimParity>('a')
  const [fromPercent, setFromPercent] = useState(0)
  const [toPercent, setToPercent] = useState(0)
  const [kfDurationMs, setKfDurationMs] = useState(420)

  const prevValueRef = useRef<string | undefined>(value)
  const isTransitioningRef = useRef(false)
  const pageSlotsRef = useRef<Record<string, number>>(value ? { [value]: 0 } : {})
  const animParityRef = useRef<AnimParity>('a')
  const tokenRef = useRef(0)
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const ensureMounted = useCallback((id: string | undefined) => {
    if (!id) return
    setMountedIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }, [])

  const clearSettle = useCallback(() => {
    if (settleTimerRef.current) {
      clearTimeout(settleTimerRef.current)
      settleTimerRef.current = null
    }
  }, [])

  const finishTransition = useCallback(
    (token: number, activeId: string | undefined) => {
      if (token !== tokenRef.current) return
      clearSettle()
      isTransitioningRef.current = false
      setIsTransitioning(false)
      setFadeLeavingId(null)
      setFromPercent(0)
      setToPercent(0)
      const nextSlots = activeId ? { [activeId]: 0 } : {}
      pageSlotsRef.current = nextSlots
      setPageSlots(nextSlots)
    },
    [clearSettle],
  )

  useEffect(() => {
    if (value === undefined || !preload || pages.length === 0) return
    const timer = setTimeout(() => {
      setMountedIds((prev) => {
        const set = new Set(prev)
        let changed = false
        for (const id of pages) {
          if (!set.has(id)) {
            set.add(id)
            changed = true
          }
        }
        return changed ? Array.from(set) : prev
      })
    }, 150)
    return () => clearTimeout(timer)
  }, [value, preload, pages])

  useEffect(() => {
    if (value === undefined) return
    ensureMounted(value)
    const prev = prevValueRef.current
    prevValueRef.current = value
    if (!prev || value === prev) return
    ensureMounted(prev)

    const token = ++tokenRef.current
    clearSettle()

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reducedMotion) {
      finishTransition(token, value)
      return
    }

    if (transition === 'fade') {
      setFadeLeavingId(prev)
      const slots = { [prev]: 0, [value]: 0 }
      pageSlotsRef.current = slots
      setPageSlots(slots)
      const nextParity: AnimParity = animParityRef.current === 'a' ? 'b' : 'a'
      animParityRef.current = nextParity
      setAnimParity(nextParity)
      isTransitioningRef.current = true
      setIsTransitioning(true)
      settleTimerRef.current = setTimeout(() => finishTransition(token, value), 440)
      return
    }

    setFadeLeavingId(null)
    const dir: SlideDirection =
      direction ??
      (() => {
        const ni = pages.indexOf(value)
        const pi = pages.indexOf(prev)
        if (ni !== -1 && pi !== -1 && ni !== pi) return ni < pi ? 'prev' : 'next'
        return 'next'
      })()

    let curPct = 0
    if (isTransitioningRef.current && trackRef.current && typeof getComputedStyle === 'function') {
      const w = trackRef.current.clientWidth
      const tf = getComputedStyle(trackRef.current).transform
      if (w > 0 && tf && tf !== 'none') {
        if (typeof DOMMatrixReadOnly === 'function') {
          const tx = new DOMMatrixReadOnly(tf).m41
          if (Number.isFinite(tx)) curPct = (tx / w) * 100
        }
      }
    }

    const nextSlots: Record<string, number> = {}
    if (isTransitioningRef.current) {
      for (const [id, slot] of Object.entries(pageSlotsRef.current)) {
        const leftEdge = curPct + slot * 100
        if (leftEdge + 100 > 0.5 && leftEdge < 99.5) nextSlots[id] = slot
      }
    }
    if (Object.keys(nextSlots).length === 0) nextSlots[prev] = 0

    let targetSlot = nextSlots[value]
    if (targetSlot === undefined) {
      const vals = Object.values(nextSlots)
      targetSlot = dir === 'next' ? Math.max(...vals) + 1 : Math.min(...vals) - 1
      nextSlots[value] = targetSlot
    }

    const nextToPct = -targetSlot * 100
    pageSlotsRef.current = nextSlots
    setPageSlots(nextSlots)

    if (Math.abs(nextToPct - curPct) < 0.05) {
      finishTransition(token, value)
      return
    }

    setFromPercent(curPct)
    setToPercent(nextToPct)
    const nextParity: AnimParity = animParityRef.current === 'a' ? 'b' : 'a'
    animParityRef.current = nextParity
    setAnimParity(nextParity)
    isTransitioningRef.current = true
    setIsTransitioning(true)

    const travelScreens = Math.abs(nextToPct - curPct) / 100
    const duration = Math.round(Math.min(500, Math.max(240, 420 * Math.pow(travelScreens, 0.45))))
    setKfDurationMs(duration)
    settleTimerRef.current = setTimeout(() => finishTransition(token, value), duration + 80)
  }, [value, transition, direction, pages, ensureMounted, clearSettle, finishTransition])

  useEffect(
    () => () => {
      tokenRef.current++
      clearSettle()
    },
    [clearSettle],
  )

  if (value === undefined) {
    return (
      <div
        ref={legacyRef}
        className={`vl-snap-pager ${className}`.trim()}
        onScroll={(e) => {
          if (!onIndexChange) return
          const el = e.currentTarget
          if (el.clientWidth <= 0) return
          const idx = Math.round(el.scrollLeft / el.clientWidth)
          if (idx !== activeIndex) onIndexChange(idx)
        }}
      >
        {typeof children === 'function' ? null : children}
      </div>
    )
  }

  const onTrackAnimationEnd = (event: ReactAnimationEvent<HTMLDivElement>) => {
    if (!isTransitioning) return
    if (transition === 'fade') {
      if (event.animationName.includes(`fade-in-${animParity}`)) {
        finishTransition(tokenRef.current, value)
      }
      return
    }
    if (event.target !== trackRef.current) return
    if (
      !event.animationName.includes(`kf-${animParity}`) &&
      !event.animationName.includes(`track-${animParity}`)
    ) {
      return
    }
    finishTransition(tokenRef.current, value)
  }

  const trackStyle: CSSProperties =
    isTransitioning && transition !== 'fade'
      ? ({
          ['--vl-pager-from' as string]: `${fromPercent.toFixed(3)}%`,
          ['--vl-pager-to' as string]: `${toPercent.toFixed(3)}%`,
          ['--vl-pager-kf-ms' as string]: `${kfDurationMs}ms`,
        } as CSSProperties)
      : {}

  const trackClass =
    isTransitioning && transition !== 'fade' ? `is-driving-kf-${animParity}` : ''

  return (
    <div
      className={`vl-snap-pager${isTransitioning ? ' is-animating' : ''} ${className}`.trim()}
      role="region"
      aria-label={ariaLabel ?? messages.snapPager.ariaLabel}
    >
      <div
        ref={trackRef}
        className={`vl-pager-track ${trackClass}`.trim()}
        style={trackStyle}
        onAnimationEnd={onTrackAnimationEnd}
      >
        {mountedIds.map((id) => {
          const active = id === value
          let pageClass = 'is-parked'
          if (transition === 'fade') {
            if (!isTransitioning) pageClass = active ? 'is-slot-anchor' : 'is-parked'
            else if (active) pageClass = `is-slot-anchor is-fade-kf-enter-${animParity}`
            else if (id === fadeLeavingId) {
              pageClass = `is-slot-overlay is-leaving is-fade-kf-leave-${animParity}`
            }
          } else {
            const slot = pageSlots[id]
            if (slot !== undefined) {
              pageClass = active ? 'is-slot-anchor' : 'is-slot-overlay is-leaving'
            }
          }

          const slot = pageSlots[id]
          const pageStyle: CSSProperties | undefined =
            transition !== 'fade' && slot !== undefined && slot !== 0
              ? { transform: `translate3d(${slot * 100}%, 0, 0)` }
              : undefined

          const hidden = active
            ? false
            : transition === 'fade'
              ? !(isTransitioning && id === fadeLeavingId)
              : slot === undefined

          return (
            <div
              key={id}
              className={`vl-snap-page ${pageClass}`}
              style={pageStyle}
              aria-hidden={hidden ? 'true' : undefined}
            >
              {renderPage
                ? renderPage(id, active)
                : typeof children === 'function'
                  ? children({ pageId: id, active })
                  : children}
            </div>
          )
        })}
      </div>
    </div>
  )
}
