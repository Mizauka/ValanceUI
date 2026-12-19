import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'

export interface PushDrawerGestureOptions {
  isOpen: boolean
  setOpen: (open: boolean) => void
  drawerWidth: number
  hasLeft?: boolean
  isRightOpen?: boolean
  setRightOpen?: (open: boolean) => void
  rightDrawerWidth?: number
  hasRight?: boolean
  enabled?: boolean
  ignoreSelector?: string
  edgeZone?: number
  openVelocity?: number
  snapThreshold?: number
}

const FOCUSABLE_OR_INTERACTIVE_SELECTOR =
  'a[href], button, input, textarea, select, summary, [tabindex]:not([tabindex="-1"]), [contenteditable="true"], [role="button"], [role="link"], [role="slider"], [role="switch"], [role="checkbox"], [role="radio"], [role="tab"], [role="tablist"], [role="menuitem"], [role="option"], [role="dialog"]'

const DEFAULT_IGNORE_SELECTOR =
  '[data-no-drawer-gesture], [data-vl-gesture-ignore="true"], [data-chart-interactive], .vl-sash, .vl-sash-hit, .vl-split-sash, [role="separator"], .vl-scroll-thumb, .vl-scroll-track, .vl-dock-sheet, .vl-docksheet, .dock-sheet, .vl-bottom-dock, .vl-nav-rail-capsule, .vl-nav-rail-bar, .vl-pull-refresh, .vl-clock-svg, .vl-calendar, .vl-chart-svg, .vl-table-wrap, .floating-tab-dock, .vl-seg-track, .vl-tabs-items, .vl-slider, .vl-switch-track, .vl-sheet, .vl-sheet-backdrop, pre, code'

export function easeNonlinear(t: number): number {
  const x = Math.max(0, Math.min(1, t))
  let u = x
  for (let i = 0; i < 5; i++) {
    const inv = 1 - u
    const bx = 3 * inv * inv * u * 0.2 + 3 * inv * u * u * 0.3 + u * u * u
    const dbx = 3 * inv * inv * 0.2 + 6 * inv * u * (0.3 - 0.2) + 3 * u * u * (1 - 0.3)
    if (Math.abs(dbx) < 1e-5) break
    u = Math.max(0, Math.min(1, u - (bx - x) / dbx))
  }
  const inv = 1 - u
  return 3 * inv * inv * u * 0.6 + 3 * inv * u * u * 1.0 + u * u * u
}

