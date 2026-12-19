import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

export interface SplitResizeOptions {
  initialWidth: number
  minWidth?: number
  maxWidth?: number
  side?: 'left' | 'right'
  storageKey?: string
  onResize?: (width: number) => void
}

export function useSplitResize(options: SplitResizeOptions) {
  const minW = options.minWidth ?? 180
  const maxW = options.maxWidth ?? 560
  const side = options.side ?? 'left'

  const [width, setWidth] = useState<number>(() => {
    if (options.storageKey && typeof localStorage !== 'undefined') {
      try {
        const raw = Number(localStorage.getItem(options.storageKey))
        if (!Number.isNaN(raw) && raw >= minW && raw <= maxW) return raw
      } catch {
        // ignore
      }
    }
    return Math.min(maxW, Math.max(minW, options.initialWidth))
  })

  const [dragging, setDragging] = useState(false)
  const startXRef = useRef(0)
  const startWRef = useRef(width)
  const onResizeRef = useRef(options.onResize)
  onResizeRef.current = options.onResize

  useEffect(() => {
    if (!dragging) return
    const onMove = (e: PointerEvent) => {
      const delta = side === 'left' ? e.clientX - startXRef.current : startXRef.current - e.clientX
      const next = Math.min(maxW, Math.max(minW, Math.round(startWRef.current + delta)))
      setWidth(next)
      onResizeRef.current?.(next)
    }
    const onUp = () => {
      setDragging(false)
      if (options.storageKey && typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem(options.storageKey, String(startWRef.current))
        } catch {
          // ignore
        }
      }
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [dragging, maxW, minW, options.storageKey, side])

  useEffect(() => {
    startWRef.current = width
  }, [width])

  const onHandlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      e.preventDefault()
      startXRef.current = e.clientX
      startWRef.current = width
      setDragging(true)
    },
    [width],
  )

  return {
    width,
    setWidth,
    dragging,
    onHandlePointerDown,
  }
}
