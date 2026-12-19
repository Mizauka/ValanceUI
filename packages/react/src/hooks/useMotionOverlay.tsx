import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

export interface VlMotionOverlayContext {
  active: boolean
  trigger: (durationMs?: number) => void
  setActive: (active: boolean) => void
}

const MotionOverlayContext = createContext<VlMotionOverlayContext | null>(null)

export function MotionOverlayProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState(false)

  const trigger = useCallback((durationMs = 260) => {
    setActive(true)
    if (typeof window !== 'undefined') {
      window.setTimeout(() => setActive(false), durationMs)
    }
  }, [])

  const value = useMemo<VlMotionOverlayContext>(
    () => ({ active, trigger, setActive }),
    [active, trigger],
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
  }
}
