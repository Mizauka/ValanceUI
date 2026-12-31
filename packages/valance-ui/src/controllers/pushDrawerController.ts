import { computed, signal, unwrapValue, watch, type MaybeSignalOrGetter } from '../kernel/signal'
import { rawEvent } from '../kernel/vnode'

export interface PushDrawerControllerOptions {
  isOpen: MaybeSignalOrGetter<boolean>
  setOpen: (open: boolean) => void
  drawerWidth: MaybeSignalOrGetter<number>
  hasLeft?: MaybeSignalOrGetter<boolean>
  isRightOpen?: MaybeSignalOrGetter<boolean>
  setRightOpen?: (open: boolean) => void
  rightDrawerWidth?: MaybeSignalOrGetter<number>
  hasRight?: MaybeSignalOrGetter<boolean>
  enabled?: MaybeSignalOrGetter<boolean>
  ignoreSelector?: string
  edgeZone?: number
  openVelocity?: number
  snapThreshold?: number
  animMs?: number
}

const FOCUSABLE_OR_INTERACTIVE_SELECTOR =
  'a[href], button, input, textarea, select, summary, [tabindex]:not([tabindex="-1"]), [contenteditable="true"], [role="button"], [role="link"], [role="slider"], [role="switch"], [role="checkbox"], [role="radio"], [role="tab"], [role="tablist"], [role="menuitem"], [role="option"], [role="dialog"]'

const DEFAULT_IGNORE_SELECTOR =
  '[data-no-drawer-gesture], [data-chart-interactive], .vl-sash, .vl-sash-hit, .vl-split-sash, [role="separator"], .vl-scroll-thumb, .vl-scroll-track, .vl-dock-sheet, .dock-sheet, .vl-bottom-dock, .vl-nav-rail-capsule, .vl-nav-rail-bar, .vl-pull-refresh, .vl-clock-svg, .vl-calendar, .vl-chart-svg, .vl-table-wrap, .floating-tab-dock, .vl-seg-track, .vl-tabs-items, .vl-slider, .vl-switch-track, .vl-sheet, .vl-sheet-backdrop, .mobile-action-sheet, .mobile-sheet-backdrop, pre, code'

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

