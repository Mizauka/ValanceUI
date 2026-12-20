import { rawEvent } from '../kernel/vnode'
import { signal, type VlSignal } from '../kernel/signal'

export interface ExpandableHeaderSignals {
  expanded: VlSignal<boolean>
  progress: VlSignal<number>
  scrolled: VlSignal<boolean>
  locked: VlSignal<boolean>
  setLocked: (next: boolean) => void
  setExpanded: (next: boolean) => void
  toggle: () => void
  expand: () => void
  collapse: () => void
  onScroll: (source: number | HTMLElement | Event | { target?: unknown }) => void
  onPointerDown: (e: PointerEvent | unknown) => void
  onPointerMove: (e: PointerEvent | unknown) => void
  onPointerUp: () => void
}

export function createExpandableHeaderController(
  options?: number | { initialExpanded?: boolean; pullDistancePx?: number },
): ExpandableHeaderSignals {
  const initialExpanded = typeof options === 'object' ? (options.initialExpanded ?? false) : false
  const pullDist = Math.max(
    24,
    typeof options === 'number' ? options : (options?.pullDistancePx ?? 56),
  )

  const expanded = signal(initialExpanded)
  const progress = signal(initialExpanded ? 1 : 0)
  const scrolled = signal(false)
  const locked = signal(false)

  let tracking = false
  let startY = 0
  let startExpanded = false

  function setLocked(next: boolean): void {
    locked.value = next
  }

  function setExpanded(next: boolean): void {
    expanded.value = next
    progress.value = next ? 1 : 0
  }

  function toggle(): void {
    setExpanded(!expanded.peek())
  }

  function onScroll(source: number | HTMLElement | Event | { target?: unknown }): void {
    if (locked.peek()) return
    let top = 0
    if (typeof source === 'number') {
      top = source
    } else if (typeof HTMLElement !== 'undefined' && source instanceof HTMLElement) {
      top = source.scrollTop
    } else if (source && typeof source === 'object' && 'target' in source) {
      const target = (source as { target?: HTMLElement | null }).target
      if (!target) return
      top = target.scrollTop ?? 0
    } else {
      return
    }
    scrolled.value = top > 2
    if (top > 12 && expanded.peek()) {
      setExpanded(false)
    }
  }

  function onPointerDown(ev: PointerEvent | unknown): void {
    if (locked.peek()) return
    const e = rawEvent<PointerEvent>(ev)
    const target = e.target as HTMLElement | null
    if (
      target?.closest(
        '[data-no-header-drag], input, textarea, select, canvas, .vl-slider, .vl-quadrant-canvas',
      )
    ) {
      tracking = false
      return
    }
    tracking = true
    startY = e.clientY
    startExpanded = expanded.peek()
  }

  function onPointerMove(ev: PointerEvent | unknown): void {
    if (!tracking || locked.peek()) return
    const e = rawEvent<PointerEvent>(ev)
    const dy = e.clientY - startY
    if (!startExpanded && !scrolled.peek() && dy > 6) {
      progress.value = Math.max(0, Math.min(1, dy / pullDist))
    } else if (startExpanded && dy < -6) {
      progress.value = Math.max(0, Math.min(1, 1 + dy / pullDist))
    }
  }

  function onPointerUp(): void {
    if (!tracking) return
    tracking = false
    setExpanded(progress.peek() >= 0.45)
  }

  return {
    expanded,
    progress,
    scrolled,
    locked,
    setLocked,
    setExpanded,
    toggle,
    expand: () => setExpanded(true),
    collapse: () => setExpanded(false),
    onScroll,
    onPointerDown,
    onPointerMove,
    onPointerUp,
  }
}