export function usePushDrawerGesture(options: PushDrawerGestureOptions) {
  const optRef = useRef(options)
  optRef.current = options

  const hasLeft = options.hasLeft ?? true
  const hasRight = options.hasRight ?? false

  const initialSigned =
    hasRight && options.isRightOpen ? -1 : hasLeft && options.isOpen ? 1 : 0

  const [isDragging, setIsDragging] = useState(false)
  const [progress, setProgress] = useState(Math.max(0, initialSigned))
  const [rightProgress, setRightProgress] = useState(Math.max(0, -initialSigned))
  const [velocity, setVelocity] = useState(0)

  const progressRef = useRef(Math.max(0, initialSigned))
  const rightProgressRef = useRef(Math.max(0, -initialSigned))
  const isDraggingRef = useRef(false)
  const gestureActiveRef = useRef(false)
  const gestureLockedRef = useRef<'none' | 'horizontal' | 'vertical'>('none')
  const gestureActiveSideRef = useRef<'left' | 'right' | null>(null)
  const gestureStartXRef = useRef(0)
  const gestureStartYRef = useRef(0)
  const gestureStartSignedRef = useRef(0)
  const gestureLastXRef = useRef(0)
  const gestureLastTimeRef = useRef(0)
  const gestureVelocityXRef = useRef(0)
  const gesturePointerTypeRef = useRef('mouse')
  const lastApplyMsRef = useRef(0)
  const pendingRafRef = useRef<number | null>(null)
  const pendingClientXRef = useRef(0)
  const suppressNextClickRef = useRef(false)
  const suppressClickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const setSigned = useCallback((val: number) => {
    const o = optRef.current
    const min = o.hasRight ? -1 : 0
    const max = (o.hasLeft ?? true) ? 1 : 0
    const clamped = Math.max(min, Math.min(max, val))
    const lp = Math.max(0, clamped)
    const rp = Math.max(0, -clamped)
    progressRef.current = lp
    rightProgressRef.current = rp
    setProgress(lp)
    setRightProgress(rp)
  }, [])

  useEffect(() => {
    if (isDraggingRef.current) return
    if (hasRight && options.isRightOpen) setSigned(-1)
    else if (hasLeft && options.isOpen) setSigned(1)
    else setSigned(0)
  }, [hasLeft, hasRight, options.isOpen, options.isRightOpen, setSigned])

  const cancelPendingRaf = () => {
    if (pendingRafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(pendingRafRef.current)
      pendingRafRef.current = null
    }
  }

  const handlersRef = useRef<{
    move: (e: PointerEvent) => void
    up: () => void
    touchMove: (e: TouchEvent) => void
  } | null>(null)

  const cleanupGesture = useCallback(() => {
    cancelPendingRaf()
    lastApplyMsRef.current = 0
    gestureActiveRef.current = false
    gestureLockedRef.current = 'none'
    gestureActiveSideRef.current = null
    if (typeof window === 'undefined' || !handlersRef.current) return
    window.removeEventListener('pointermove', handlersRef.current.move)
    window.removeEventListener('pointerup', handlersRef.current.up)
    window.removeEventListener('pointercancel', handlersRef.current.up)
    window.removeEventListener('touchmove', handlersRef.current.touchMove)
  }, [])

  const applyHorizontalPosition = useCallback(
    (clientX: number) => {
      const o = optRef.current
      const dx = clientX - gestureStartXRef.current
      if (gestureActiveSideRef.current === 'right') {
        const width = Math.max(1, o.rightDrawerWidth || o.drawerWidth)
        const rawSigned = gestureStartSignedRef.current + dx / width
        setSigned(Math.max(-1, Math.min(0, rawSigned)))
      } else {
        const width = Math.max(1, o.drawerWidth)
        const rawSigned = gestureStartSignedRef.current + dx / width
        setSigned(Math.max(0, Math.min(1, rawSigned)))
      }
    },
    [setSigned],
  )

  useEffect(() => {
    const blockHorizontalTouchScroll = (e: TouchEvent) => {
      if (gestureLockedRef.current === 'horizontal' && e.cancelable) {
        e.preventDefault()
      }
    }

    const onWindowMove = (e: PointerEvent) => {
      if (!gestureActiveRef.current) return
      const o = optRef.current
      const dx = e.clientX - gestureStartXRef.current
      const dy = e.clientY - gestureStartYRef.current

      if (gestureLockedRef.current === 'none') {
        const slop =
          gesturePointerTypeRef.current === 'mouse' || gesturePointerTypeRef.current === 'pen'
            ? 4
            : 10
        if (Math.abs(dx) < slop && Math.abs(dy) < slop) return
        if (Math.abs(dx) > Math.abs(dy) * 1.35) {
          const curSigned =
            rightProgressRef.current > 0 ? -rightProgressRef.current : progressRef.current
          let nextSide: 'left' | 'right' | null = null
          if (curSigned > 0.01 && dx < 0) nextSide = 'left'
          else if (curSigned < -0.01 && dx > 0) nextSide = 'right'
          else if (Math.abs(curSigned) <= 0.01) {
            if ((o.hasLeft ?? true) && dx > 0) nextSide = 'left'
            else if (o.hasRight && dx < 0) nextSide = 'right'
          }
          if (nextSide) {
            gestureActiveSideRef.current = nextSide
            gestureLockedRef.current = 'horizontal'
            gestureStartSignedRef.current = curSigned
            gestureStartXRef.current += Math.sign(dx) * Math.min(slop, Math.abs(dx))
            lastApplyMsRef.current = 0
            isDraggingRef.current = true
            setIsDragging(true)
            if (typeof window !== 'undefined') {
              window.addEventListener('touchmove', blockHorizontalTouchScroll, { passive: false })
              window.getSelection?.()?.removeAllRanges()
            }
          } else {
            cleanupGesture()
            return
          }
        } else {
          gestureLockedRef.current = 'vertical'
          cleanupGesture()
          return
        }
      }

      if (gestureLockedRef.current === 'horizontal') {
        if (e.cancelable) e.preventDefault()
        const now = performance.now()
        const dt = Math.max(1, now - gestureLastTimeRef.current)
        gestureVelocityXRef.current = (e.clientX - gestureLastXRef.current) / dt
        setVelocity(gestureVelocityXRef.current)
        gestureLastXRef.current = e.clientX
        gestureLastTimeRef.current = now

        pendingClientXRef.current = e.clientX
        if (
          !e.isTrusted ||
          lastApplyMsRef.current === 0 ||
          now - lastApplyMsRef.current >= 4 ||
          typeof requestAnimationFrame !== 'function'
        ) {
          cancelPendingRaf()
          lastApplyMsRef.current = now
          applyHorizontalPosition(pendingClientXRef.current)
        } else if (pendingRafRef.current === null) {
          pendingRafRef.current = requestAnimationFrame(() => {
            pendingRafRef.current = null
            if (!gestureActiveRef.current || gestureLockedRef.current !== 'horizontal') return
            lastApplyMsRef.current = performance.now()
            applyHorizontalPosition(pendingClientXRef.current)
          })
        }
      }
    }

    const onWindowUp = () => {
      if (!gestureActiveRef.current) return
      if (pendingRafRef.current !== null && gestureLockedRef.current === 'horizontal') {
        cancelPendingRaf()
        applyHorizontalPosition(pendingClientXRef.current)
      }
      const o = optRef.current
      const wasHorizontal = gestureLockedRef.current === 'horizontal'
      const activeSide = gestureActiveSideRef.current
      const currentLeft = progressRef.current
      const currentRight = rightProgressRef.current
      const vx = gestureVelocityXRef.current

      cleanupGesture()
      isDraggingRef.current = false
      setIsDragging(false)

      if (!wasHorizontal || !activeSide) return

      suppressNextClickRef.current = true
      if (typeof window !== 'undefined') {
        if (suppressClickTimerRef.current !== null) clearTimeout(suppressClickTimerRef.current)
        suppressClickTimerRef.current = setTimeout(() => {
          suppressNextClickRef.current = false
          suppressClickTimerRef.current = null
        }, 240)
      }

      const openVel = o.openVelocity ?? 0.32
      const snapThr = o.snapThreshold ?? 0.36
      if (activeSide === 'right') {
        const shouldOpen = vx < -openVel ? true : vx > openVel ? false : currentRight >= snapThr
        if (Boolean(o.isRightOpen) !== shouldOpen) {
          o.setRightOpen?.(shouldOpen)
        } else {
          setSigned(shouldOpen ? -1 : 0)
        }
      } else {
        const shouldOpen = vx > openVel ? true : vx < -openVel ? false : currentLeft >= snapThr
        if (o.isOpen !== shouldOpen) {
          o.setOpen(shouldOpen)
        } else {
          setSigned(shouldOpen ? 1 : 0)
        }
      }
    }

    handlersRef.current = {
      move: onWindowMove,
      up: onWindowUp,
      touchMove: blockHorizontalTouchScroll,
    }

    return () => {
      cleanupGesture()
      if (suppressClickTimerRef.current !== null) clearTimeout(suppressClickTimerRef.current)
    }
  }, [applyHorizontalPosition, cleanupGesture, setSigned])

  const hasHorizontalScrollableAncestor = (target: HTMLElement | null, host: HTMLElement | null): boolean => {
    let cur = target
    while (cur && cur !== host && cur !== document.body) {
      if (cur.scrollWidth > cur.clientWidth + 2) {
        const style = window.getComputedStyle(cur)
        if (style.overflowX === 'auto' || style.overflowX === 'scroll') return true
      }
      cur = cur.parentElement
    }
    return false
  }

  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLElement>) => {
    if (typeof window === 'undefined') return
    const o = optRef.current
    if (o.enabled === false) return
    if (e.button !== 0) return

    const host = e.currentTarget as HTMLElement | null
    const target = e.target as HTMLElement | null

    const nearestShell = target?.closest('.vl-push-shell')
    if (nearestShell && host && nearestShell !== host) return

    const ignoreSel = o.ignoreSelector ?? DEFAULT_IGNORE_SELECTOR
    if (ignoreSel && target?.closest(ignoreSel)) return

    const leftEnabled = o.hasLeft ?? true
    const rightEnabled = o.hasRight ?? false
    const anyOpen = (leftEnabled && o.isOpen) || (rightEnabled && Boolean(o.isRightOpen))

    if (!anyOpen) {
      if (target?.closest(FOCUSABLE_OR_INTERACTIVE_SELECTOR)) return
      if (hasHorizontalScrollableAncestor(target, host)) return
      if (e.pointerType === 'mouse' && target && !target.closest('[data-drawer-drag-zone]')) {
        const userSelect = window.getComputedStyle(target).userSelect
        if (userSelect !== 'none') return
      }
      if (typeof o.edgeZone === 'number' && o.edgeZone > 0) {
        const rect = host?.getBoundingClientRect()
        const hostLeft = rect?.left ?? 0
        const hostRight = rect?.right ?? window.innerWidth
        const inLeftZone = leftEnabled && e.clientX - hostLeft <= o.edgeZone
        const inRightZone = rightEnabled && hostRight - e.clientX <= o.edgeZone
        if (!inLeftZone && !inRightZone) return
      }
    }

    gestureActiveRef.current = true
    gestureLockedRef.current = 'none'
    gestureActiveSideRef.current = null
    gesturePointerTypeRef.current = e.pointerType || 'mouse'
    lastApplyMsRef.current = 0
    gestureStartXRef.current = e.clientX
    gestureStartYRef.current = e.clientY
    gestureLastXRef.current = e.clientX
    gestureLastTimeRef.current = performance.now()
    gestureVelocityXRef.current = 0
    setVelocity(0)
    gestureStartSignedRef.current =
      rightProgressRef.current > 0 ? -rightProgressRef.current : progressRef.current

    if (handlersRef.current) {
      window.addEventListener('pointermove', handlersRef.current.move, { passive: false })
      window.addEventListener('pointerup', handlersRef.current.up)
      window.addEventListener('pointercancel', handlersRef.current.up)
    }
  }, [])

  const onClickCapture = useCallback((e: ReactMouseEvent<HTMLElement>) => {
    if (!suppressNextClickRef.current) return
    suppressNextClickRef.current = false
    if (suppressClickTimerRef.current !== null) {
      clearTimeout(suppressClickTimerRef.current)
      suppressClickTimerRef.current = null
    }
    e.preventDefault()
    e.stopPropagation()
  }, [])

  return {
    progress,
    rightProgress,
    isDragging,
    velocity,
    animateTo: setSigned,
    onPointerDown,
    onClickCapture,
  }
}
