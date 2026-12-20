import { createVlContext } from '../../kernel/context'
import type { MaybeSignalOrGetter } from '../../kernel/signal'

export type VlDockStyle = 'floating' | 'flush'

export const VL_DOCK_METRICS = {
  /** Minimum floating bottom/side margin on rounded-screen devices (iOS/mobile). */
  floatingMinSideMargin: 20,
  floatingMinBottomMargin: 12,
  /** Expanded floating sheet top corner = inner button radius (20px) + header padding (16px) = 36px. */
  expandedHeaderPad: 16,
  expandedButtonSize: 40,
  dockedButtonSize: 28,
  /** Concentric expanded floating top corner radius (independent of device corner radius). */
  concentricExpandedTopRadius: 36,
} as const

export function vlConcentricFloatingTopRadius(
  headerPadding = VL_DOCK_METRICS.expandedHeaderPad,
  buttonSize = VL_DOCK_METRICS.expandedButtonSize,
): number {
  return headerPadding + buttonSize / 2
}

export const DOCK_STYLE_CONTEXT = createVlContext<MaybeSignalOrGetter<VlDockStyle> | null>(
  'vl-dock-style',
  null,
)
