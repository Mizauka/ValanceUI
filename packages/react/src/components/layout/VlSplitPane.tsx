import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useSplitResize } from '../../hooks/useSplitResize'
import { useLocale } from '../../hooks/useLocale'

export interface VlSplitPaneProps {
  activity?: ReactNode
  left?: ReactNode
  center?: ReactNode
  right?: ReactNode
  children?: ReactNode
  leftVisible?: boolean
  rightVisible?: boolean
  leftWidth?: number
  rightWidth?: number
  onLeftWidthChange?: (width: number) => void
  onRightWidthChange?: (width: number) => void
  minLeftWidth?: number
  minRightWidth?: number
  maxLeftWidth?: number
  maxRightWidth?: number
  defaultLeftWidth?: number
  defaultRightWidth?: number
  minCenterWidth?: number
  activityBarWidth?: number
  dualMode?: boolean
  dualSideRatio?: number
  onDualSideRatioChange?: (ratio: number) => void
  minDualSidePx?: number
  maxDualSideRatio?: number
  defaultDualSideRatio?: number
  hasLeft?: boolean
  hasRight?: boolean
  leftSashTitle?: string
  rightSashTitle?: string
  /** Shorthand aliases for 2-pane mode */
  initialLeftWidth?: number
  className?: string
  style?: CSSProperties
}

const SASH_WIDTH = 10

