import { createContext, useContext, type ReactNode } from 'react'

export type VlDockStyle = 'floating' | 'flush'

export const VL_DOCK_METRICS = {
  floatingMinSideMargin: 20,
  floatingMinBottomMargin: 12,
  expandedHeaderPad: 16,
  expandedButtonSize: 40,
  dockedButtonSize: 28,
  concentricExpandedTopRadius: 36,
} as const

export function vlConcentricFloatingTopRadius(
  headerPadding = VL_DOCK_METRICS.expandedHeaderPad,
  buttonSize = VL_DOCK_METRICS.expandedButtonSize,
): number {
  return headerPadding + buttonSize / 2
}

const DockStyleContext = createContext<VlDockStyle>('floating')

export function VlDockStyleProvider({
  style,
  children,
}: {
  style: VlDockStyle
  children: ReactNode
}) {
  return <DockStyleContext.Provider value={style}>{children}</DockStyleContext.Provider>
}

export function useDockStyle(fallback: VlDockStyle = 'floating'): VlDockStyle {
  const ctx = useContext(DockStyleContext)
  return ctx ?? fallback
}
