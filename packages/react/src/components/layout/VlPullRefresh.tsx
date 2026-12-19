import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from 'react'
import { VlIcon } from '../icons/VlIcon'
import { VlShape } from '../primitives'
import type { M3ShapeName } from '../../styles/m3Shapes'
import { useLocale } from '../../hooks/useLocale'

const PULL_STAGE_SHAPES: M3ShapeName[] = ['circle', 'cookie-4', 'clover-4', 'sunny', 'flower']

export interface VlPullRefreshProps {
  refreshing?: boolean
  threshold?: number
  maxPull?: number
  tone?: 'primary' | 'secondary'
  pullLabel?: string
  releaseLabel?: string
  refreshingLabel?: string
  disabled?: boolean
  onRefresh?: () => void
  children?:
    | ReactNode
    | ((ctx: { pulling: boolean; progress: number; triggerRefresh: () => void }) => ReactNode)
  className?: string
}

export function VlPullRefresh({
  refreshing = false,
  threshold = 72,
  maxPull = 118,
  tone = 'primary',
  pullLabel,
  releaseLabel,
  refreshingLabel,
  disabled = false,
  onRefresh,
  children,
  className = '',
}: VlPullRefreshProps) {
  const { messages } = useLocale()
  const bodyRef = useRef<HTMLDivElement | null>(null)
  const [pulling, setPulling] = useState(false)
  const [pullDistance, setPullDistance] = useState(0)

  const pullingRef = useRef(false)
  const pullDistanceRef = useRef(0)
  const startXRef = useRef(0)
  const startYRef = useRef(0)
  const activePointerRef = useRef(-1)
  const touchTrackingRef = useRef(false)
  const touchLockedVerticalRef = useRef(false)

  const isAtTop = useCallback((): boolean => {
    const el = bodyRef.current
    if (!el) return true
    const scrollable = el.querySelector<HTMLElement>('.vl-scroll-viewport') ?? el
    return scrollable.scrollTop <= 1
  }, [])

  const applyPullDelta = useCallback(
    (dy: number) => {
      if (dy <= 0) {
        pullDistanceRef.current = 0
        setPullDistance(0)
        return
      }
      const damped = maxPull * (1 - Math.exp(-dy / (maxPull * 1.1)))
      const val = Math.min(maxPull, damped)
      pullDistanceRef.current = val
      setPullDistance(val)
    },
    [maxPull],
  )

  const finishPull = useCallback(() => {
    const shouldTrigger = pullDistanceRef.current >= threshold
    pullingRef.current = false
    setPulling(false)
    pullDistanceRef.current = 0
    setPullDistance(0)
    if (shouldTrigger) onRefresh?.()
  }, [threshold, onRefresh])

  const windowHandlersRef = useRef<{
    move: (e: PointerEvent) => void
    up: (e: PointerEvent) => void
  } | null>(null)

  const cleanupWindowPull = useCallback(() => {
    if (typeof window === 'undefined' || !windowHandlersRef.current) return
    window.removeEventListener('pointermove', windowHandlersRef.current.move)
    window.removeEventListener('pointerup', windowHandlersRef.current.up)
    window.removeEventListener('pointercancel', windowHandlersRef.current.up)
  }, [])

  windowHandlersRef.current = {
    move: (e: PointerEvent) => {
      if (!pullingRef.current || e.pointerId !== activePointerRef.current) return
      const dy = e.clientY - startYRef.current
      if (dy <= 0) {
        pullDistanceRef.current = 0
        setPullDistance(0)
        return
      }
      if (e.cancelable && dy > 6) e.preventDefault()
      applyPullDelta(dy)
    },
    up: (e: PointerEvent) => {
      if (!pullingRef.current || e.pointerId !== activePointerRef.current) return
      cleanupWindowPull()
      activePointerRef.current = -1
      finishPull()
    },
  }

  useEffect(() => cleanupWindowPull, [cleanupWindowPull])

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return
    if (disabled || refreshing || e.button !== 0 || !isAtTop()) return
    pullingRef.current = true
    setPulling(true)
    activePointerRef.current = e.pointerId
    startXRef.current = e.clientX
    startYRef.current = e.clientY
    if (typeof window !== 'undefined' && windowHandlersRef.current) {
      window.addEventListener('pointermove', windowHandlersRef.current.move, { passive: false })
      window.addEventListener('pointerup', windowHandlersRef.current.up)
      window.addEventListener('pointercancel', windowHandlersRef.current.up)
    }
  }

  const onTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (disabled || refreshing || e.touches.length !== 1 || !isAtTop()) return
    const t = e.touches[0]!
    touchTrackingRef.current = true
    touchLockedVerticalRef.current = false
    startXRef.current = t.clientX
    startYRef.current = t.clientY
  }

  const onTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (!touchTrackingRef.current || e.touches.length !== 1) return
    const t = e.touches[0]!
    const dx = t.clientX - startXRef.current
    const dy = t.clientY - startYRef.current

    if (!touchLockedVerticalRef.current) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
      if (dy > 0 && Math.abs(dy) >= Math.abs(dx) && isAtTop()) {
        touchLockedVerticalRef.current = true
        pullingRef.current = true
        setPulling(true)
      } else {
        touchTrackingRef.current = false
        return
      }
    }

    if (touchLockedVerticalRef.current) {
      if (dy <= 0) {
        pullDistanceRef.current = 0
        setPullDistance(0)
        return
      }
      if (e.cancelable) e.preventDefault()
      e.stopPropagation()
      applyPullDelta(dy)
    }
  }

  const onTouchEnd = () => {
    if (!touchTrackingRef.current) return
    touchTrackingRef.current = false
    const wasLocked = touchLockedVerticalRef.current
    touchLockedVerticalRef.current = false
    if (wasLocked) finishPull()
  }

  const triggerRefresh = useCallback(() => {
    if (disabled || refreshing) return
    onRefresh?.()
  }, [disabled, refreshing, onRefresh])

  const pullProgress = refreshing ? 1 : Math.max(0, Math.min(1, pullDistance / Math.max(1, threshold)))
  const currentHeaderHeight = refreshing ? 54 : Math.round(pullDistance)
  const readyToRelease = !refreshing && pullDistance >= threshold

  const statusText = refreshing
    ? (refreshingLabel ?? messages.pullRefresh.refreshingLabel)
    : readyToRelease
      ? (releaseLabel ?? messages.pullRefresh.releaseLabel)
      : (pullLabel ?? messages.pullRefresh.pullLabel)

  const pullMorphPair = useMemo<{ from: M3ShapeName; to: M3ShapeName; t: number }>(() => {
    const scaled = pullProgress * (PULL_STAGE_SHAPES.length - 1)
    const idx = Math.min(PULL_STAGE_SHAPES.length - 2, Math.floor(scaled))
    return {
      from: PULL_STAGE_SHAPES[idx] ?? 'circle',
      to: PULL_STAGE_SHAPES[idx + 1] ?? 'flower',
      t: Math.max(0, Math.min(1, scaled - idx)),
    }
  }, [pullProgress])

  return (
    <div
      className={`vl-pull-refresh shape-rect t-${tone}${pulling ? ' pulling' : ''}${refreshing ? ' refreshing' : ''} ${className}`.trim()}
      onPointerDown={onPointerDown}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
    >
      <div
        className={`vl-pull-indicator-zone${currentHeaderHeight > 4 || refreshing ? ' visible' : ''}${pulling ? ' dragging' : ''}`}
        style={{ height: `${currentHeaderHeight}px` }}
      >
        <div className={`vl-pull-pill shape-pill${readyToRelease || refreshing ? ' ready' : ''}`}>
          {refreshing ? (
            <VlShape
              autoMorph={['clover-4', 'sunny', 'cookie-7', 'flower', 'soft-burst']}
              cycleInterval={680}
              morphDuration={480}
              tone={tone}
              variant="solid"
              size={28}
              className="vl-pull-spin"
            >
              <VlIcon name="refresh" size={13} />
            </VlShape>
          ) : (
            <VlShape
              shape={pullMorphPair.from}
              morphTo={pullMorphPair.to}
              morphProgress={pullMorphPair.t}
              spinDeg={Math.round(pullProgress * 180)}
              tone={tone}
              variant={readyToRelease ? 'solid' : 'soft'}
              size={28}
            >
              <VlIcon name="arrow-down" size={12} />
            </VlShape>
          )}
          <span className="vl-pull-text">{statusText}</span>
        </div>
      </div>

      <div ref={bodyRef} className="vl-pull-body">
        {typeof children === 'function'
          ? children({ pulling, progress: pullProgress, triggerRefresh })
          : children}
      </div>
    </div>
  )
}
