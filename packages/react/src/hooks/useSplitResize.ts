import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

export interface SplitResizeOptions {
  initialWidth?: number
  minWidth?: number
  maxWidth?: number
  defaultWidth?: number
  side?: 'left' | 'right'
  storageKey?: string
  getWidth?: () => number
  setWidth?: (width: number) => void
  getMaxAllowed?: () => number
  onResize?: (width: number) => void
}

export function useSplitResize(options: SplitResizeOptions) {
  const minW = options.minWidth ?? 180
  const maxW = options.maxWidth ?? 560
  const side = options.side ?? 'left'
  const defaultW = options.defaultWidth ?? options.initialWidth ?? 288

  const [width, setWidthState] = useState<number>(() => {
    if (options.storageKey && typeof localStorage !== 'undefined') {
      try {
        const raw = Number(localStorage.getItem(options.storageKey))
        if (!Number.isNaN(raw) && raw >= minW && raw <= maxW) return raw
      } catch {
        // ignore
      }
    }
    return Math.min(maxW, Math.max(minW, defaultW))
  })

  const [dragging, setDragging] = useState(false)
  const startXRef = useRef(0)
  const startWRef = useRef(width)
  const lastCommittedRef = useRef(width)
  const optRef = useRef(options)
  optRef.current = options

  const commitWidth = useCallback((next: number) => {
    lastCommittedRef.current = next
    setWidthState(next)
    optRef.current.setWidth?.(next)
    optRef.current.onResize?.(next)
  }, [])

  useEffect(() => {
    if (!dragging) return
    if (typeof document !== 'undefined') {
      document.body.style.userSelect = 'none'
      document.body.style.cursor = 'col-resize'
    }
    const onMove = (e: PointerEvent) => {
      const o = optRef.current
      const curMin = o.minWidth ?? 180
      const curMax = o.getMaxAllowed ? Math.max(curMin, o.getMaxAllowed()) : (o.maxWidth ?? 560)
      const delta =
        (o.side ?? 'left') === 'left'
          ? e.clientX - startXRef.current
          : startXRef.current - e.clientX
      const next = Math.min(curMax, Math.max(curMin, Math.round(startWRef.current + delta)))
      commitWidth(next)
    }
    const onUp = () => {
      setDragging(false)
      if (typeof document !== 'undefined') {
        document.body.style.userSelect = ''
        document.body.style.cursor = ''
      }
      if (optRef.current.storageKey && typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem(optRef.current.storageKey, String(lastCommittedRef.current))
        } catch {
          // ignore
        }
      }
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.userSelect = ''
        document.body.style.cursor = ''
      }
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [dragging, commitWidth])

  const startDrag = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (e.button !== 0) return
      e.preventDefault()
      startXRef.current = e.clientX
      const currentW = optRef.current.getWidth ? optRef.current.getWidth() : width
      startWRef.current = currentW
      lastCommittedRef.current = currentW
      setDragging(true)
    },
    [width],
  )

  const resetWidth = useCallback(() => {
    const o = optRef.current
    const target = o.defaultWidth ?? o.initialWidth ?? 288
    commitWidth(target)
  }, [commitWidth])

  return {
    width,
    setWidth: commitWidth,
    dragging,
    isDragging: dragging,
    startDrag,
    onHandlePointerDown: startDrag,
    resetWidth,
    side,
  }
}