export function VlSplitPane({
  activity,
  left,
  center,
  right,
  children,
  leftVisible = true,
  rightVisible,
  leftWidth,
  rightWidth,
  onLeftWidthChange,
  onRightWidthChange,
  minLeftWidth = 236,
  minRightWidth = 224,
  maxLeftWidth = 520,
  maxRightWidth = 520,
  defaultLeftWidth = 288,
  defaultRightWidth = 288,
  minCenterWidth = 280,
  activityBarWidth = 50,
  dualMode = false,
  dualSideRatio = 0.4,
  onDualSideRatioChange,
  minDualSidePx = 210,
  maxDualSideRatio = 0.62,
  defaultDualSideRatio = 0.4,
  hasLeft,
  hasRight,
  leftSashTitle,
  rightSashTitle,
  initialLeftWidth,
  className = '',
  style,
}: VlSplitPaneProps) {
  const { messages } = useLocale()
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [containerWidth, setContainerWidth] = useState(1280)

  // Support both 3-pane (left + center/children + right) and legacy 2-pane (left + right only)
  const isTwoPaneShorthand = center === undefined && children === undefined && left !== undefined && right !== undefined
  const resolvedCenter = isTwoPaneShorthand ? right : (center ?? children)
  const resolvedRight = isTwoPaneShorthand ? undefined : right

  const resolvedHasLeft = hasLeft ?? left !== undefined
  const resolvedHasRight = hasRight ?? resolvedRight !== undefined
  const resolvedRightVisible = rightVisible ?? resolvedHasRight

  const [internalLeftW, setInternalLeftW] = useState(leftWidth ?? initialLeftWidth ?? defaultLeftWidth)
  const [internalRightW, setInternalRightW] = useState(rightWidth ?? defaultRightWidth)

  const curLeftWidth = leftWidth ?? internalLeftW
  const curRightWidth = rightWidth ?? internalRightW

  const measureContainer = useCallback(() => {
    if (containerRef.current?.clientWidth) {
      setContainerWidth(containerRef.current.clientWidth)
    } else if (typeof window !== 'undefined') {
      setContainerWidth(window.innerWidth)
    }
  }, [])

  useEffect(() => {
    measureContainer()
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', measureContainer, { passive: true })
    }
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      ro = new ResizeObserver(measureContainer)
      ro.observe(containerRef.current)
    }
    return () => {
      ro?.disconnect()
      if (typeof window !== 'undefined') {
        window.removeEventListener('resize', measureContainer)
      }
    }
  }, [measureContainer])

  const getContainerWidth = () => containerRef.current?.clientWidth || containerWidth
  const getDualAvailableWidth = () => Math.max(460, getContainerWidth() - activityBarWidth - SASH_WIDTH)

  const dualSidePx = (() => {
    const avail = getDualAvailableWidth()
    const raw = Math.round(avail * dualSideRatio)
    const maxPx = Math.max(minDualSidePx, avail - minCenterWidth)
    return Math.max(minDualSidePx, Math.min(maxPx, raw))
  })()

  const effectiveLeftWidth = dualMode ? dualSidePx : curLeftWidth
  const effectiveRightWidth = dualMode ? dualSidePx : curRightWidth
  const effectiveMinLeft = dualMode ? minDualSidePx : minLeftWidth
  const effectiveMinRight = dualMode ? minDualSidePx : minRightWidth

  const leftSash = useSplitResize({
    side: 'left',
    getWidth: () => effectiveLeftWidth,
    setWidth: (nextPx) => {
      const activeMin = dualMode ? minDualSidePx : minLeftWidth
      const clampedPx = Math.max(activeMin, nextPx)
      if (dualMode) {
        const ratio = Math.max(0.28, Math.min(maxDualSideRatio, clampedPx / getDualAvailableWidth()))
        onDualSideRatioChange?.(Math.round(ratio * 1000) / 1000)
      } else {
        setInternalLeftW(clampedPx)
        onLeftWidthChange?.(clampedPx)
      }
    },
    minWidth: Math.min(minLeftWidth, minDualSidePx),
    maxWidth: Math.max(maxLeftWidth, 680),
    defaultWidth: defaultLeftWidth,
    getMaxAllowed: () => {
      if (dualMode) return Math.max(minDualSidePx, getDualAvailableWidth() - minCenterWidth)
      const total = getContainerWidth()
      const occupiedRight = resolvedHasRight && resolvedRightVisible ? curRightWidth + SASH_WIDTH : 0
      return Math.min(maxLeftWidth, total - activityBarWidth - SASH_WIDTH - occupiedRight - minCenterWidth)
    },
  })

  const rightSash = useSplitResize({
    side: 'right',
    getWidth: () => effectiveRightWidth,
    setWidth: (nextPx) => {
      const activeMin = dualMode ? minDualSidePx : minRightWidth
      const clampedPx = Math.max(activeMin, nextPx)
      if (dualMode) {
        const ratio = Math.max(0.28, Math.min(maxDualSideRatio, clampedPx / getDualAvailableWidth()))
        onDualSideRatioChange?.(Math.round(ratio * 1000) / 1000)
      } else {
        setInternalRightW(clampedPx)
        onRightWidthChange?.(clampedPx)
      }
    },
    minWidth: Math.min(minRightWidth, minDualSidePx),
    maxWidth: Math.max(maxRightWidth, 680),
    defaultWidth: defaultRightWidth,
    getMaxAllowed: () => {
      if (dualMode) return Math.max(minDualSidePx, getDualAvailableWidth() - minCenterWidth)
      const total = getContainerWidth()
      const occupiedLeft = resolvedHasLeft && leftVisible ? curLeftWidth + SASH_WIDTH : 0
      return Math.min(maxRightWidth, total - activityBarWidth - SASH_WIDTH - occupiedLeft - minCenterWidth)
    },
  })

  return (
    <div ref={containerRef} className={`vl-split-main shape-rect ${className}`.trim()} style={style}>
      {activity}

      {resolvedHasLeft && (
        <>
          <div
            className={`vl-split-pane vl-left-pane shape-rect${!leftVisible ? ' collapsed' : ''}${leftSash.isDragging ? ' no-transition' : ''}`}
            style={
              leftVisible
                ? { width: `${effectiveLeftWidth}px`, minWidth: `${effectiveMinLeft}px` }
                : undefined
            }
            aria-hidden={!leftVisible}
          >
            <div
              className="vl-pane-inner vl-left-inner"
              style={{ width: `${effectiveLeftWidth}px`, minWidth: `${effectiveMinLeft}px` }}
            >
              {left}
            </div>
          </div>

          <div
            className={`vl-split-sash shape-rect${!leftVisible ? ' collapsed' : ''}${leftSash.isDragging ? ' dragging' : ''}`}
            data-no-drawer-gesture=""
            role="separator"
            aria-orientation="vertical"
            aria-label={leftSashTitle ?? messages.splitPane.leftSashTitle}
            title={leftSashTitle ?? messages.splitPane.leftSashTitle}
            onPointerDown={(e) => {
              e.stopPropagation()
              leftSash.startDrag(e)
            }}
            onDoubleClick={() => {
              if (dualMode) onDualSideRatioChange?.(defaultDualSideRatio)
              else leftSash.resetWidth()
            }}
          >
            <span className="vl-sash-handle" />
          </div>
        </>
      )}

      <div className="vl-split-center shape-rect">{resolvedCenter}</div>

      {resolvedHasRight && (
        <>
          <div
            className={`vl-split-sash shape-rect${!resolvedRightVisible ? ' collapsed' : ''}${rightSash.isDragging ? ' dragging' : ''}`}
            data-no-drawer-gesture=""
            role="separator"
            aria-orientation="vertical"
            aria-label={rightSashTitle ?? messages.splitPane.rightSashTitle}
            title={rightSashTitle ?? messages.splitPane.rightSashTitle}
            onPointerDown={(e) => {
              e.stopPropagation()
              rightSash.startDrag(e)
            }}
            onDoubleClick={() => {
              if (dualMode) onDualSideRatioChange?.(defaultDualSideRatio)
              else rightSash.resetWidth()
            }}
          >
            <span className="vl-sash-handle" />
          </div>

          <div
            className={`vl-split-pane vl-right-pane shape-rect${!resolvedRightVisible ? ' collapsed' : ''}${rightSash.isDragging ? ' no-transition' : ''}`}
            style={
              resolvedRightVisible
                ? { width: `${effectiveRightWidth}px`, minWidth: `${effectiveMinRight}px` }
                : undefined
            }
            aria-hidden={!resolvedRightVisible}
          >
            <div
              className="vl-pane-inner vl-right-inner"
              style={{ width: `${effectiveRightWidth}px`, minWidth: `${effectiveMinRight}px` }}
            >
              {resolvedRight}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
