import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

export interface NavScrubItemMetric {
  index: number
  start: number
  size: number
  center: number
  disabled: boolean
}

export interface NavContainerFollowConfig {
  /** Maximum container shift along primary drag axis in px (default 9) */
  maxPrimary?: number
  /** Maximum container shift along perpendicular axis in px (default 5) */
  maxCross?: number
}

export interface NavScrubGestureOptions {
  axis: 'x' | 'y'
  getContainer: () => HTMLElement | null
  getItems: () => (HTMLElement | null)[]
  isDisabled?: (index: number) => boolean
  getActiveIndex?: () => number
  getGroupIndices?: (startIndex: number) => number[] | null
  scrollSafeTouch?: boolean
  containerFollow?: NavContainerFollowConfig | false | (() => NavContainerFollowConfig | false)
  maxOvershoot?: number | (() => number)
  onHoverChange?: (index: number | null) => void
  onCommit: (index: number, event: PointerEvent) => void
}

export interface NavScrubState {
  pressed: boolean
  dragging: boolean
  hoverIndex: number | null
  coveredIndex: number | null
  dragStartPos: number | null
  dragSize: number | null
  pressTargetPos: number | null
  pressTargetSize: number | null
  followX: number
  followY: number
}

const INITIAL_STATE: NavScrubState = {
  pressed: false,
  dragging: false,
  hoverIndex: null,
  coveredIndex: null,
  dragStartPos: null,
  dragSize: null,
  pressTargetPos: null,
  pressTargetSize: null,
  followX: 0,
  followY: 0,
}

/**
 * 1:1 React port of Valance's unified pointer scrub/drag gesture engine for
 * VlBottomDock, VlNavRail, and VlSegmentedControl:
 * - Bounded rubber-band overshoot via tanh
 * - >= 45% geometric overlap ink inversion (coveredIndex)
 * - Immediate glide to non-active pressed target (zero deadzone delay)
 * - Smooth C-infinity 2D vector asymptotic container micro-displacement
 * - Synchronous commit before state reset (zero snap-back flash)
 */
