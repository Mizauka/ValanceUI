import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { usePushDrawerGesture } from '../../hooks/usePushDrawerGesture'
import { useBackHandler } from '../../hooks/useBackNavigation'
import { useLocale } from '../../hooks/useLocale'
import { prefersReducedMotion, useFocusMemory } from '../../styles/motion'
import { VlMotionOverlay } from '../primitives'

export interface VlPushDrawerProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  rightOpen?: boolean
  onRightOpenChange?: (open: boolean) => void
  drawer?: ReactNode
  rightDrawer?: ReactNode
  drawerBackdrop?: ReactNode
  overlay?: ReactNode
  drawerWidth?: number
  rightDrawerWidth?: number
  fullScreen?: boolean
  contained?: boolean
  disabled?: boolean
  ignoreSelector?: string
  scrimOpacity?: number
  contentCornerRadius?: number
  overlayParallaxProgress?: number
  backProgress?: number
  ariaLabel?: string
  rightAriaLabel?: string
  onDragState?: (state: {
    progress: number
    rightProgress: number
    isDragging: boolean
    velocity: number
  }) => void
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function VlPushDrawer({
  open = false,
  onOpenChange,
  rightOpen = false,
  onRightOpenChange,
  drawer,
  rightDrawer,
  drawerBackdrop,
  overlay,
  drawerWidth,
  rightDrawerWidth,
  fullScreen = false,
  contained = false,
  disabled = false,
  ignoreSelector,
  scrimOpacity = 0.28,
  contentCornerRadius = 0,
  overlayParallaxProgress = 0,
  backProgress = 0,
  ariaLabel,
  rightAriaLabel,
  onDragState,
  children,
  className = '',
  style,
}: VlPushDrawerProps) {
  const { messages } = useLocale()
  const focusMem = useFocusMemory()
  const shellRef = useRef<HTMLDivElement | null>(null)
  const [measuredHostWidth, setMeasuredHostWidth] = useState(390)

  const hasRight = Boolean(rightDrawer)
  const hasLeft = Boolean(drawer) || !hasRight

  const measureWidth = useCallback(() => {
    if (contained && shellRef.current && shellRef.current.clientWidth > 0) {
      setMeasuredHostWidth(shellRef.current.clientWidth)
    } else if (typeof window !== 'undefined') {
      setMeasuredHostWidth(window.innerWidth)
    }
  }, [contained])

  useEffect(() => {
    measureWidth()
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', measureWidth, { passive: true })
    }
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined' && shellRef.current) {
      ro = new ResizeObserver(measureWidth)
      ro.observe(shellRef.current)
    }
    return () => {
      ro?.disconnect()
      if (typeof window !== 'undefined') {
        window.removeEventListener('resize', measureWidth)
      }
    }
  }, [measureWidth])

  const isFullScreenMode =
    fullScreen && !contained && !(typeof drawerWidth === 'number' && drawerWidth > 0)

  const resolvedDrawerWidth =
    typeof drawerWidth === 'number' && drawerWidth > 0
      ? drawerWidth
      : isFullScreenMode
        ? measuredHostWidth
        : contained
          ? Math.min(340, Math.max(248, Math.round(measuredHostWidth * 0.84)))
          : Math.min(400, Math.max(276, Math.round(measuredHostWidth * 0.86)))

  const resolvedRightWidth =
    typeof rightDrawerWidth === 'number' && rightDrawerWidth > 0
      ? rightDrawerWidth
      : resolvedDrawerWidth

  const closeDrawers = useCallback(() => {
    if (open) onOpenChange?.(false)
    if (rightOpen) onRightOpenChange?.(false)
  }, [open, rightOpen, onOpenChange, onRightOpenChange])

  useBackHandler(
    (open || rightOpen) && !contained && !disabled,
    () => {
      closeDrawers()
      return true
    },
    150,
  )

  useEffect(() => {
    if (typeof window === 'undefined') return
    const onKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (open || rightOpen) && !disabled) closeDrawers()
    }
    window.addEventListener('keydown', onKeydown)
    return () => window.removeEventListener('keydown', onKeydown)
  }, [open, rightOpen, disabled, closeDrawers])

  const gesture = usePushDrawerGesture({
    isOpen: open,
    setOpen: (val) => {
      if (val && rightOpen) onRightOpenChange?.(false)
      onOpenChange?.(val)
    },
    drawerWidth: resolvedDrawerWidth,
    hasLeft,
    isRightOpen: rightOpen,
    setRightOpen: (val) => {
      if (val && open) onOpenChange?.(false)
      onRightOpenChange?.(val)
    },
    rightDrawerWidth: resolvedRightWidth,
    hasRight,
    enabled: !disabled,
    ignoreSelector,
  })

  const prevAnyOpenRef = useRef(open || rightOpen)
  useEffect(() => {
    const anyOpen = open || rightOpen
    if (anyOpen && !prevAnyOpenRef.current) focusMem.capture()
    else if (!anyOpen && prevAnyOpenRef.current) focusMem.restore()
    prevAnyOpenRef.current = anyOpen
  }, [open, rightOpen, focusMem])

  useEffect(() => {
    onDragState?.({
      progress: gesture.progress,
      rightProgress: gesture.rightProgress,
      isDragging: gesture.isDragging,
      velocity: gesture.velocity,
    })
  }, [gesture.progress, gesture.rightProgress, gesture.isDragging, gesture.velocity, onDragState])

  const reduced = prefersReducedMotion()
  const effectiveLeftProgress = Math.max(0, Math.min(1, gesture.progress * (1 - backProgress * 0.25)))

  const drawerTransformStyle: CSSProperties = (() => {
    const p = effectiveLeftProgress
    const scale = reduced ? 1 : 0.92 + 0.08 * p
    const opacity = reduced ? 1 : 0.65 + 0.35 * p
    const offset = (p - 1) * resolvedDrawerWidth * (reduced ? 1 : 0.28)
    return {
      width: `${resolvedDrawerWidth}px`,
      opacity: p > 0.001 ? opacity : 0,
      transform: `translate3d(${offset.toFixed(2)}px, 0, 0) scale(${scale.toFixed(4)})`,
      pointerEvents: p > 0.02 ? 'auto' : 'none',
    }
  })()

  const rightDrawerTransformStyle: CSSProperties = (() => {
    const p = gesture.rightProgress
    const scale = reduced ? 1 : 0.92 + 0.08 * p
    const opacity = reduced ? 1 : 0.65 + 0.35 * p
    const offset = (1 - p) * resolvedRightWidth * (reduced ? 1 : 0.28)
    return {
      width: `${resolvedRightWidth}px`,
      opacity: p > 0.001 ? opacity : 0,
      transform: `translate3d(${offset.toFixed(2)}px, 0, 0) scale(${scale.toFixed(4)})`,
      pointerEvents: p > 0.02 ? 'auto' : 'none',
    }
  })()

  const pushedMainTransformStyle: CSSProperties = (() => {
    const leftP = effectiveLeftProgress
    const rightP = gesture.rightProgress
    const parallax = overlayParallaxProgress * -18
    const offset = leftP * resolvedDrawerWidth - rightP * resolvedRightWidth + parallax
    const activeP = Math.max(leftP, rightP)
    const radius = contentCornerRadius > 0 && activeP > 0.001 ? contentCornerRadius * Math.min(1, activeP * 3) : 0
    const shadowStrength =
      activeP > 0.01 ? (isFullScreenMode ? Math.sin(activeP * Math.PI) : activeP) : 0
    const next: CSSProperties = {
      transform: `translate3d(${offset.toFixed(2)}px, 0, 0)`,
      borderRadius: radius > 0 ? `${radius.toFixed(1)}px` : undefined,
    }
    if (shadowStrength > 0.01) {
      const dir = leftP >= rightP ? -1 : 1
      next.boxShadow = `${dir * 12}px 0 28px rgba(0, 0, 0, ${(shadowStrength * 0.2).toFixed(3)})`
    }
    return next
  })()

  const effectiveScrimOpacity = isFullScreenMode
    ? 0
    : Math.max(effectiveLeftProgress, gesture.rightProgress) * scrimOpacity

  return (
    <div
      ref={shellRef}
      className={`vl-push-shell shape-rect${contained ? ' contained' : ''}${isFullScreenMode ? ' is-fullscreen-drawer' : ''} ${className}`.trim()}
      style={style}
      onPointerDown={gesture.onPointerDown}
      onClickCapture={gesture.onClickCapture}
    >
      {drawerBackdrop && <div className="vl-drawer-backdrop-slot">{drawerBackdrop}</div>}

      {hasLeft && (
        <aside
          className={`vl-push-drawer side-left shape-rect${gesture.isDragging ? ' dragging' : ''}${contained ? ' contained' : ''}${isFullScreenMode ? ' fullscreen' : ''}`}
          style={drawerTransformStyle}
          aria-hidden={!open && !gesture.isDragging}
          aria-label={ariaLabel ?? messages.pushDrawer.leftAriaLabel}
        >
          <VlMotionOverlay className="vl-push-drawer-overlay">{drawer}</VlMotionOverlay>
        </aside>
      )}

      {hasRight && (
        <aside
          className={`vl-push-drawer side-right shape-rect${gesture.isDragging ? ' dragging' : ''}${contained ? ' contained' : ''}`}
          style={rightDrawerTransformStyle}
          aria-hidden={!rightOpen && !gesture.isDragging}
          aria-label={rightAriaLabel ?? messages.pushDrawer.rightAriaLabel}
        >
          <VlMotionOverlay className="vl-push-drawer-overlay">{rightDrawer}</VlMotionOverlay>
        </aside>
      )}

      <div
        className={`vl-push-stage vl-motion-shadow shape-rect${gesture.isDragging ? ' dragging' : ''}`}
        style={pushedMainTransformStyle}
      >
        <VlMotionOverlay className="vl-push-stage-overlay">{children}</VlMotionOverlay>

        <div
          className={`vl-drawer-scrim${Math.max(gesture.progress, gesture.rightProgress) > 0.02 ? ' active' : ''}${gesture.isDragging ? ' dragging' : ''}`}
          style={{ opacity: effectiveScrimOpacity }}
          onClick={closeDrawers}
        />
      </div>

      {overlay}
    </div>
  )
}
