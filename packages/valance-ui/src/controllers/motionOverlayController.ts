import { createVlContext } from '../kernel/context'
import { signal, type VlSignal } from '../kernel/signal'

export interface VlMotionOverlayContext {
  /** Monotonic z-index allocator scoped to the nearest VlMotionOverlay boundary. */
  promote: () => number
  /** Optional portal stage element inside this overlay boundary. */
  stageEl: VlSignal<HTMLElement | null>
  /** Whether a scoped VlMotionOverlay ancestor is present. */
  isScoped: boolean
}

let globalZSeq = 100
const fallbackStage = signal<HTMLElement | null>(null)

export const DEFAULT_MOTION_OVERLAY_CONTEXT: VlMotionOverlayContext = {
  promote: () => {
    globalZSeq += 1
    return globalZSeq
  },
  stageEl: fallbackStage,
  isScoped: false,
}

export const MOTION_OVERLAY_CONTEXT = createVlContext<VlMotionOverlayContext>(
  'vl-motion-overlay',
  DEFAULT_MOTION_OVERLAY_CONTEXT,
)

export function createScopedMotionOverlayContext(
  stageEl: VlSignal<HTMLElement | null> = signal<HTMLElement | null>(null),
): VlMotionOverlayContext {
  let localSeq = 10
  return {
    promote: () => {
      localSeq += 1
      return localSeq
    },
    stageEl,
    isScoped: true,
  }
}
