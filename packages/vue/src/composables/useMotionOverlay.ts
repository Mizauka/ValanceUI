import { inject, provide, ref, type InjectionKey, type Ref } from 'vue'

export interface VlMotionOverlayContext {
  /** Monotonic z-index allocator scoped to the nearest VlMotionOverlay boundary. */
  promote: () => number
  /** Optional portal stage element inside this overlay boundary. */
  stageEl: Ref<HTMLElement | null>
  /** Whether a scoped VlMotionOverlay ancestor is present. */
  isScoped: boolean
}

const MOTION_OVERLAY_KEY: InjectionKey<VlMotionOverlayContext> = Symbol('vl-motion-overlay')

let globalZSeq = 100

/**
 * Provides a scoped motion-overlay stacking boundary.
 * Mirrors Flutter's `VlMotionOverlay`: elevated active/rebounding controls paint
 * above siblings inside the same surface without ever escaping above higher
 * stacking layers (PushPage, DockSheet, Sheet, Dialog, window chrome).
 */
export function provideMotionOverlay(stageEl: Ref<HTMLElement | null>): VlMotionOverlayContext {
  let localSeq = 10
  const ctx: VlMotionOverlayContext = {
    promote: () => {
      localSeq += 1
      return localSeq
    },
    stageEl,
    isScoped: true,
  }
  provide(MOTION_OVERLAY_KEY, ctx)
  return ctx
}

export function useMotionOverlay(): VlMotionOverlayContext {
  return inject(MOTION_OVERLAY_KEY, {
    promote: () => {
      globalZSeq += 1
      return globalZSeq
    },
    stageEl: ref<HTMLElement | null>(null),
    isScoped: false,
  })
}
