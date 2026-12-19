import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type WheelEvent as ReactWheelEvent,
} from 'react'

export interface VlScrollAreaHandle {
  getViewport: () => HTMLDivElement | null
  syncMetrics: () => void
}

export interface VlScrollAreaProps {
  orientation?: 'vertical' | 'horizontal'
  wheelHorizontal?: boolean
  maxHeight?: string
  padding?: string
  onScroll?: (el: HTMLElement) => void
  onMetricsChange?: (el: HTMLElement) => void
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

const MIN_THUMB = 36

export const VlScrollArea = forwardRef<VlScrollAreaHandle, VlScrollAreaProps>(function VlScrollArea(
  {
    orientation = 'vertical',
    wheelHorizontal = false,
    maxHeight,
    padding,
    onScroll,
    onMetricsChange,
    className = '',
    style,
    children,
  },
  ref,
) {
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const [hasOverflow, setHasOverflow] = useState(false)
  const [thumbSize, setThumbSize] = useState(0)
  const [thumbOffset, setThumbOffset] = useState(0)
  const [isHoverTrack, setIsHoverTrack] = useState(false)
  const [isDragging, setIsDragging] = useState(false)

  const isDraggingRef = useRef(false)
  const thumbSizeRef = useRef(0)
  const dragStartCoordRef = useRef(0)
  const dragStartScrollRef = useRef(0)
  const onMetricsChangeRef = useRef(onMetricsChange)
  onMetricsChangeRef.current = onMetricsChange

  const syncMetrics = useCallback(() => {
    const el = viewportRef.current
    if (!el) return

    if (orientation === 'vertical') {
      const client = el.clientHeight
      const scroll = el.scrollHeight
      if (scroll <= client + 1) {
        setHasOverflow(false)
        thumbSizeRef.current = 0
        setThumbSize(0)
        setThumbOffset(0)
        onMetricsChangeRef.current?.(el)
        return
      }
      setHasOverflow(true)
      const ratio = client / scroll
      const size = Math.min(client, Math.max(MIN_THUMB, Math.round(client * ratio)))
      const maxScroll = scroll - client
      const maxOffset = Math.max(0, client - size)
      thumbSizeRef.current = size
      setThumbSize(size)
      setThumbOffset(maxScroll > 0 ? Math.round((el.scrollTop / maxScroll) * maxOffset) : 0)
    } else {
      const client = el.clientWidth
      const scroll = el.scrollWidth
      if (scroll <= client + 1) {
        setHasOverflow(false)
        thumbSizeRef.current = 0
        setThumbSize(0)
        setThumbOffset(0)
        onMetricsChangeRef.current?.(el)
        return
      }
      setHasOverflow(true)
      const ratio = client / scroll
      const size = Math.min(client, Math.max(MIN_THUMB, Math.round(client * ratio)))
      const maxScroll = scroll - client
      const maxOffset = Math.max(0, client - size)
      thumbSizeRef.current = size
      setThumbSize(size)
      setThumbOffset(maxScroll > 0 ? Math.round((el.scrollLeft / maxScroll) * maxOffset) : 0)
    }
    onMetricsChangeRef.current?.(el)
  }, [orientation])

  useImperativeHandle(
    ref,
    () => ({
      getViewport: () => viewportRef.current,
      syncMetrics,
    }),
    [syncMetrics],
  )

  const dragHandlersRef = useRef<{ move: (e: PointerEvent) => void; up: () => void } | null>(null)

  const stopDrag = useCallback(() => {
    if (!isDraggingRef.current) return
    isDraggingRef.current = false
    setIsDragging(false)
    if (typeof document !== 'undefined') document.body.style.userSelect = ''
    if (typeof window !== 'undefined' && dragHandlersRef.current) {
      window.removeEventListener('pointermove', dragHandlersRef.current.move)
      window.removeEventListener('pointerup', dragHandlersRef.current.up)
      window.removeEventListener('pointercancel', dragHandlersRef.current.up)
    }
  }, [])

  dragHandlersRef.current = {
    move: (e: PointerEvent) => {
      if (!isDraggingRef.current || !viewportRef.current) return
      const el = viewportRef.current
      const delta = (orientation === 'vertical' ? e.clientY : e.clientX) - dragStartCoordRef.current
      if (orientation === 'vertical') {
        const maxScroll = el.scrollHeight - el.clientHeight
        const maxOffset = el.clientHeight - thumbSizeRef.current
        if (maxOffset > 0) {
          el.scrollTop = dragStartScrollRef.current + (delta / maxOffset) * maxScroll
        }
      } else {
        const maxScroll = el.scrollWidth - el.clientWidth
        const maxOffset = el.clientWidth - thumbSizeRef.current
        if (maxOffset > 0) {
          el.scrollLeft = dragStartScrollRef.current + (delta / maxOffset) * maxScroll
        }
      }
    },
    up: stopDrag,
  }

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    syncMetrics()

    let observedChild: Element | null = null
    let ro: ResizeObserver | null = null
    const observeFirstChild = () => {
      if (!ro) return
      const nextChild = el.firstElementChild
      if (nextChild === observedChild) return
      if (observedChild) ro.unobserve(observedChild)
      observedChild = nextChild
      if (observedChild) ro.observe(observedChild)
    }

    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(syncMetrics)
      ro.observe(el)
      observeFirstChild()
    }

    let mo: MutationObserver | null = null
    if (typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(() => {
        observeFirstChild()
        requestAnimationFrame(syncMetrics)
      })
      mo.observe(el, { childList: true, subtree: true })
    }

    return () => {
      stopDrag()
      ro?.disconnect()
      mo?.disconnect()
    }
  }, [syncMetrics, stopDrag])

  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (orientation === 'horizontal' && wheelHorizontal && viewportRef.current) {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault()
        viewportRef.current.scrollLeft += e.deltaY
        syncMetrics()
      }
    }
  }

  const onThumbPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !viewportRef.current || typeof window === 'undefined') return
    e.preventDefault()
    e.stopPropagation()
    isDraggingRef.current = true
    setIsDragging(true)
    dragStartCoordRef.current = orientation === 'vertical' ? e.clientY : e.clientX
    dragStartScrollRef.current =
      orientation === 'vertical'
        ? viewportRef.current.scrollTop
        : viewportRef.current.scrollLeft
    if (typeof document !== 'undefined') document.body.style.userSelect = 'none'
    if (dragHandlersRef.current) {
      window.addEventListener('pointermove', dragHandlersRef.current.move)
      window.addEventListener('pointerup', dragHandlersRef.current.up)
      window.addEventListener('pointercancel', dragHandlersRef.current.up)
    }
  }

  const onTrackClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    const el = viewportRef.current
    if (!el || !hasOverflow) return
    const rect = e.currentTarget.getBoundingClientRect()
    if (orientation === 'vertical') {
      const clickY = e.clientY - rect.top
      const ratio = Math.max(
        0,
        Math.min(1, (clickY - thumbSize / 2) / Math.max(1, rect.height - thumbSize)),
      )
      el.scrollTo({ top: ratio * (el.scrollHeight - el.clientHeight), behavior: 'smooth' })
    } else {
      const clickX = e.clientX - rect.left
      const ratio = Math.max(
        0,
        Math.min(1, (clickX - thumbSize / 2) / Math.max(1, rect.width - thumbSize)),
      )
      el.scrollTo({ left: ratio * (el.scrollWidth - el.clientWidth), behavior: 'smooth' })
    }
  }

  return (
    <div
      className={`vl-csa-root csa-${orientation} ${className}`.trim()}
      style={{ ...(maxHeight ? { maxHeight } : {}), ...style }}
      data-no-drawer-gesture={orientation === 'horizontal' ? '' : undefined}
    >
      <div
        ref={viewportRef}
        className={`vl-csa-viewport csa-viewport vl-scroll-viewport csa-vp-${orientation}`}
        style={padding ? { padding } : undefined}
        onScroll={() => {
          syncMetrics()
          if (viewportRef.current) onScroll?.(viewportRef.current)
        }}
        onWheel={handleWheel}
      >
        {children}
      </div>

      {hasOverflow && (
        <div
          className={`vl-csa-track vl-scroll-track csa-track-${orientation}${isHoverTrack || isDragging ? ' active' : ''}`}
          onPointerEnter={(e) => {
            if (e.pointerType !== 'touch') setIsHoverTrack(true)
          }}
          onPointerLeave={() => setIsHoverTrack(false)}
          onClick={onTrackClick}
        >
          <div
            className={`vl-csa-thumb vl-scroll-thumb csa-thumb-${orientation}`}
            style={
              orientation === 'vertical'
                ? { height: `${thumbSize}px`, transform: `translateY(${thumbOffset}px)` }
                : { width: `${thumbSize}px`, transform: `translateX(${thumbOffset}px)` }
            }
            onPointerDown={onThumbPointerDown}
          >
            <span
              className={`vl-csa-thumb-bar csa-bar-${orientation}${isHoverTrack || isDragging ? ' active' : ''}`}
            />
          </div>
        </div>
      )}
    </div>
  )
})
