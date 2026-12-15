import { inject, provide, ref, toRef, type InjectionKey, type MaybeRefOrGetter, type Ref } from 'vue'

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

const DOCK_STYLE_KEY: InjectionKey<Ref<VlDockStyle>> = Symbol('vl-dock-style')

/**
 * Provides a shared `VlDockStyle` ('floating' | 'flush') to descendant
 * `VlDockSheet` and `VlBottomDock` instances (mirrors Flutter `VlDockStyleScope`).
 */
export function provideDockStyle(style: MaybeRefOrGetter<VlDockStyle>): Ref<VlDockStyle> {
  const styleRef = toRef(style) as Ref<VlDockStyle>
  provide(DOCK_STYLE_KEY, styleRef)
  return styleRef
}

export function useDockStyle(fallback: VlDockStyle = 'floating'): Ref<VlDockStyle> {
  return inject(DOCK_STYLE_KEY, ref<VlDockStyle>(fallback))
}
