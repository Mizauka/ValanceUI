import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'

export interface VlMotionOverlayContext {
  active: boolean
  trigger: (durationMs?: number) => void
  setActive: (active: boolean) => void
  /** Allocate a monotonically rising local z-index for elastic press/drag promotion. */
  promote: () => number
  /** Stage DOM element inside the enclosing VlMotionOverlay (mirrors Vue provideMotionOverlay). */
  stageEl: HTMLElement | null
}

let fallbackZ = 500

const MotionOverlayContext = createContext<VlMotionOverlayContext | null>(null)

export function MotionOverlayProvider({
  children,
  stageEl = null,
}: {
  children: ReactNode
  stageEl?: HTMLElement | null
}) {
  const [active, setActive] = useState(false)
  const zCounterRef = useRef(500)

  const trigger = useCallback((durationMs = 260) => {
    setActive(true)
    if (typeof window !== 'undefined') {
      window.setTimeout(() => setActive(false), durationMs)
    }
  }, [])

  const promote = useCallback(() => {
    zCounterRef.current += 1
    if (zCounterRef.current > 850) zCounterRef.current = 501
    return zCounterRef.current
  }, [])

  const value = useMemo<VlMotionOverlayContext>(
    () => ({ active, trigger, setActive, promote, stageEl }),
    [active, trigger, promote, stageEl],
  )

  return <MotionOverlayContext.Provider value={value}>{children}</MotionOverlayContext.Provider>
}

export function useMotionOverlay(): VlMotionOverlayContext {
  const ctx = useContext(MotionOverlayContext)
  if (ctx) return ctx
  return {
    active: false,
    trigger: () => {},
    setActive: () => {},
    promote: () => {
      fallbackZ += 1
      if (fallbackZ > 850) fallbackZ = 501
      return fallbackZ
    },
    stageEl: null,
  }
}
