import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

export interface NavScrubItemMetric {
  id: string
  offset: number
  size: number
}

export interface NavContainerFollowConfig {
  maxShift?: number
  scaleOnPress?: number
}

export interface NavScrubGestureOptions {
  orientation?: 'horizontal' | 'vertical'
  disabled?: boolean
  onSelect: (index: number) => void
  follow?: NavContainerFollowConfig
}

export function useNavScrubGesture(options: NavScrubGestureOptions) {
  const orientation = options.orientation ?? 'horizontal'
  const [scrubbing, setScrubbing] = useState(false)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const containerRef = useRef<HTMLElement | null>(null)

  const resolveIndexFromPoint = useCallback(
    (clientX: number, clientY: number, count: number) => {
      const el = containerRef.current
      if (!el || count <= 0) return null
      const rect = el.getBoundingClientRect()
      const ratio =
        orientation === 'horizontal'
          ? (clientX - rect.left) / Math.max(1, rect.width)
          : (clientY - rect.top) / Math.max(1, rect.height)
      return Math.max(0, Math.min(count - 1, Math.floor(ratio * count)))
    },
    [orientation],
  )

  const createHandlers = useCallback(
    (itemCount: number) => ({
      onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
        if (options.disabled) return
        containerRef.current = e.currentTarget
        e.currentTarget.setPointerCapture?.(e.pointerId)
        setScrubbing(true)
        const idx = resolveIndexFromPoint(e.clientX, e.clientY, itemCount)
        if (idx !== null) {
          setActiveIndex(idx)
          options.onSelect(idx)
        }
      },
      onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
        if (!scrubbing || options.disabled) return
        const idx = resolveIndexFromPoint(e.clientX, e.clientY, itemCount)
        if (idx !== null && idx !== activeIndex) {
          setActiveIndex(idx)
          options.onSelect(idx)
        }
      },
      onPointerUp: () => {
        setScrubbing(false)
        setActiveIndex(null)
      },
      onPointerCancel: () => {
        setScrubbing(false)
        setActiveIndex(null)
      },
    }),
    [activeIndex, options, resolveIndexFromPoint, scrubbing],
  )

  return {
    scrubbing,
    activeIndex,
    createHandlers,
  }
}