export function createPushDrawerController(options: PushDrawerControllerOptions) {
  const getIsOpen = () => unwrapValue(options.isOpen)
  const getIsRightOpen = () => (options.isRightOpen !== undefined ? unwrapValue(options.isRightOpen) : false)
  const getDrawerWidth = () => unwrapValue(options.drawerWidth)
  const getRightDrawerWidth = () =>
    options.rightDrawerWidth !== undefined ? unwrapValue(options.rightDrawerWidth) : getDrawerWidth()
  const hasLeft = computed(() => (options.hasLeft !== undefined ? unwrapValue(options.hasLeft) : true))
  const hasRight = computed(() => (options.hasRight !== undefined ? unwrapValue(options.hasRight) : false))

  const initialSigned =
    hasRight.peek() && getIsRightOpen() ? -1 : hasLeft.peek() && getIsOpen() ? 1 : 0
  const isDragging = signal(false)
  const progress = signal(Math.max(0, initialSigned))
  const rightProgress = signal(Math.max(0, -initialSigned))
  const velocity = signal(0)

  const openVelocity = options.openVelocity ?? 0.32
  const snapThreshold = options.snapThreshold ?? 0.36
  const ignoreSelector = options.ignoreSelector ?? DEFAULT_IGNORE_SELECTOR

  let gestureActive = false
  let gestureLocked: 'none' | 'horizontal' | 'vertical' = 'none'
  let gestureActiveSide: 'left' | 'right' | null = null
  let gestureFromHandle = false
  let gestureHandleSide: 'left' | 'right' | null = null
  let gestureStartX = 0
  let gestureStartY = 0
  let gestureStartSigned = 0
  let gestureLastX = 0
  let gestureLastTime = 0
  let gestureVelocityX = 0
  let gesturePointerType = 'mouse'
  let lastApplyMs = 0
  let pendingRafId: number | null = null
  let pendingClientX = 0
  let suppressNextClick = false
  let suppressClickTimer: number | null = null

  function cancelPendingRaf(): void {
    if (pendingRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(pendingRafId)
      pendingRafId = null
    }
  }

  function setSigned(val: number): void {
    const min = hasRight.peek() ? -1 : 0
    const max = hasLeft.peek() ? 1 : 0
    const clamped = Math.max(min, Math.min(max, val))
    progress.value = Math.max(0, clamped)
    rightProgress.value = Math.max(0, -clamped)
  }

  function settleTo(target: number): void {
    setSigned(target)
  }

  const stopWatch = watch(
    () => `${getIsOpen()}|${getIsRightOpen()}|${hasLeft.value}|${hasRight.value}`,
    () => {
      if (isDragging.peek()) return
      if (hasRight.peek() && getIsRightOpen()) {
        setSigned(-1)
      } else if (hasLeft.peek() && getIsOpen()) {
        setSigned(1)
      } else {
        setSigned(0)
      }
    },
  )

  function blockHorizontalTouchScroll(e: TouchEvent): void {
    if ((gestureLocked === 'horizontal' || gestureFromHandle) && e.cancelable) {
      e.preventDefault()
    }
  }

  function cleanupGesture(): void {
    cancelPendingRaf()
    lastApplyMs = 0
    gestureActive = false
    gestureLocked = 'none'
    gestureActiveSide = null
    gestureFromHandle = false
    gestureHandleSide = null
    if (typeof window === 'undefined') return
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', onPointerUp)
    window.removeEventListener('touchmove', blockHorizontalTouchScroll)
  }

  function hasHorizontalScrollableAncestor(target: HTMLElement | null, host: HTMLElement | null): boolean {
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

  function onPointerDown(ev: PointerEvent | unknown): void {
    const e = rawEvent<PointerEvent>(ev)
    if (typeof window === 'undefined') return
    if (options.enabled !== undefined && !unwrapValue(options.enabled)) return
    if (e.button !== 0) return

    const host = ((ev as { currentTarget?: HTMLElement | null })?.currentTarget ??
      e.currentTarget) as HTMLElement | null
    const target = e.target as HTMLElement | null

    const nearestShell = target?.closest('.vl-push-shell')
    if (nearestShell && host && nearestShell !== host) {
      return
    }

    const dragHandle = target?.closest('[data-drawer-drag-handle]') as HTMLElement | null
    const isDragHandle = Boolean(dragHandle)
    const rawSide = dragHandle?.getAttribute('data-drawer-drag-handle')
    const handleSide: 'left' | 'right' | null =
      rawSide === 'left' || rawSide === 'right' ? rawSide : null

    if (!isDragHandle && ignoreSelector && target?.closest(ignoreSelector)) {
      return
    }

    const anyOpen =
      (hasLeft.peek() && getIsOpen()) || (hasRight.peek() && Boolean(getIsRightOpen()))

    if (!anyOpen && !isDragHandle) {
      if (target?.closest(FOCUSABLE_OR_INTERACTIVE_SELECTOR)) return
      if (hasHorizontalScrollableAncestor(target, host)) return
      if (e.pointerType === 'mouse' && target && !target.closest('[data-drawer-drag-zone]')) {
        const userSelect = window.getComputedStyle(target).userSelect
        if (userSelect !== 'none') return
      }
      if (typeof options.edgeZone === 'number' && options.edgeZone > 0) {
        const rect = host?.getBoundingClientRect()
        const hostLeft = rect?.left ?? 0
        const hostRight = rect?.right ?? window.innerWidth
        const inLeftZone = hasLeft.peek() && e.clientX - hostLeft <= options.edgeZone
        const inRightZone = hasRight.peek() && hostRight - e.clientX <= options.edgeZone
        if (!inLeftZone && !inRightZone) return
      }
    }

    gestureActive = true
    gestureLocked = 'none'
    gestureActiveSide = null
    gestureFromHandle = isDragHandle
    gestureHandleSide = handleSide
    gesturePointerType = e.pointerType || 'mouse'
    lastApplyMs = 0
    gestureStartX = e.clientX
    gestureStartY = e.clientY
    gestureLastX = e.clientX
    gestureLastTime = performance.now()
    gestureVelocityX = 0
    velocity.value = 0
    gestureStartSigned = rightProgress.peek() > 0 ? -rightProgress.peek() : progress.peek()

    window.addEventListener('pointermove', onPointerMove, { passive: false })
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    if (isDragHandle && gesturePointerType === 'touch') {
      window.addEventListener('touchmove', blockHorizontalTouchScroll, { passive: false })
    }
  }

  function applyHorizontalPosition(clientX: number): void {
    const dx = clientX - gestureStartX
    if (gestureActiveSide === 'right') {
      const width = Math.max(1, getRightDrawerWidth() || getDrawerWidth())
      const rawSigned = gestureStartSigned + dx / width
      setSigned(Math.max(-1, Math.min(0, rawSigned)))
    } else {
      const width = Math.max(1, getDrawerWidth())
      const rawSigned = gestureStartSigned + dx / width
      setSigned(Math.max(0, Math.min(1, rawSigned)))
    }
  }

  function onPointerMove(e: PointerEvent): void {
    if (!gestureActive) return
    const dx = e.clientX - gestureStartX
    const dy = e.clientY - gestureStartY

    if (gestureLocked === 'none') {
      const slop =
        gesturePointerType === 'mouse' || gesturePointerType === 'pen'
          ? 4
          : gestureFromHandle
            ? 6
            : 10
      if (Math.abs(dx) < slop && Math.abs(dy) < slop) return
      const horizontalRatio = gestureFromHandle ? 0.75 : 1.35
      if (Math.abs(dx) > Math.abs(dy) * horizontalRatio) {
        const curSigned = rightProgress.peek() > 0 ? -rightProgress.peek() : progress.peek()
        let nextSide: 'left' | 'right' | null = null
        if (curSigned > 0.01 && dx < 0) nextSide = 'left'
        else if (curSigned < -0.01 && dx > 0) nextSide = 'right'
        else if (Math.abs(curSigned) <= 0.01) {
          if (hasLeft.peek() && dx > 0 && gestureHandleSide !== 'right') nextSide = 'left'
          else if (hasRight.peek() && dx < 0 && gestureHandleSide !== 'left') nextSide = 'right'
        }
        if (nextSide) {
          gestureActiveSide = nextSide
          gestureLocked = 'horizontal'
          gestureStartSigned = curSigned
          gestureStartX += Math.sign(dx) * Math.min(slop, Math.abs(dx))
          lastApplyMs = 0
          isDragging.value = true
          if (typeof window !== 'undefined') {
            window.addEventListener('touchmove', blockHorizontalTouchScroll, { passive: false })
            window.getSelection?.()?.removeAllRanges()
          }
        } else {
          cleanupGesture()
          return
        }
      } else {
        gestureLocked = 'vertical'
        cleanupGesture()
        return
      }
    }

    if (gestureLocked === 'horizontal') {
      if (e.cancelable) e.preventDefault()
      const now = performance.now()
      const dt = Math.max(1, now - gestureLastTime)
      gestureVelocityX = (e.clientX - gestureLastX) / dt
      velocity.value = gestureVelocityX
      gestureLastX = e.clientX
      gestureLastTime = now

      pendingClientX = e.clientX
      if (
        !e.isTrusted ||
        lastApplyMs === 0 ||
        now - lastApplyMs >= 4 ||
        typeof requestAnimationFrame !== 'function'
      ) {
        cancelPendingRaf()
        lastApplyMs = now
        applyHorizontalPosition(pendingClientX)
      } else if (pendingRafId === null) {
        pendingRafId = requestAnimationFrame(() => {
          pendingRafId = null
          if (!gestureActive || gestureLocked !== 'horizontal') return
          lastApplyMs = performance.now()
          applyHorizontalPosition(pendingClientX)
        })
      }
    }
  }

  function onPointerUp(): void {
    if (!gestureActive) return
    if (pendingRafId !== null && gestureLocked === 'horizontal') {
      cancelPendingRaf()
      applyHorizontalPosition(pendingClientX)
    }
    const wasHorizontal = gestureLocked === 'horizontal'
    const activeSide = gestureActiveSide
    const currentLeft = progress.peek()
    const currentRight = rightProgress.peek()
    const vx = gestureVelocityX

    cleanupGesture()
    isDragging.value = false

    if (!wasHorizontal || !activeSide) return

    suppressNextClick = true
    if (typeof window !== 'undefined') {
      if (suppressClickTimer !== null) window.clearTimeout(suppressClickTimer)
      suppressClickTimer = window.setTimeout(() => {
        suppressNextClick = false
        suppressClickTimer = null
      }, 240)
    }

    if (activeSide === 'right') {
      const shouldOpen =
        vx < -openVelocity ? true : vx > openVelocity ? false : currentRight >= snapThreshold
      const wasOpen = Boolean(getIsRightOpen())
      if (wasOpen !== shouldOpen) {
        options.setRightOpen?.(shouldOpen)
      } else {
        settleTo(shouldOpen ? -1 : 0)
      }
    } else {
      const shouldOpen =
        vx > openVelocity ? true : vx < -openVelocity ? false : currentLeft >= snapThreshold
      if (getIsOpen() !== shouldOpen) {
        options.setOpen(shouldOpen)
      } else {
        settleTo(shouldOpen ? 1 : 0)
      }
    }
  }

  function onClickCapture(ev: MouseEvent | unknown): void {
    if (!suppressNextClick) return
    const e = rawEvent<MouseEvent>(ev)
    suppressNextClick = false
    if (suppressClickTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(suppressClickTimer)
      suppressClickTimer = null
    }
    e.preventDefault()
    e.stopPropagation()
  }

  function dispose(): void {
    stopWatch()
    cleanupGesture()
    if (suppressClickTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(suppressClickTimer)
      suppressClickTimer = null
    }
  }

  return {
    progress,
    rightProgress,
    isDragging,
    velocity,
    animateTo: settleTo,
    onPointerDown,
    onClickCapture,
    dispose,
  }
}
