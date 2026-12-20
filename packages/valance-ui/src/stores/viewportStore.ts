import { computed, signal } from '../kernel/signal'

export type ViewportTier = 'phone' | 'dual' | 'desktop'
export type ReactViewportTier = 'phone' | 'tablet' | 'desktop'

export interface ViewportTierOptions {
  phoneMaxWidth?: number
  dualMaxWidth?: number
  /** React alias for phoneMaxWidth */
  phoneMax?: number
  /** React alias for dualMaxWidth */
  desktopMin?: number
  fallbackWidth?: number
}

export function detectViewportTier(
  width: number,
  phoneMaxWidth = 640,
  dualMaxWidth = 1080,
): ViewportTier {
  if (width <= phoneMaxWidth) return 'phone'
  if (width <= dualMaxWidth) return 'dual'
  return 'desktop'
}

export const globalViewportWidthSignal = signal<number>(
  typeof window !== 'undefined' ? window.innerWidth : 1280,
)

let resizeListenerInstalled = false

export function ensureGlobalViewportListener(): void {
  if (typeof window === 'undefined') return
  globalViewportWidthSignal.value = window.innerWidth
  if (resizeListenerInstalled) return
  resizeListenerInstalled = true
  window.addEventListener(
    'resize',
    () => {
      globalViewportWidthSignal.value = window.innerWidth
    },
    { passive: true },
  )
}

export function createViewportTierSignals(options?: ViewportTierOptions) {
  ensureGlobalViewportListener()
  const phoneMax = options?.phoneMaxWidth ?? options?.phoneMax ?? 640
  const dualMax = options?.dualMaxWidth ?? options?.desktopMin ?? 1080
  const tier = computed<ViewportTier>(() =>
    detectViewportTier(globalViewportWidthSignal.value, phoneMax, dualMax),
  )
  const isPhone = computed(() => tier.value === 'phone')
  const isDual = computed(() => tier.value === 'dual')
  const isDesktop = computed(() => tier.value === 'desktop')
  return {
    viewportWidth: globalViewportWidthSignal,
    tier,
    isPhone,
    isMobile: isPhone,
    isDual,
    isDesktop,
    sync: () => {
      if (typeof window !== 'undefined') {
        globalViewportWidthSignal.value = window.innerWidth
      }
    },
  }
}
