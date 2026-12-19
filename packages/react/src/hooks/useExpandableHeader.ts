import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent, type UIEvent as ReactUIEvent } from 'react'

export interface ExpandableHeaderController {
  expanded: boolean
  progress: number
  collapsed: boolean
  scrolled: boolean
  locked: boolean
  setLocked: (locked: boolean) => void
  setExpanded: (next: boolean) => void
  toggle: () => void
  onScroll: (source: number | HTMLElement | Event | ReactUIEvent<HTMLElement>) => void
  onPointerDown: (e: PointerEvent | ReactPointerEvent<HTMLElement>) => void
  onPointerMove: (e: PointerEvent | ReactPointerEvent<HTMLElement>) => void
  onPointerUp: () => void
  expand: () => void
  collapse: () => void
}

export function useExpandableHeader(
  options?: number | { initialExpanded?: boolean; pullDistancePx?: number },
): ExpandableHeaderController {
  const initialExpanded = typeof options === 'object' ? (options.initialExpanded ?? false) : false
  const pullDist = Math.max(
    24,
    typeof options === 'number' ? options : (options?.pullDistancePx ?? 56),
  )

  const [expanded, setExpandedState] = useState(initialExpanded)
  const [progress, setProgress] = useState(initialExpanded ? 1 : 0)
  const [scrolled, setScrolled] = useState(false)
  const [locked, setLockedState] = useState(false)

  const expandedRef = useRef(initialExpanded)
  const progressRef = useRef(initialExpanded ? 1 : 0)
  const scrolledRef = useRef(false)
  const lockedRef = useRef(false)
  const trackingRef = useRef(false)
  const startYRef = useRef(0)
  const startExpandedRef = useRef(false)

  const setLocked = useCallback((next: boolean) => {
    lockedRef.current = next
    setLockedState(next)
  }, [])

  const setExpanded = useCallback((next: boolean) => {
    expandedRef.current = next
    progressRef.current = next ? 1 : 0
    setExpandedState(next)
    setProgress(next ? 1 : 0)
  }, [])

  const toggle = useCallback(() => {
    setExpanded(!expandedRef.current)
  }, [setExpanded])

  const onScroll = useCallback(
    (source: number | HTMLElement | Event | ReactUIEvent<HTMLElement>) => {
      if (lockedRef.current) return
      let top = 0
      if (typeof source === 'number') {
        top = source
      } else if (source instanceof HTMLElement) {
        top = source.scrollTop
      } else {
        const target = source.target as HTMLElement | null
        top = target?.scrollTop ?? 0
      }
      const nextScrolled = top > 2
      scrolledRef.current = nextScrolled
      setScrolled(nextScrolled)
      if (top > 12 && expandedRef.current) {
        setExpanded(false)
      }
    },
    [setExpanded],
  )

  const onPointerDown = useCallback((e: PointerEvent | ReactPointerEvent<HTMLElement>) => {
    if (lockedRef.current) return
    const target = e.target as HTMLElement | null
    if (
      target?.closest(
        '[data-no-header-drag], input, textarea, select, canvas, .vl-slider, .vl-quadrant-canvas',
      )
    ) {
      trackingRef.current = false
      return
    }
    trackingRef.current = true
    startYRef.current = e.clientY
    startExpandedRef.current = expandedRef.current
  }, [])

  const onPointerMove = useCallback(
    (e: PointerEvent | ReactPointerEvent<HTMLElement>) => {
      if (!trackingRef.current || lockedRef.current) return
      const dy = e.clientY - startYRef.current
      if (!startExpandedRef.current && !scrolledRef.current && dy > 6) {
        const p = Math.max(0, Math.min(1, dy / pullDist))
        progressRef.current = p
        setProgress(p)
      } else if (startExpandedRef.current && dy < -6) {
        const p = Math.max(0, Math.min(1, 1 + dy / pullDist))
        progressRef.current = p
        setProgress(p)
      }
    },
    [pullDist],
  )

  const onPointerUp = useCallback(() => {
    if (!trackingRef.current) return
    trackingRef.current = false
    setExpanded(progressRef.current >= 0.45)
  }, [setExpanded])

  const expand = useCallback(() => setExpanded(true), [setExpanded])
  const collapse = useCallback(() => setExpanded(false), [setExpanded])

  return {
    expanded,
    progress,
    collapsed: !expanded && progress < 0.15,
    scrolled,
    locked,
    setLocked,
    setExpanded,
    toggle,
    onScroll,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    expand,
    collapse,
  }
}
