import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

export interface PushDrawerGestureOptions {
  open: boolean
  drawerWidth: number
  disabled?: boolean
  onOpenChange: (open: boolean) => void
}

export function usePushDrawerGesture(options: PushDrawerGestureOptions) {
  const [dragOffset, setDragOffset] = useState<number | null>(null)
  const startRef = useRef<{ x: number; y: number; active: boolean } | null>(null)

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (options.disabled) return
      const target = e.target as HTMLElement | null
      if (target?.closest('[data-vl-gesture-ignore="true"], input, textarea, select, button, a')) {
        return
      }
      startRef.current = { x: e.clientX, y: e.clientY, active: false }
    },
    [options.disabled],
  )

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      const st = startRef.current
      if (!st) return
      const dx = e.clientX - st.x
      const dy = e.clientY - st.y
      if (!st.active) {
        if (Math.abs(dx) < 10 || Math.abs(dy) > Math.abs(dx) * 0.85) return
        if (!options.open && dx < 0) return
        if (options.open && dx > 0) return
        st.active = true
      }
      const base = options.open ? options.drawerWidth : 0
      const next = Math.max(0, Math.min(options.drawerWidth, base + dx))
      setDragOffset(next)
    },
    [options.drawerWidth, options.open],
  )

  const finish = useCallback(() => {
    const st = startRef.current
    startRef.current = null
    if (!st?.active || dragOffset === null) {
      setDragOffset(null)
      return
    }
    const threshold = options.drawerWidth * 0.35
    const nextOpen = options.open ? dragOffset > options.drawerWidth - threshold : dragOffset > threshold
    setDragOffset(null)
    if (nextOpen !== options.open) {
      options.onOpenChange(nextOpen)
    }
  }, [dragOffset, options])

  return {
    dragOffset,
    isDragging: dragOffset !== null,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: finish,
      onPointerCancel: finish,
    },
  }
}
