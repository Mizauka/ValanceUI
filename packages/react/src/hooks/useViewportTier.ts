import { useEffect, useState } from 'react'

export type ViewportTier = 'desktop' | 'tablet' | 'phone'

export interface ViewportTierOptions {
  /** Breakpoint above which viewport is desktop (alias for dualMaxWidth). Default 1080. */
  desktopMin?: number
  /** Breakpoint at or below which viewport is phone (alias for phoneMaxWidth). Default 640. */
  phoneMax?: number
  /** Vue-compatible alias for phoneMax. */
  phoneMaxWidth?: number
  /** Vue-compatible alias for desktopMin. */
  dualMaxWidth?: number
}

function readViewport(desktopMin: number, phoneMax: number): { width: number; tier: ViewportTier } {
  const width = typeof window !== 'undefined' ? window.innerWidth : desktopMin + 1
  const tier: ViewportTier =
    width <= phoneMax ? 'phone' : width <= desktopMin ? 'tablet' : 'desktop'
  return { width, tier }
}

export function useViewportTier(options?: ViewportTierOptions) {
  const desktopMin = options?.dualMaxWidth ?? options?.desktopMin ?? 1080
  const phoneMax = options?.phoneMaxWidth ?? options?.phoneMax ?? 640

  const [state, setState] = useState(() => readViewport(desktopMin, phoneMax))

  useEffect(() => {
    if (typeof window === 'undefined') return
    const update = () => setState(readViewport(desktopMin, phoneMax))
    update()
    window.addEventListener('resize', update, { passive: true })
    return () => window.removeEventListener('resize', update)
  }, [desktopMin, phoneMax])

  return {
    viewportWidth: state.width,
    viewportTier: state.tier,
    isDesktop: state.tier === 'desktop',
    isTablet: state.tier === 'tablet',
    isDual: state.tier === 'tablet',
    isPhone: state.tier === 'phone',
    isMobile: state.tier === 'phone',
  }
}
