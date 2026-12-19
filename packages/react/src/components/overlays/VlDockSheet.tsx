import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlButton, VlMotionOverlay } from '../primitives'
import { VlScrollArea, type VlScrollAreaHandle } from '../layout'
import { VlBottomDock, type BottomDockItem } from '../navigation/VlBottomDock'
import { useBackHandler } from '../../hooks/useBackNavigation'
import { useLocale } from '../../hooks/useLocale'
import { useFocusMemory } from '../../styles/motion'
import { vlRubberBand } from '../../styles/vlSpring'
import {
  useDockStyle,
  vlConcentricFloatingTopRadius,
  type VlDockStyle,
} from './vlDockSheetMetrics'

export type DockSheetDetent = 'docked' | 'half' | 'full'

export interface DockSheetMorphState {
  detent: DockSheetDetent
  height: number
  expandRatio: number
  morphFactor: number
  inset: number
  radius: number
  isDragging: boolean
}

const NAV_FRAME_PAD = 6

export interface VlDockSheetProps {
  detent?: DockSheetDetent
  onDetentChange?: (detent: DockSheetDetent) => void
  dockHeight?: number
  peekHeight?: number
  navHeight?: number
  dockMargin?: number
  halfRatio?: number
  fullRatio?: number
  floating?: boolean
  dockStyle?: VlDockStyle
  contained?: boolean
  title?: string
  badge?: string
  icon?: IconName
  ariaLabel?: string
  navItems?: BottomDockItem[]
  activeNav?: string
  onActiveNavChange?: (id: string) => void
  onNavSelect?: (id: string) => void
  onMorphState?: (state: DockSheetMorphState) => void
  onProgress?: (expandProgress: number) => void
  dockLeft?: ReactNode
  /** Alias for `dockLeft` */
  header?: ReactNode
  dockRight?: ReactNode
  children?: ReactNode
  className?: string
}

