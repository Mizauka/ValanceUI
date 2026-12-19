import { useRef } from 'react'

/**
 * Valance UI — Motion Curves, Durations, Reduced Motion, and Focus Memory
 * Ported 1:1 from ValanceUIFlutter `lib/src/theme/motion.dart`.
 */

export const VL_MOTION = {
  // Easing curves
  standard: 'cubic-bezier(0.4, 0, 0.2, 1)',
  decel: 'cubic-bezier(0.2, 0.6, 0.3, 1)',
  emphasizedDecel: 'cubic-bezier(0.2, 0.6, 0.3, 1)',
  emphasizedAccel: 'cubic-bezier(0.4, 0, 1, 1)',
  exit: 'cubic-bezier(0.4, 0, 1, 1)',
  nonlinear: 'cubic-bezier(0.2, 0.6, 0.3, 1)',
  slideH: 'cubic-bezier(0.32, 0.72, 0, 1)',
  continuity: 'cubic-bezier(0.32, 0.72, 0, 1)',
  ripple: 'cubic-bezier(0.4, 0, 0.2, 1)',
  settle: 'cubic-bezier(0.22, 1, 0.36, 1)',
  fadeTabCurve: 'ease-in-out',

  // Durations in milliseconds
  fast: 160,
  normal: 200,
  medium: 260,
  morph: 280,
  settleDuration: 340,
  shapeMorph: 380,
  slideDuration: 420,
  rippleDuration: 480,
  reducedFade: 150,
  staggerStep: 25,
  fadeTabDuration: 220,
} as const

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function isDesktopViewport(): boolean {
  if (typeof window === 'undefined') return true
  if (typeof window.matchMedia === 'function') {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    if (fine && window.innerWidth > 640) return true
  }
  return window.innerWidth > 1080
}

export function scaledDuration(
  mobileMs: number,
  options?: { isDesktop?: boolean; isKeyboard?: boolean; reduced?: boolean },
): number {
  const reduced = options?.reduced ?? prefersReducedMotion()
  if (reduced) return VL_MOTION.reducedFade
  const isDesktop = options?.isDesktop ?? isDesktopViewport()
  let factor = isDesktop ? 2 / 3 : 1
  if (options?.isKeyboard) factor *= 0.75
  return Math.round(Math.min(1200, Math.max(80, mobileMs * factor)))
}

/**
 * Captures the currently focused element before opening a transient overlay
 * (dialog, push page, sheet, popover, drawer) and restores focus on close.
 */
export class VlFocusMemory {
  private saved: HTMLElement | null = null

  capture(): void {
    if (typeof document === 'undefined') return
    const active = document.activeElement
    this.saved = active instanceof HTMLElement ? active : null
  }

  restore(): void {
    const target = this.saved
    this.saved = null
    if (!target || typeof document === 'undefined') return
    if (document.contains(target) && typeof target.focus === 'function') {
      try {
        target.focus({ preventScroll: true })
      } catch {
        target.focus()
      }
    }
  }

  clear(): void {
    this.saved = null
  }
}

export function useFocusMemory(): VlFocusMemory {
  const ref = useRef<VlFocusMemory | null>(null)
  if (!ref.current) ref.current = new VlFocusMemory()
  return ref.current
}