export function useNavScrubGesture(options: NavScrubGestureOptions) {
  const [state, setState] = useState<NavScrubState>(INITIAL_STATE)
  const optRef = useRef(options)
  optRef.current = options

  const activePointerIdRef = useRef<number | null>(null)
  const pointerTypeRef = useRef('mouse')
  const startClientXRef = useRef(0)
  const startClientYRef = useRef(0)
  const grabOffsetInItemRef = useRef(0)
  const metricsCacheRef = useRef<NavScrubItemMetric[]>([])
  const allowedGroupSetRef = useRef<Set<number> | null>(null)
  const containerStartClientRef = useRef(0)
  const suppressClickFlagRef = useRef(false)
  const suppressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const touchScrubUnlockedRef = useRef(true)
  const movedPrimaryRef = useRef(false)
  const draggingRef = useRef(false)
  const pressedRef = useRef(false)
  const hoverIndexRef = useRef<number | null>(null)
  const lastMoveApplyMsRef = useRef(0)
  const pendingMoveRafRef = useRef<number | null>(null)
  const pendingMoveXRef = useRef(0)
  const pendingMoveYRef = useRef(0)

  const resolveMaxOvershoot = () => {
    const raw =
      typeof optRef.current.maxOvershoot === 'function'
        ? optRef.current.maxOvershoot()
        : optRef.current.maxOvershoot
    return Math.max(0, raw ?? 0)
  }

  const resolveContainerFollow = (): NavContainerFollowConfig | false => {
    const raw =
      typeof optRef.current.containerFollow === 'function'
        ? optRef.current.containerFollow()
        : optRef.current.containerFollow
    return raw ?? false
  }

  const cancelPendingMoveRaf = () => {
    if (pendingMoveRafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(pendingMoveRafRef.current)
      pendingMoveRafRef.current = null
    }
  }

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
  }

  const measureMetrics = (): NavScrubItemMetric[] => {
    const o = optRef.current
    const container = o.getContainer()
    const els = o.getItems()
    if (!container || !els.length) return []
    const cRect = container.getBoundingClientRect()
    const borderStart = o.axis === 'x' ? container.clientLeft : container.clientTop
    containerStartClientRef.current = (o.axis === 'x' ? cRect.left : cRect.top) + borderStart

    const list: NavScrubItemMetric[] = []
    els.forEach((el, idx) => {
      if (!el) return
      const disabled = Boolean(o.isDisabled?.(idx))
      const rect = el.getBoundingClientRect()
      const useOffset = el.offsetParent === container
      const start = useOffset
        ? o.axis === 'x'
          ? el.offsetLeft
          : el.offsetTop
        : o.axis === 'x'
          ? rect.left - containerStartClientRef.current
          : rect.top - containerStartClientRef.current
      const size =
        o.axis === 'x'
          ? rect.width > 0
            ? rect.width
            : el.offsetWidth
          : rect.height > 0
            ? rect.height
            : el.offsetHeight
      if (size <= 0) return
      list.push({
        index: idx,
        start,
        size,
        center: start + size / 2,
        disabled,
      })
    })
    return list
  }

  const getActivePool = (): NavScrubItemMetric[] =>
    metricsCacheRef.current
      .filter(
        (m) =>
          !m.disabled && (!allowedGroupSetRef.current || allowedGroupSetRef.current.has(m.index)),
      )
      .sort((a, b) => a.start - b.start)

  const findNearest = (posCenter: number, pool: NavScrubItemMetric[]): NavScrubItemMetric | null => {
    let best: NavScrubItemMetric | null = null
    let bestDist = Infinity
    for (const item of pool) {
      const d = Math.abs(item.center - posCenter)
      if (d < bestDist) {
        bestDist = d
        best = item
      }
    }
    return best
  }

  const findCovered = (indStart: number, indSize: number, pool: NavScrubItemMetric[]): number | null => {
    const indEnd = indStart + indSize
    let bestIdx: number | null = null
    let bestRatio = 0
    for (const item of pool) {
      const itemEnd = item.start + item.size
      const overlap = Math.max(0, Math.min(indEnd, itemEnd) - Math.max(indStart, item.start))
      const ratio = overlap / Math.max(1, item.size)
      if (ratio >= 0.45 && ratio > bestRatio) {
        bestRatio = ratio
        bestIdx = item.index
      }
    }
    return bestIdx
  }

  const interpolateSize = (center: number, pool: NavScrubItemMetric[]): number => {
    if (!pool.length) return 40
    if (center <= pool[0]!.center) return pool[0]!.size
    if (center >= pool[pool.length - 1]!.center) return pool[pool.length - 1]!.size
    for (let i = 0; i < pool.length - 1; i++) {
      const a = pool[i]!
      const b = pool[i + 1]!
      if (center >= a.center && center <= b.center) {
        const span = Math.max(1, b.center - a.center)
        const t = (center - a.center) / span
        return a.size + (b.size - a.size) * t
      }
    }
    return pool[0]!.size
  }

  const applyPointerPosition = (clientX: number, clientY: number) => {
    const o = optRef.current
    const pool = getActivePool()
    if (!pool.length) return

    const first = pool[0]!
    const last = pool[pool.length - 1]!
    const ptrRel = (o.axis === 'x' ? clientX : clientY) - containerStartClientRef.current
    const approxSize = interpolateSize(ptrRel, pool)
    const rawStart = ptrRel - grabOffsetInItemRef.current
    const minStart = first.start
    const maxStart = Math.max(minStart, last.start + last.size - approxSize)
    const maxOver = resolveMaxOvershoot()

    const clampWithOvershoot = (val: number, minVal: number, maxVal: number): number => {
      if (val < minVal) {
        if (maxOver <= 0) return minVal
        return minVal - maxOver * Math.tanh((minVal - val) / (maxOver * 3.5))
      }
      if (val > maxVal) {
        if (maxOver <= 0) return maxVal
        return maxVal + maxOver * Math.tanh((val - maxVal) / (maxOver * 3.5))
      }
      return val
    }

    const clampedCore = Math.max(minStart, Math.min(maxStart, rawStart))
    const center = clampedCore + approxSize / 2
    const nextSize = interpolateSize(center, pool)
    const finalMax = Math.max(minStart, last.start + last.size - nextSize)
    const finalStart = Math.round(clampWithOvershoot(rawStart, minStart, finalMax) * 100) / 100

    let followX = 0
    let followY = 0
    const followCfg = resolveContainerFollow()
    if (followCfg) {
      const maxP = followCfg.maxPrimary ?? 9
      const maxC = followCfg.maxCross ?? 5
      const dx = clientX - startClientXRef.current
      const dy = clientY - startClientYRef.current
      const primaryDelta = o.axis === 'x' ? dx : dy
      const crossDelta = o.axis === 'x' ? dy : dx
      const uP = primaryDelta / Math.max(1, maxP)
      const uC = crossDelta / Math.max(1, maxC)
      const radial = Math.hypot(uP, uC)
      let primaryShift = 0
      let crossShift = 0
      if (radial > 0.0001) {
        const sat = Math.tanh(radial / 14)
        primaryShift = maxP * sat * (uP / radial)
        crossShift = maxC * sat * (uC / radial)
      }
      if (o.axis === 'x') {
        followX = Math.round(primaryShift * 100) / 100
        followY = Math.round(crossShift * 100) / 100
      } else {
        followX = Math.round(crossShift * 100) / 100
        followY = Math.round(primaryShift * 100) / 100
      }
    }

    const nearest = findNearest(finalStart + nextSize / 2, pool)
    const nextIdx = nearest ? nearest.index : null
    if (hoverIndexRef.current !== nextIdx) {
      hoverIndexRef.current = nextIdx
      o.onHoverChange?.(nextIdx)
    }
    const nextCovered = findCovered(finalStart, nextSize, pool)

    setState((prev) => ({
      ...prev,
      dragging: true,
      dragStartPos: finalStart,
      dragSize: nextSize,
      hoverIndex: nextIdx,
      coveredIndex: nextCovered,
      followX,
      followY,
    }))
  }

  const handlersRef = useRef<{
    move: (e: PointerEvent) => void
    up: (e: PointerEvent) => void
    cancel: (e: PointerEvent) => void
    touchMove: (e: TouchEvent) => void
  } | null>(null)

  const removeWindowListeners = useCallback(() => {
    if (typeof window === 'undefined' || !handlersRef.current) return
    window.removeEventListener('pointermove', handlersRef.current.move)
    window.removeEventListener('pointerup', handlersRef.current.up)
    window.removeEventListener('pointercancel', handlersRef.current.cancel)
    window.removeEventListener('touchmove', handlersRef.current.touchMove)
  }, [])

  const resetState = useCallback(() => {
    cancelPendingMoveRaf()
    clearHoldTimer()
    removeWindowListeners()
    lastMoveApplyMsRef.current = 0
    activePointerIdRef.current = null
    allowedGroupSetRef.current = null
    pressedRef.current = false
    draggingRef.current = false
    movedPrimaryRef.current = false
    hoverIndexRef.current = null
    setState(INITIAL_STATE)
    optRef.current.onHoverChange?.(null)
  }, [removeWindowListeners])

  useEffect(() => {
    const onWindowTouchMove = (e: TouchEvent) => {
      if (activePointerIdRef.current === null) return
      if (draggingRef.current || (pressedRef.current && pointerTypeRef.current === 'touch')) {
        if (e.cancelable) e.preventDefault()
      }
    }

    const onWindowMove = (e: PointerEvent) => {
      if (activePointerIdRef.current === null || e.pointerId !== activePointerIdRef.current) return
      const o = optRef.current
      const dx = e.clientX - startClientXRef.current
      const dy = e.clientY - startClientYRef.current
      const primary = o.axis === 'x' ? dx : dy
      const cross = o.axis === 'x' ? dy : dx

      if (!draggingRef.current) {
        if (!touchScrubUnlockedRef.current) {
          if (Math.hypot(dx, dy) > 8) resetState()
          return
        }
        if (Math.abs(cross) > Math.abs(primary) * 1.4 && Math.abs(cross) > 9) {
          resetState()
          return
        }
        const slop = pointerTypeRef.current === 'mouse' || pointerTypeRef.current === 'pen' ? 2 : 5
        if (Math.abs(primary) < slop) return
        clearHoldTimer()
        draggingRef.current = true
        movedPrimaryRef.current = true
        lastMoveApplyMsRef.current = 0
        window.getSelection?.()?.removeAllRanges()
      }

      if (e.cancelable) e.preventDefault()
      pendingMoveXRef.current = e.clientX
      pendingMoveYRef.current = e.clientY
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
      if (
        !e.isTrusted ||
        lastMoveApplyMsRef.current === 0 ||
        now - lastMoveApplyMsRef.current >= 4 ||
        typeof requestAnimationFrame !== 'function'
      ) {
        cancelPendingMoveRaf()
        lastMoveApplyMsRef.current = now
        applyPointerPosition(pendingMoveXRef.current, pendingMoveYRef.current)
      } else if (pendingMoveRafRef.current === null) {
        pendingMoveRafRef.current = requestAnimationFrame(() => {
          pendingMoveRafRef.current = null
          if (!draggingRef.current) return
          lastMoveApplyMsRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now()
          applyPointerPosition(pendingMoveXRef.current, pendingMoveYRef.current)
        })
      }
    }

    const onWindowUp = (e: PointerEvent) => {
      if (activePointerIdRef.current === null || e.pointerId !== activePointerIdRef.current) return
      if (pendingMoveRafRef.current !== null && draggingRef.current) {
        cancelPendingMoveRaf()
        applyPointerPosition(e.clientX, e.clientY)
      }
      const wasDragging = draggingRef.current && movedPrimaryRef.current
      const finalIdx = hoverIndexRef.current
      const container = optRef.current.getContainer()

      let shouldCommitTap = false
      if (!wasDragging && finalIdx !== null && container) {
        const rect = container.getBoundingClientRect()
        const pad = 20
        shouldCommitTap =
          e.clientX >= rect.left - pad &&
          e.clientX <= rect.right + pad &&
          e.clientY >= rect.top - pad &&
          e.clientY <= rect.bottom + pad
      }

      if ((wasDragging || shouldCommitTap) && finalIdx !== null) {
        suppressClickFlagRef.current = true
        if (suppressTimerRef.current !== null) clearTimeout(suppressTimerRef.current)
        suppressTimerRef.current = setTimeout(() => {
          suppressClickFlagRef.current = false
          suppressTimerRef.current = null
        }, 320)
        optRef.current.onCommit(finalIdx, e)
      }

      resetState()
    }

    const onWindowCancel = (e: PointerEvent) => {
      if (activePointerIdRef.current === null || e.pointerId !== activePointerIdRef.current) return
      resetState()
    }

    handlersRef.current = {
      move: onWindowMove,
      up: onWindowUp,
      cancel: onWindowCancel,
      touchMove: onWindowTouchMove,
    }

    return () => {
      resetState()
      if (suppressTimerRef.current !== null) clearTimeout(suppressTimerRef.current)
    }
  }, [resetState])

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>, itemIndex?: number) => {
      if (typeof window === 'undefined') return
      if (e.pointerType === 'mouse' && e.button !== 0) return
      const target = e.target as HTMLElement | null
      if (target?.closest('[data-no-scrub]')) return

      const metrics = measureMetrics()
      metricsCacheRef.current = metrics
      if (!metrics.length) return

      const o = optRef.current
      activePointerIdRef.current = e.pointerId
      pointerTypeRef.current = e.pointerType || 'mouse'
      startClientXRef.current = e.clientX
      startClientYRef.current = e.clientY
      movedPrimaryRef.current = false
      pressedRef.current = true
      draggingRef.current = false

      const ptrRel = (o.axis === 'x' ? e.clientX : e.clientY) - containerStartClientRef.current
      const allEnabled = metrics.filter((m) => !m.disabled)
      const touchedMetric =
        typeof itemIndex === 'number'
          ? metrics.find((m) => m.index === itemIndex)
          : findNearest(ptrRel, allEnabled)

      if (!touchedMetric || touchedMetric.disabled) {
        resetState()
        return
      }

      if (o.getGroupIndices) {
        const grp = o.getGroupIndices(touchedMetric.index)
        allowedGroupSetRef.current = grp && grp.length ? new Set(grp) : null
      } else {
        allowedGroupSetRef.current = null
      }

      const activeIdx = o.getActiveIndex?.()
      const activeMetric =
        typeof activeIdx === 'number' ? metrics.find((m) => m.index === activeIdx) : undefined
      const activeInSameGroup = Boolean(
        activeMetric &&
          (!allowedGroupSetRef.current || allowedGroupSetRef.current.has(activeMetric.index)),
      )

      let pressPos: number | null = null
      let pressSize: number | null = null
      let covIdx: number | null = touchedMetric.index
      if (activeInSameGroup && activeMetric && activeMetric.index === touchedMetric.index) {
        grabOffsetInItemRef.current = Math.max(
          4,
          Math.min(activeMetric.size - 4, ptrRel - activeMetric.start),
        )
        covIdx = activeMetric.index
      } else {
        grabOffsetInItemRef.current = touchedMetric.size / 2
        pressPos = touchedMetric.start
        pressSize = touchedMetric.size
      }

      hoverIndexRef.current = touchedMetric.index
      o.onHoverChange?.(touchedMetric.index)

      setState({
        pressed: true,
        dragging: false,
        hoverIndex: touchedMetric.index,
        coveredIndex: covIdx,
        dragStartPos: null,
        dragSize: null,
        pressTargetPos: pressPos,
        pressTargetSize: pressSize,
        followX: 0,
        followY: 0,
      })

      touchScrubUnlockedRef.current = true
      if (o.scrollSafeTouch && pointerTypeRef.current === 'touch') {
        const container = o.getContainer()
        const scrollParent = container?.closest('.vl-scroll-viewport') as HTMLElement | null
        const canScroll = scrollParent
          ? scrollParent.scrollHeight > scrollParent.clientHeight + 4
          : false
        const grabbedActive = Boolean(activeMetric && activeMetric.index === touchedMetric.index)
        if (canScroll && !grabbedActive) {
          touchScrubUnlockedRef.current = false
          clearHoldTimer()
          holdTimerRef.current = setTimeout(() => {
            touchScrubUnlockedRef.current = true
            if (pressedRef.current && !draggingRef.current) {
              draggingRef.current = true
              applyPointerPosition(startClientXRef.current, startClientYRef.current)
            }
          }, 150)
        }
      }

      if (handlersRef.current) {
        window.addEventListener('pointermove', handlersRef.current.move, { passive: false })
        window.addEventListener('pointerup', handlersRef.current.up)
        window.addEventListener('pointercancel', handlersRef.current.cancel)
        if (pointerTypeRef.current === 'touch') {
          window.addEventListener('touchmove', handlersRef.current.touchMove, { passive: false })
        }
      }
    },
    [resetState],
  )

  const consumeSuppressedClick = useCallback((): boolean => {
    if (!suppressClickFlagRef.current) return false
    suppressClickFlagRef.current = false
    if (suppressTimerRef.current !== null) {
      clearTimeout(suppressTimerRef.current)
      suppressTimerRef.current = null
    }
    return true
  }, [])

  return {
    ...state,
    onPointerDown,
    consumeSuppressedClick,
  }
}