export function VlDockSheet({
  detent = 'docked',
  onDetentChange,
  dockHeight = 58,
  peekHeight = 46,
  navHeight,
  dockMargin = 12,
  halfRatio = 0.58,
  fullRatio = 0.88,
  floating,
  dockStyle,
  contained = false,
  title,
  badge,
  icon = 'comment',
  ariaLabel,
  navItems,
  activeNav,
  onActiveNavChange,
  onNavSelect,
  onMorphState,
  onProgress,
  dockLeft,
  header,
  dockRight,
  children,
  className = '',
}: VlDockSheetProps) {
  const { messages } = useLocale()
  const scopedDockStyle = useDockStyle('floating')
  const isFloating =
    dockStyle !== undefined
      ? dockStyle === 'floating'
      : floating !== undefined
        ? floating
        : scopedDockStyle === 'floating'

  const focusMem = useFocusMemory()
  const sheetRef = useRef<HTMLElement | null>(null)
  const scrollAreaRef = useRef<VlScrollAreaHandle | null>(null)

  const [hostHeight, setHostHeight] = useState(760)
  const [hostWidth, setHostWidth] = useState(390)
  const [isDragging, setIsDragging] = useState(false)
  const [navPressed, setNavPressed] = useState(false)
  const [navFollow, setNavFollow] = useState({ x: 0, y: 0, dragging: false })
  const [dragHeight, setDragHeight] = useState<number | null>(null)

  const isDraggingRef = useRef(false)
  const dragHeightRef = useRef<number | null>(null)
  const startYRef = useRef(0)
  const startHeightRef = useRef(dockHeight)
  const lastYRef = useRef(0)
  const lastTimeRef = useRef(0)
  const velocityYRef = useRef(0)
  const movedBeyondTapRef = useRef(false)
  const bodyStartXRef = useRef(0)
  const bodyStartYRef = useRef(0)
  const bodyStartTimeRef = useRef(0)
  const bodyPullActiveRef = useRef(false)
  const bodyLockedInnerRef = useRef(false)
  const moveRafRef = useRef<number | null>(null)
  const settleRafRef = useRef<number | null>(null)
  const lastMoveApplyMsRef = useRef(0)
  const pendingDragHeightRef = useRef(0)
  const detentRef = useRef(detent)
  detentRef.current = detent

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

  const hasNav = Boolean(navItems && navItems.length > 0)

  const effectiveNavHeight = useMemo(() => {
    if (typeof navHeight === 'number' && navHeight > 0) return navHeight
    if (!isFloating) return 60
    return Math.round(Math.min(66, Math.max(58, hostWidth * 0.152)))
  }, [navHeight, isFloating, hostWidth])

  const effectiveDockedHeight = useMemo(() => {
    if (!hasNav) return dockHeight
    return isFloating
      ? peekHeight + effectiveNavHeight + NAV_FRAME_PAD + 2
      : peekHeight + effectiveNavHeight + 1
  }, [hasNav, dockHeight, isFloating, peekHeight, effectiveNavHeight])

  const dockRadius = useMemo(() => {
    if (!isFloating) return 0
    return hasNav ? Math.round(effectiveNavHeight / 2 + NAV_FRAME_PAD + 1) : dockHeight / 2
  }, [isFloating, hasNav, effectiveNavHeight, dockHeight])

  const expandedFloatingTopRadius = vlConcentricFloatingTopRadius()

  const measureHost = useCallback(() => {
    const parent = sheetRef.current?.parentElement
    if (parent && parent.clientHeight > 0) {
      setHostHeight(parent.clientHeight)
      if (parent.clientWidth > 0) setHostWidth(parent.clientWidth)
    } else if (typeof window !== 'undefined') {
      setHostHeight(Math.max(360, window.innerHeight - 50))
      setHostWidth(window.innerWidth || 390)
    }
  }, [])

  const fullSheetHeight = Math.max(effectiveDockedHeight + 180, Math.round(hostHeight * fullRatio))
  const halfSheetHeight = Math.max(effectiveDockedHeight + 120, Math.round(hostHeight * halfRatio))

  const getDetentHeight = useCallback(
    (d: DockSheetDetent): number => {
      if (d === 'docked') return effectiveDockedHeight
      if (d === 'half') return halfSheetHeight
      return fullSheetHeight
    },
    [effectiveDockedHeight, halfSheetHeight, fullSheetHeight],
  )

  const currentHeight = isDragging && dragHeight !== null ? dragHeight : getDetentHeight(detent)
  const span = Math.max(1, fullSheetHeight - effectiveDockedHeight)
  const expandRatio = Math.max(0, Math.min(1, (currentHeight - effectiveDockedHeight) / span))
  const morphFactor = Math.max(0, Math.min(1, expandRatio / 0.35))
  const isExpanded = detent !== 'docked'

  const dockedTargetWidth = isFloating
    ? Math.min(380, Math.max(220, hostWidth - Math.max(dockMargin, 20) * 2))
    : hostWidth
  const dockedInsetX = isFloating ? Math.max(dockMargin, (hostWidth - dockedTargetWidth) / 2) : 0

  const computedInset = isFloating ? Math.round((1 - morphFactor) * dockedInsetX * 10) / 10 : 0
  const computedBottom = isFloating ? Math.round((1 - morphFactor) * dockMargin * 10) / 10 : 0
  const computedTopRadius = isFloating
    ? Math.round(((1 - morphFactor) * dockRadius + morphFactor * expandedFloatingTopRadius) * 10) / 10
    : 0
  const computedBottomRadius = isFloating ? Math.round((1 - morphFactor) * dockRadius * 10) / 10 : 0
  const computedRadius = computedTopRadius

  const prevExpandedRef = useRef(isExpanded)
  useEffect(() => {
    if (isExpanded && !prevExpandedRef.current) focusMem.capture()
    else if (!isExpanded && prevExpandedRef.current) focusMem.restore()
    prevExpandedRef.current = isExpanded
  }, [isExpanded, focusMem])

  useEffect(() => {
    const ratio = Math.round(expandRatio * 1000) / 1000
    onProgress?.(ratio)
    onMorphState?.({
      detent,
      height: Math.round(currentHeight),
      expandRatio: ratio,
      morphFactor: Math.round(morphFactor * 1000) / 1000,
      inset: computedInset,
      radius: computedRadius,
      isDragging,
    })
  }, [
    detent,
    currentHeight,
    expandRatio,
    morphFactor,
    computedInset,
    computedRadius,
    isDragging,
    onProgress,
    onMorphState,
  ])

  const setDetent = useCallback(
    (next: DockSheetDetent) => {
      onDetentChange?.(next)
    },
    [onDetentChange],
  )

  useBackHandler(
    !contained && detent !== 'docked',
    () => {
      setDetent('docked')
      return true
    },
    200,
  )

  const clampHeightWithRubberBand = useCallback(
    (val: number): number => {
      if (val < effectiveDockedHeight) {
        return effectiveDockedHeight + vlRubberBand(val - effectiveDockedHeight, 28, 0.55)
      }
      if (val > fullSheetHeight) {
        return fullSheetHeight + vlRubberBand(val - fullSheetHeight, 32, 0.55)
      }
      return val
    },
    [effectiveDockedHeight, fullSheetHeight],
  )

  const releaseDragHeightSmoothly = useCallback(() => {
    cancelSettleRaf()
    if (typeof requestAnimationFrame === 'function') {
      settleRafRef.current = requestAnimationFrame(() => {
        settleRafRef.current = null
        dragHeightRef.current = null
        setDragHeight(null)
      })
    } else {
      dragHeightRef.current = null
      setDragHeight(null)
    }
  }, [cancelSettleRaf])

  const pointerHandlersRef = useRef<{
    move: (e: PointerEvent) => void
    up: () => void
  } | null>(null)

  const cleanupListeners = useCallback(() => {
    if (typeof window === 'undefined' || !pointerHandlersRef.current) return
    window.removeEventListener('pointermove', pointerHandlersRef.current.move)
    window.removeEventListener('pointerup', pointerHandlersRef.current.up)
    window.removeEventListener('pointercancel', pointerHandlersRef.current.up)
  }, [])

  const finishDrag = useCallback(() => {
    if (!isDraggingRef.current) return
    if (moveRafRef.current !== null) {
      cancelMoveRaf()
      dragHeightRef.current = pendingDragHeightRef.current
      setDragHeight(pendingDragHeightRef.current)
    }
    const finalH = dragHeightRef.current ?? startHeightRef.current
    isDraggingRef.current = false
    setIsDragging(false)
    cleanupListeners()

    if (!movedBeyondTapRef.current) {
      dragHeightRef.current = null
      setDragHeight(null)
      return
    }

    const curDetent = detentRef.current
    let nextDetent: DockSheetDetent = curDetent
    if (velocityYRef.current < -0.35) {
      nextDetent = curDetent === 'docked' ? 'half' : 'full'
    } else if (velocityYRef.current > 0.38) {
      nextDetent = curDetent === 'full' ? 'half' : 'docked'
    } else {
      const deltaFromStart = finalH - startHeightRef.current
      const halfFullSpan = Math.max(80, fullSheetHeight - halfSheetHeight)
      if (curDetent === 'half' && deltaFromStart > Math.min(72, halfFullSpan * 0.28)) {
        nextDetent = 'full'
      } else {
        const candidates: { detent: DockSheetDetent; dist: number }[] = [
          { detent: 'full', dist: Math.abs(finalH - fullSheetHeight) },
          { detent: 'half', dist: Math.abs(finalH - halfSheetHeight) },
          { detent: 'docked', dist: Math.abs(finalH - effectiveDockedHeight) },
        ]
        candidates.sort((a, b) => a.dist - b.dist)
        if (candidates[0]) nextDetent = candidates[0].detent
      }
    }

    setDetent(nextDetent)
    releaseDragHeightSmoothly()
  }, [
    cancelMoveRaf,
    cleanupListeners,
    effectiveDockedHeight,
    fullSheetHeight,
    halfSheetHeight,
    releaseDragHeightSmoothly,
    setDetent,
  ])

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      if (!isDraggingRef.current) return
      const dy = e.clientY - startYRef.current
      if (Math.abs(dy) > 3) movedBeyondTapRef.current = true
      if (e.cancelable) e.preventDefault()

      const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
      const dt = Math.max(1, now - lastTimeRef.current)
      velocityYRef.current = (e.clientY - lastYRef.current) / dt
      lastYRef.current = e.clientY
      lastTimeRef.current = now

      pendingDragHeightRef.current = clampHeightWithRubberBand(startHeightRef.current - dy)
      if (
        !e.isTrusted ||
        lastMoveApplyMsRef.current === 0 ||
        now - lastMoveApplyMsRef.current >= 4 ||
        typeof requestAnimationFrame !== 'function'
      ) {
        cancelMoveRaf()
        lastMoveApplyMsRef.current = now
        dragHeightRef.current = pendingDragHeightRef.current
        setDragHeight(pendingDragHeightRef.current)
      } else if (moveRafRef.current === null) {
        moveRafRef.current = requestAnimationFrame(() => {
          moveRafRef.current = null
          if (!isDraggingRef.current) return
          lastMoveApplyMsRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now()
          dragHeightRef.current = pendingDragHeightRef.current
          setDragHeight(pendingDragHeightRef.current)
        })
      }
    },
    [cancelMoveRaf, clampHeightWithRubberBand],
  )

  pointerHandlersRef.current = {
    move: handlePointerMove,
    up: finishDrag,
  }

  const onHandlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || typeof window === 'undefined') return
    cancelMoveRaf()
    cancelSettleRaf()
    measureHost()
    isDraggingRef.current = true
    setIsDragging(true)
    movedBeyondTapRef.current = false
    lastMoveApplyMsRef.current = 0
    startYRef.current = e.clientY
    lastYRef.current = e.clientY
    lastTimeRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now()
    velocityYRef.current = 0
    const startH = getDetentHeight(detent)
    startHeightRef.current = startH
    dragHeightRef.current = startH
    setDragHeight(startH)

    e.currentTarget.setPointerCapture?.(e.pointerId)

    if (pointerHandlersRef.current) {
      window.addEventListener('pointermove', pointerHandlersRef.current.move, { passive: false })
      window.addEventListener('pointerup', pointerHandlersRef.current.up)
      window.addEventListener('pointercancel', pointerHandlersRef.current.up)
    }
  }

  const onBodyTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (detent === 'docked' || e.touches.length !== 1) return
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
    if (detent === 'docked' || e.touches.length !== 1 || bodyLockedInnerRef.current) return
    const t = e.touches[0]!
    const dx = t.clientX - bodyStartXRef.current
    const dy = t.clientY - bodyStartYRef.current

    if (!bodyPullActiveRef.current) {
      if (Math.hypot(dx, dy) < 6) return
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
      const canPullUp = dy < 0 && atBottom && detent !== 'full'

      if (canPullDown || canPullUp) {
        bodyPullActiveRef.current = true
        measureHost()
        isDraggingRef.current = true
        setIsDragging(true)
        movedBeyondTapRef.current = true
        const engagedY = bodyStartYRef.current + Math.sign(dy) * Math.min(6, Math.abs(dy))
        startYRef.current = engagedY
        lastYRef.current = t.clientY
        lastTimeRef.current = bodyStartTimeRef.current
        velocityYRef.current = 0
        const startH = getDetentHeight(detent)
        startHeightRef.current = startH
        const nextH = clampHeightWithRubberBand(startH - (t.clientY - engagedY))
        dragHeightRef.current = nextH
        setDragHeight(nextH)
      } else {
        bodyLockedInnerRef.current = true
        return
      }
    }

    if (e.cancelable) e.preventDefault()
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const dt = Math.max(1, now - lastTimeRef.current)
    velocityYRef.current = (t.clientY - lastYRef.current) / dt
    lastYRef.current = t.clientY
    lastTimeRef.current = now
    const nextH = clampHeightWithRubberBand(startHeightRef.current - (t.clientY - startYRef.current))
    dragHeightRef.current = nextH
    setDragHeight(nextH)
  }

  const onBodyTouchEnd = () => {
    if (!bodyPullActiveRef.current) {
      bodyLockedInnerRef.current = false
      return
    }
    bodyPullActiveRef.current = false
    bodyLockedInnerRef.current = false
    finishDrag()
  }

  useEffect(() => {
    measureHost()
    const parent = sheetRef.current?.parentElement
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined' && parent) {
      ro = new ResizeObserver(measureHost)
      ro.observe(parent)
    }
    return () => {
      cancelMoveRaf()
      cancelSettleRaf()
      ro?.disconnect()
      cleanupListeners()
    }
  }, [cancelMoveRaf, cancelSettleRaf, cleanupListeners, measureHost])

  const safeFactor = isFloating ? morphFactor : 1
  const bottomSafeFactor = isFloating ? 1 - morphFactor : 0
  const heightPx = Math.round(currentHeight)
  const borderRadiusStr = isFloating
    ? computedBottomRadius === computedTopRadius
      ? `${computedTopRadius}px`
      : `${computedTopRadius}px ${computedTopRadius}px ${computedBottomRadius}px ${computedBottomRadius}px`
    : '0px'
  const applyFollow =
    hasNav &&
    isFloating &&
    !isExpanded &&
    !isDragging &&
    (navPressed || navFollow.dragging || navFollow.x !== 0 || navFollow.y !== 0)
  const dockScale = navPressed || navFollow.dragging ? 1.03 : 1
  const followTransform = applyFollow
    ? `translate3d(${navFollow.x}px, ${navFollow.y}px, 0) scale(${dockScale})`
    : undefined
  const shadowStyle: CSSProperties =
    morphFactor > 0.02
      ? { boxShadow: `0 -10px 30px rgba(0, 0, 0, ${(0.16 * morphFactor).toFixed(3)})` }
      : {}

  const sheetStyle: CSSProperties = contained
    ? {
        height: `${heightPx}px`,
        left: `${computedInset}px`,
        right: `${computedInset}px`,
        bottom: `${computedBottom}px`,
        paddingBottom: '0px',
        borderRadius: borderRadiusStr,
        ...shadowStyle,
        ...(followTransform ? { transform: followTransform } : {}),
      }
    : {
        height: `calc(${heightPx}px + ${safeFactor.toFixed(3)} * var(--vl-safe-bottom, env(safe-area-inset-bottom, 0px)))`,
        left: `${computedInset}px`,
        right: `${computedInset}px`,
        bottom: `calc(${computedBottom}px + ${bottomSafeFactor.toFixed(3)} * var(--vl-safe-bottom, env(safe-area-inset-bottom, 0px)))`,
        paddingBottom: `calc(${safeFactor.toFixed(3)} * var(--vl-safe-bottom, env(safe-area-inset-bottom, 0px)))`,
        borderRadius: borderRadiusStr,
        ...shadowStyle,
        ...(followTransform ? { transform: followTransform } : {}),
      }

  const navPadX = isFloating ? Math.round((NAV_FRAME_PAD + morphFactor * dockedInsetX) * 10) / 10 : 0
  const navSlotStyle: CSSProperties = {
    ['--dock-capsule-height' as string]: `${effectiveNavHeight}px`,
    paddingLeft: `${navPadX}px`,
    paddingRight: `${navPadX}px`,
  }

  const handleHeaderClick = () => {
    if (movedBeyondTapRef.current) {
      movedBeyondTapRef.current = false
      return
    }
    setDetent(detent === 'docked' ? 'half' : 'docked')
  }

  const cycleDetent = (e: ReactMouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    if (detent === 'full') setDetent('docked')
    else if (detent === 'half') setDetent('full')
    else setDetent('half')
  }

  const handleNavSelect = (id: string) => {
    onActiveNavChange?.(id)
    onNavSelect?.(id)
    if (detent !== 'docked') setDetent('docked')
  }

  const leftContent = dockLeft ?? header

  return (
    <>
      <div
        className={`vl-dock-sheet-scrim${expandRatio > 0.02 ? ' active' : ''}${isDragging ? ' dragging' : ''}${!hasNav ? ' standalone' : ''}`}
        style={{ opacity: expandRatio * 0.36 }}
        onClick={() => setDetent('docked')}
      />

      <section
        ref={sheetRef}
        className={`vl-dock-sheet vl-motion-shadow${isDragging ? ' dragging' : ''}${isExpanded ? ' expanded' : ''}${hasNav ? ' unified' : ' standalone'}${!isFloating ? ' flush' : ''}${navPressed ? ' nav-pressed' : ''}${navFollow.dragging && !isExpanded ? ' nav-dragging' : ''} ${className}`.trim()}
        style={sheetStyle}
        aria-label={ariaLabel ?? messages.dockSheet.ariaLabel}
      >
        <VlMotionOverlay className="vl-dock-sheet-overlay">
          <div
            className="vl-dock-header"
            style={{
              height: `${hasNav ? peekHeight : dockHeight}px`,
              minHeight: `${hasNav ? peekHeight : dockHeight}px`,
            }}
            onPointerDown={onHandlePointerDown}
            onClick={handleHeaderClick}
          >
            <div className="vl-handle-zone" aria-hidden="true">
              <span
                className={`vl-sheet-handle${isDragging ? ' active' : ''}${hasNav ? ' unified' : ''}`}
              />
            </div>

            <div className="vl-dock-bar-row">
              <div className="vl-dock-left">
                {leftContent !== undefined ? (
                  leftContent
                ) : (
                  <>
                    <span
                      className={`vl-dock-icon${isExpanded ? ' active' : ''}${hasNav ? ' is-circle' : ''}`}
                    >
                      <VlIcon name={icon} size={hasNav ? 15 : 14} />
                    </span>
                    <span className="vl-dock-title">{title ?? messages.dockSheet.defaultTitle}</span>
                    {badge && <span className="vl-dock-sheet-badge shape-pill">{badge}</span>}
                  </>
                )}
              </div>

              <div className="vl-dock-right">
                {dockRight}
                <VlButton
                  size="xs"
                  shape="pill"
                  variant={isExpanded ? 'primary' : 'neutral'}
                  className={`vl-dock-action-pill${isExpanded ? ' expanded' : ''}`}
                  title={
                    detent === 'docked'
                      ? messages.dockSheet.expandTitle
                      : detent === 'half'
                        ? messages.dockSheet.fullTitle
                        : messages.dockSheet.collapseTitle
                  }
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={cycleDetent}
                >
                  {detent === 'docked'
                    ? messages.dockSheet.expandPill
                    : detent === 'half'
                      ? messages.dockSheet.fullPill
                      : messages.dockSheet.collapsePill}
                </VlButton>
              </div>
            </div>
          </div>

          <div
            className={`vl-dock-body-wrap${!isExpanded && !isDragging && expandRatio <= 0.01 ? ' collapsed' : ''}`}
            onTouchStart={onBodyTouchStart}
            onTouchMove={onBodyTouchMove}
            onTouchEnd={onBodyTouchEnd}
            onTouchCancel={onBodyTouchEnd}
          >
            <VlScrollArea
              ref={scrollAreaRef}
              className="vl-dock-scroll"
              style={{ opacity: morphFactor }}
            >
              {children}
            </VlScrollArea>
          </div>

          {hasNav && navItems && (
            <div
              className={`vl-dock-nav-slot${!isFloating ? ' flush' : ''}`}
              style={navSlotStyle}
            >
              <VlBottomDock
                embedded
                activeId={activeNav ?? navItems[0]?.id ?? ''}
                items={navItems}
                variant={isFloating ? 'capsule' : 'bar'}
                ariaLabel={messages.dockSheet.bottomNavAria}
                onChange={handleNavSelect}
                onPressChange={setNavPressed}
                onDragFollow={setNavFollow}
              />
            </div>
          )}
        </VlMotionOverlay>
      </section>
    </>
  )
}
