import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { VlIconButton, VlMotionOverlay } from '../primitives'
import { VlScrollArea, type VlScrollAreaHandle } from '../layout'
import { useBackHandler } from '../../hooks/useBackNavigation'
import { useLocale } from '../../hooks/useLocale'
import { vlRubberBand } from '../../styles/vlSpring'
import { prefersReducedMotion, useFocusMemory } from '../../styles/motion'

export interface VlSheetProps {
  open: boolean
  onClose?: () => void
  onOpenChange?: (open: boolean) => void
  onClosed?: () => void
  title?: string
  placement?: 'bottom' | 'left' | 'right'
  maxHeight?: string
  maxWidth?: string
  width?: string
  expandable?: boolean
  detent?: 'half' | 'full'
  onDetentChange?: (detent: 'half' | 'full') => void
  halfRatio?: number
  fullRatio?: number
  contained?: boolean
  closeOnBackdrop?: boolean
  accentTone?: 'primary' | 'secondary'
  backProgress?: number
  headerExtra?: ReactNode
  footer?: ReactNode
  children?: ReactNode
  className?: string
}

export function VlSheet({
  open,
  onClose,
  onOpenChange,
  onClosed,
  title = '',
  placement = 'bottom',
  maxHeight = '88dvh',
  maxWidth = '640px',
  width = '360px',
  expandable = false,
  detent = 'half',
  onDetentChange,
  halfRatio = 0.56,
  fullRatio = 0.9,
  contained = false,
  closeOnBackdrop = true,
  accentTone = 'primary',
  backProgress = 0,
  headerExtra,
  footer,
  children,
  className = '',
}: VlSheetProps) {
  const { messages } = useLocale()
  const focusMem = useFocusMemory()
  const isClient = typeof window !== 'undefined'

  const sheetRef = useRef<HTMLElement | null>(null)
  const scrollAreaRef = useRef<VlScrollAreaHandle | null>(null)

  const [isDragging, setIsDragging] = useState(false)
  const [dragOffsetX, setDragOffsetX] = useState(0)
  const [dragOffsetY, setDragOffsetY] = useState(0)
  const [internalDetent, setInternalDetent] = useState<'half' | 'full'>(detent)
  const [dragY, setDragY] = useState<number | null>(null)
  const [settledHalfSpacer, setSettledHalfSpacer] = useState(expandable && detent === 'half')
  const [hostViewportHeight, setHostViewportHeight] = useState(
    isClient ? window.innerHeight || 800 : 800,
  )

  const isDraggingRef = useRef(false)
  const dragOffsetXRef = useRef(0)
  const dragOffsetYRef = useRef(0)
  const dragYRef = useRef<number | null>(null)
  const internalDetentRef = useRef<'half' | 'full'>(detent)
  internalDetentRef.current = internalDetent

  const dragStartXRef = useRef(0)
  const dragStartYRef = useRef(0)
  const dragLastXRef = useRef(0)
  const dragLastYRef = useRef(0)
  const dragLastTimeRef = useRef(0)
  const dragVelocityXRef = useRef(0)
  const dragVelocityYRef = useRef(0)
  const dragStartYOffsetRef = useRef(0)
  const dragStartDetentRef = useRef<'half' | 'full'>('half')
  const bodyStartXRef = useRef(0)
  const bodyStartYRef = useRef(0)
  const bodyStartTimeRef = useRef(0)
  const bodyPullActiveRef = useRef(false)
  const bodyLockedInnerRef = useRef(false)
  const settleRafRef = useRef<number | null>(null)
  const moveRafRef = useRef<number | null>(null)
  const lastMoveApplyMsRef = useRef(0)
  const pendingClientXRef = useRef(0)
  const pendingClientYRef = useRef(0)
  const spacerTimerRef = useRef<number | null>(null)

  const isExpandableBottom = expandable && placement === 'bottom'
  const halfPx = Math.round(hostViewportHeight * halfRatio)
  const fullPx = Math.max(halfPx + 80, Math.round(hostViewportHeight * fullRatio))
  const halfOffsetY = Math.max(0, fullPx - halfPx)

  const detentOffsetY = useCallback(
    (d: 'half' | 'full') => (d === 'full' ? 0 : halfOffsetY),
    [halfOffsetY],
  )

  const cancelMoveRaf = useCallback(() => {
    if (moveRafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(moveRafRef.current)
      moveRafRef.current = null
    }
  }, [])

  const cancelSettleRaf = useCallback(() => {
    if (settleRafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(settleRafRef.current)
      settleRafRef.current = null
    }
  }, [])

  const cancelSpacerTimer = useCallback(() => {
    if (spacerTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(spacerTimerRef.current)
      spacerTimerRef.current = null
    }
  }, [])

  const syncViewportHeight = useCallback(() => {
    if (contained) {
      const hostEl = sheetRef.current?.parentElement
      if (hostEl && hostEl.clientHeight > 0) {
        setHostViewportHeight(hostEl.clientHeight)
        return
      }
    }
    if (typeof window !== 'undefined' && window.innerHeight > 0) {
      setHostViewportHeight(window.innerHeight)
    }
  }, [contained])

  const commitSpacerAfterSettle = useCallback(
    (next: 'half' | 'full') => {
      cancelSpacerTimer()
      if (!isExpandableBottom) return
      if (typeof window !== 'undefined') {
        spacerTimerRef.current = window.setTimeout(() => {
          spacerTimerRef.current = null
          setSettledHalfSpacer(internalDetentRef.current === 'half')
        }, 390)
      } else {
        setSettledHalfSpacer(next === 'half')
      }
    },
    [cancelSpacerTimer, isExpandableBottom],
  )

  const setDetent = useCallback(
    (next: 'half' | 'full') => {
      if (internalDetentRef.current !== next) {
        internalDetentRef.current = next
        setInternalDetent(next)
        onDetentChange?.(next)
      }
      if (isExpandableBottom) commitSpacerAfterSettle(next)
    },
    [commitSpacerAfterSettle, isExpandableBottom, onDetentChange],
  )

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
    250,
  )

  useEffect(() => {
    const prev = internalDetentRef.current
    setInternalDetent(detent)
    internalDetentRef.current = detent
    if (prev !== detent && open && isExpandableBottom) {
      commitSpacerAfterSettle(detent)
    } else if (!open) {
      setSettledHalfSpacer(expandable && detent === 'half')
    }
  }, [detent, open, expandable, isExpandableBottom, commitSpacerAfterSettle])

  const prevOpenRef = useRef(open)
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      focusMem.capture()
      syncViewportHeight()
      cancelSettleRaf()
      cancelSpacerTimer()
      setInternalDetent(detent)
      internalDetentRef.current = detent
      setSettledHalfSpacer(expandable && detent === 'half')
      setDragY(null)
      dragYRef.current = null
      setIsDragging(false)
      isDraggingRef.current = false
      setDragOffsetX(0)
      dragOffsetXRef.current = 0
      setDragOffsetY(0)
      dragOffsetYRef.current = 0
      requestAnimationFrame(() => sheetRef.current?.focus({ preventScroll: true }))
    } else if (!open && prevOpenRef.current) {
      focusMem.restore()
      onClosed?.()
    }
    prevOpenRef.current = open
  }, [open, detent, expandable, focusMem, syncViewportHeight, cancelSettleRaf, cancelSpacerTimer, onClosed])

  useEffect(() => {
    if (!isClient) return
    const onKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) close()
    }
    window.addEventListener('keydown', onKeydown)
    window.addEventListener('resize', syncViewportHeight, { passive: true })
    return () => {
      window.removeEventListener('keydown', onKeydown)
      window.removeEventListener('resize', syncViewportHeight)
    }
  }, [isClient, open, close, syncViewportHeight])

  const releaseWithSmoothTransition = useCallback(() => {
    isDraggingRef.current = false
    setIsDragging(false)
    cancelSettleRaf()
    if (typeof requestAnimationFrame === 'function') {
      settleRafRef.current = requestAnimationFrame(() => {
        settleRafRef.current = null
        dragYRef.current = null
        setDragY(null)
        dragOffsetXRef.current = 0
        setDragOffsetX(0)
        dragOffsetYRef.current = 0
        setDragOffsetY(0)
      })
    } else {
      dragYRef.current = null
      setDragY(null)
      dragOffsetXRef.current = 0
      setDragOffsetX(0)
      dragOffsetYRef.current = 0
      setDragOffsetY(0)
    }
  }, [cancelSettleRaf])

  const applyExpandableVerticalDrag = useCallback((dy: number) => {
    const rawY = dragStartYOffsetRef.current + dy
    const nextY = rawY < 0 ? Math.round(vlRubberBand(rawY, 36)) : Math.round(rawY)
    dragYRef.current = nextY
    setDragY(nextY)
    dragOffsetYRef.current = 0
    setDragOffsetY(0)
  }, [])

  const settleExpandableVerticalDrag = useCallback(() => {
    const curY = dragYRef.current ?? dragStartYOffsetRef.current
    const downPastHalf = Math.max(0, curY - halfOffsetY)

    if (
      downPastHalf > 0 &&
      (dragVelocityYRef.current > 0.42 || downPastHalf > Math.min(140, halfPx * 0.24))
    ) {
      isDraggingRef.current = false
      setIsDragging(false)
      dragYRef.current = null
      setDragY(null)
      close()
      return
    }

    let nextDetent: 'half' | 'full'
    if (
      dragStartDetentRef.current === 'full' &&
      downPastHalf === 0 &&
      dragVelocityYRef.current > 0.7 &&
      curY > halfOffsetY - 40
    ) {
      nextDetent = 'half'
    } else if (dragVelocityYRef.current < -0.35) {
      nextDetent = 'full'
    } else if (dragVelocityYRef.current > 0.35) {
      nextDetent = 'half'
    } else if (
      dragStartDetentRef.current === 'half' &&
      halfOffsetY - curY > Math.min(72, halfOffsetY * 0.28) &&
      dragVelocityYRef.current <= 0.1
    ) {
      nextDetent = 'full'
    } else {
      nextDetent = curY <= halfOffsetY / 2 ? 'full' : 'half'
    }

    setDetent(nextDetent)
    releaseWithSmoothTransition()
  }, [close, halfOffsetY, halfPx, releaseWithSmoothTransition, setDetent])

  const finalizeNonExpandableDrag = useCallback(() => {
    const sheetH = sheetRef.current?.offsetHeight || 420
    const sheetW = sheetRef.current?.offsetWidth || 360
    let shouldDismiss = false
    if (placement === 'bottom') {
      shouldDismiss =
        dragVelocityYRef.current > 0.42 || dragOffsetYRef.current > Math.min(160, sheetH * 0.26)
    } else if (placement === 'left') {
      shouldDismiss =
        dragVelocityXRef.current < -0.42 ||
        Math.abs(dragOffsetXRef.current) > Math.min(160, sheetW * 0.3)
    } else {
      shouldDismiss =
        dragVelocityXRef.current > 0.42 || dragOffsetXRef.current > Math.min(160, sheetW * 0.3)
    }
    if (shouldDismiss) {
      isDraggingRef.current = false
      setIsDragging(false)
      close()
      return
    }
    releaseWithSmoothTransition()
  }, [close, placement, releaseWithSmoothTransition])

  const applyHandleMove = useCallback(
    (clientX: number, clientY: number) => {
      if (placement === 'bottom') {
        const rawDy = clientY - dragStartYRef.current
        if (isExpandableBottom) applyExpandableVerticalDrag(rawDy)
        else {
          const next = Math.max(0, rawDy)
          dragOffsetYRef.current = next
          setDragOffsetY(next)
        }
      } else if (placement === 'left') {
        const next = Math.min(0, clientX - dragStartXRef.current)
        dragOffsetXRef.current = next
        setDragOffsetX(next)
      } else {
        const next = Math.max(0, clientX - dragStartXRef.current)
        dragOffsetXRef.current = next
        setDragOffsetX(next)
      }
    },
    [applyExpandableVerticalDrag, isExpandableBottom, placement],
  )

  const handleDragRef = useRef<{ move: (e: PointerEvent) => void; up: () => void } | null>(null)

  const cleanupDrag = useCallback(() => {
    if (!isClient || !handleDragRef.current) return
    window.removeEventListener('pointermove', handleDragRef.current.move)
    window.removeEventListener('pointerup', handleDragRef.current.up)
    window.removeEventListener('pointercancel', handleDragRef.current.up)
  }, [isClient])

  handleDragRef.current = {
    move: (e: PointerEvent) => {
      if (!isDraggingRef.current) return
      if (e.cancelable) e.preventDefault()
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
      const dt = Math.max(1, now - dragLastTimeRef.current)
      if (placement === 'bottom') {
        dragVelocityYRef.current = (e.clientY - dragLastYRef.current) / dt
      } else {
        dragVelocityXRef.current = (e.clientX - dragLastXRef.current) / dt
      }
      dragLastXRef.current = e.clientX
      dragLastYRef.current = e.clientY
      dragLastTimeRef.current = now

      pendingClientXRef.current = e.clientX
      pendingClientYRef.current = e.clientY
      if (
        !e.isTrusted ||
        lastMoveApplyMsRef.current === 0 ||
        now - lastMoveApplyMsRef.current >= 4 ||
        typeof requestAnimationFrame !== 'function'
      ) {
        cancelMoveRaf()
        lastMoveApplyMsRef.current = now
        applyHandleMove(e.clientX, e.clientY)
      } else if (moveRafRef.current === null) {
        moveRafRef.current = requestAnimationFrame(() => {
          moveRafRef.current = null
          if (!isDraggingRef.current) return
          lastMoveApplyMsRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now()
          applyHandleMove(pendingClientXRef.current, pendingClientYRef.current)
        })
      }
    },
    up: () => {
      if (!isDraggingRef.current) return
      if (moveRafRef.current !== null) {
        cancelMoveRaf()
        applyHandleMove(pendingClientXRef.current, pendingClientYRef.current)
      }
      cleanupDrag()
      if (isExpandableBottom) settleExpandableVerticalDrag()
      else finalizeNonExpandableDrag()
    },
  }

  useEffect(
    () => () => {
      cancelMoveRaf()
      cancelSettleRaf()
      cancelSpacerTimer()
      cleanupDrag()
    },
    [cancelMoveRaf, cancelSettleRaf, cancelSpacerTimer, cleanupDrag],
  )

  const onHandlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !isClient) return
    cancelMoveRaf()
    cancelSettleRaf()
    cancelSpacerTimer()
    syncViewportHeight()
    isDraggingRef.current = true
    setIsDragging(true)
    lastMoveApplyMsRef.current = 0
    dragStartXRef.current = e.clientX
    dragStartYRef.current = e.clientY
    dragLastXRef.current = e.clientX
    dragLastYRef.current = e.clientY
    dragLastTimeRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now()
    dragVelocityXRef.current = 0
    dragVelocityYRef.current = 0
    dragOffsetXRef.current = 0
    setDragOffsetX(0)
    dragOffsetYRef.current = 0
    setDragOffsetY(0)
    dragStartDetentRef.current = internalDetentRef.current
    dragStartYOffsetRef.current = detentOffsetY(internalDetentRef.current)
    if (isExpandableBottom) {
      dragYRef.current = dragStartYOffsetRef.current
      setDragY(dragStartYOffsetRef.current)
    }

    if (handleDragRef.current) {
      window.addEventListener('pointermove', handleDragRef.current.move, { passive: false })
      window.addEventListener('pointerup', handleDragRef.current.up)
      window.addEventListener('pointercancel', handleDragRef.current.up)
    }
  }

  const onBodyTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (placement !== 'bottom' || e.touches.length !== 1) return
    const target = e.target as HTMLElement | null
    if (
      target?.closest(
        'input, textarea, select, [data-no-sheet-drag], .vl-slider, .vl-clock-svg, .vl-calendar',
      )
    ) {
      bodyLockedInnerRef.current = true
      return
    }
    const t = e.touches[0]!
    bodyStartXRef.current = t.clientX
    bodyStartYRef.current = t.clientY
    bodyStartTimeRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now()
    bodyPullActiveRef.current = false
    bodyLockedInnerRef.current = false
  }

  const onBodyTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (placement !== 'bottom' || e.touches.length !== 1 || bodyLockedInnerRef.current) return
    const t = e.touches[0]!
    const dx = t.clientX - bodyStartXRef.current
    const dy = t.clientY - bodyStartYRef.current

    if (!bodyPullActiveRef.current) {
      if (Math.hypot(dx, dy) < 8) return
      if (Math.abs(dx) > Math.abs(dy)) {
        bodyLockedInnerRef.current = true
        return
      }
      const vp = scrollAreaRef.current?.getViewport()
      const target = e.target as HTMLElement | null
      const innerVp = target?.closest('.csa-viewport') as HTMLElement | null
      const canScrollInnerUp =
        !!innerVp &&
        innerVp !== vp &&
        innerVp.scrollHeight > innerVp.clientHeight + 2 &&
        innerVp.scrollTop > 1
      const canScrollInnerDown =
        !!innerVp &&
        innerVp !== vp &&
        innerVp.scrollHeight > innerVp.clientHeight + 2 &&
        innerVp.scrollTop + innerVp.clientHeight < innerVp.scrollHeight - 2
      const atTop = (!vp || vp.scrollTop <= 1) && !canScrollInnerUp
      const atBottom =
        (!vp || vp.scrollTop + vp.clientHeight >= vp.scrollHeight - 2) && !canScrollInnerDown

      const canPullDown = dy > 0 && atTop
      const canPullUp = dy < 0 && atBottom && expandable && internalDetentRef.current === 'half'

      if (canPullDown || canPullUp) {
        cancelSettleRaf()
        cancelSpacerTimer()
        syncViewportHeight()
        bodyPullActiveRef.current = true
        isDraggingRef.current = true
        setIsDragging(true)
        dragStartYRef.current = bodyStartYRef.current + Math.sign(dy) * Math.min(8, Math.abs(dy))
        dragLastYRef.current = t.clientY
        dragLastTimeRef.current = bodyStartTimeRef.current
        dragVelocityYRef.current = 0
        dragOffsetYRef.current = 0
        setDragOffsetY(0)
        dragStartDetentRef.current = internalDetentRef.current
        dragStartYOffsetRef.current = detentOffsetY(internalDetentRef.current)
        if (isExpandableBottom) {
          dragYRef.current = dragStartYOffsetRef.current
          setDragY(dragStartYOffsetRef.current)
        }
      } else {
        bodyLockedInnerRef.current = true
        return
      }
    }

    if (e.cancelable) e.preventDefault()
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const dt = Math.max(1, now - dragLastTimeRef.current)
    dragVelocityYRef.current = (t.clientY - dragLastYRef.current) / dt
    dragLastYRef.current = t.clientY
    dragLastTimeRef.current = now
    const rawDy = t.clientY - dragStartYRef.current
    if (isExpandableBottom) applyExpandableVerticalDrag(rawDy)
    else {
      const next = Math.max(0, rawDy)
      dragOffsetYRef.current = next
      setDragOffsetY(next)
    }
  }

  const onBodyTouchEnd = () => {
    if (!bodyPullActiveRef.current) {
      bodyLockedInnerRef.current = false
      return
    }
    bodyPullActiveRef.current = false
    bodyLockedInnerRef.current = false
    if (isExpandableBottom) settleExpandableVerticalDrag()
    else finalizeNonExpandableDrag()
  }

  if (!open) return null

  const currentExpandableY = !isExpandableBottom
    ? 0
    : dragY !== null && (isDragging || settleRafRef.current !== null)
      ? dragY
      : detentOffsetY(internalDetent)

  const bp = Math.max(0, Math.min(1, backProgress))
  const reduced = prefersReducedMotion()
  const sheetDynamicStyle: CSSProperties = {}

  if (placement === 'bottom') {
    const bpY = !reduced && bp > 0 ? Math.round(bp * 28) : 0
    const bpScale = !reduced && bp > 0 ? 1 - bp * 0.04 : 1
    if (expandable) {
      sheetDynamicStyle.height = `${fullPx}px`
      sheetDynamicStyle.maxHeight = `${fullPx}px`
      const y = Math.round(currentExpandableY) + bpY
      sheetDynamicStyle.transform =
        bpScale < 1 ? `translate3d(0, ${y}px, 0) scale(${bpScale.toFixed(4)})` : `translate3d(0, ${y}px, 0)`
      if (isDragging || bp > 0) sheetDynamicStyle.transition = 'none'
    } else {
      sheetDynamicStyle.maxHeight = maxHeight
      if (dragOffsetY > 0 && (isDragging || settleRafRef.current !== null)) {
        sheetDynamicStyle.transform = `translate3d(0, ${dragOffsetY}px, 0)`
        if (isDragging) sheetDynamicStyle.transition = 'none'
      } else if (bp > 0 && !reduced) {
        sheetDynamicStyle.transform = `translate3d(0, ${bpY}px, 0) scale(${bpScale.toFixed(4)})`
        sheetDynamicStyle.transition = 'none'
      }
    }
    ;(sheetDynamicStyle as Record<string, string>)['--vl-sheet-max-w'] = maxWidth
  } else {
    sheetDynamicStyle.width = width
    const sign = placement === 'left' ? -1 : 1
    if (dragOffsetX !== 0 && (isDragging || settleRafRef.current !== null)) {
      sheetDynamicStyle.transform = `translate3d(${dragOffsetX}px, 0, 0)`
      if (isDragging) sheetDynamicStyle.transition = 'none'
    } else if (bp > 0 && !reduced) {
      sheetDynamicStyle.transform = `translate3d(${Math.round(sign * bp * 32)}px, 0, 0) scale(${(1 - bp * 0.03).toFixed(4)})`
      sheetDynamicStyle.transition = 'none'
    }
  }

  let backdropDragStyle: CSSProperties | undefined
  if (!isDragging) {
    if (bp > 0) backdropDragStyle = { opacity: Math.max(0.05, 1 - bp * 0.65), transition: 'none' }
  } else if (isExpandableBottom) {
    const downPastHalf = Math.max(0, currentExpandableY - halfOffsetY)
    if (downPastHalf > 0) {
      backdropDragStyle = {
        opacity: Math.max(0.05, 1 - downPastHalf / Math.max(1, halfPx)),
        transition: 'none',
      }
    }
  } else {
    const dim =
      placement === 'bottom'
        ? sheetRef.current?.offsetHeight || 420
        : sheetRef.current?.offsetWidth || 360
    const offset = placement === 'bottom' ? dragOffsetY : Math.abs(dragOffsetX)
    if (offset > 0) {
      backdropDragStyle = {
        opacity: Math.max(0.05, 1 - offset / Math.max(1, dim)),
        transition: 'none',
      }
    }
  }

  const sheetBodyStyle: CSSProperties | undefined =
    isExpandableBottom && settledHalfSpacer
      ? { paddingBottom: `${24 + halfOffsetY}px` }
      : undefined

  const footerDynamicStyle: CSSProperties | undefined = isExpandableBottom
    ? {
        transform: `translate3d(0, ${Math.round(-currentExpandableY)}px, 0)`,
        ...(isDragging ? { transition: 'none' } : {}),
      }
    : undefined

  const toggleDetent = () => {
    cancelSettleRaf()
    dragYRef.current = null
    setDragY(null)
    dragOffsetYRef.current = 0
    setDragOffsetY(0)
    setDetent(internalDetent === 'full' ? 'half' : 'full')
  }

  const content = (
    <>
      <div
        className={`vl-sheet-backdrop shape-rect${contained ? ' contained' : ''}`}
        style={backdropDragStyle}
        onClick={() => closeOnBackdrop && close()}
      />
      <section
        ref={sheetRef}
        tabIndex={-1}
        className={`vl-sheet shape-rect place-${placement} t-${accentTone}${contained ? ' contained' : ''}${expandable ? ' expandable' : ''}${isDragging ? ' dragging' : ''} ${className}`.trim()}
        style={sheetDynamicStyle}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <VlMotionOverlay className="vl-sheet-overlay">
          <div className="vl-sheet-head shape-rect" onPointerDown={onHandlePointerDown}>
            {placement === 'bottom' && (
              <div className="vl-sheet-handle-row">
                <span className={`vl-sheet-handle shape-pill${isDragging ? ' active' : ''}`} />
              </div>
            )}

            <div className="vl-sheet-title-row">
              <div className="vl-sheet-title-left">
                <span className="vl-sheet-accent shape-rect" />
                <h2 className="vl-sheet-title">{title}</h2>
              </div>

              <div className="vl-sheet-title-right">
                {headerExtra}
                {expandable && placement === 'bottom' && (
                  <button
                    type="button"
                    className={`vl-sheet-detent-btn shape-pill${internalDetent === 'full' ? ' active' : ''}`}
                    aria-label={
                      internalDetent === 'full'
                        ? messages.sheet.toHalfAria
                        : messages.sheet.toFullAria
                    }
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={toggleDetent}
                  >
                    {internalDetent === 'full'
                      ? messages.sheet.halfLabel
                      : messages.sheet.fullLabel}
                  </button>
                )}
                <VlIconButton
                  icon="close"
                  size="sm"
                  morphOnHover
                  title={messages.common.close}
                  aria-label={messages.common.close}
                  className="vl-sheet-close-btn"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={close}
                />
              </div>
            </div>
          </div>

          <div
            className="vl-sheet-scroll-wrap"
            onTouchStart={onBodyTouchStart}
            onTouchMove={onBodyTouchMove}
            onTouchEnd={onBodyTouchEnd}
            onTouchCancel={onBodyTouchEnd}
          >
            <VlScrollArea ref={scrollAreaRef} className="vl-sheet-scroll">
              <div className="vl-sheet-body" style={sheetBodyStyle}>
                {children}
              </div>
            </VlScrollArea>
          </div>

          {footer && (
            <footer className="vl-sheet-footer shape-rect" style={footerDynamicStyle}>
              {footer}
            </footer>
          )}
        </VlMotionOverlay>
      </section>
    </>
  )

  if (!contained && isClient && typeof document !== 'undefined') {
    return createPortal(content, document.body)
  }
  return content
}
