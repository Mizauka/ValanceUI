import { ref, type Ref } from 'vue'

export interface ExpandableHeaderController {
  expanded: Ref<boolean>
  /** Live expansion progress in [0..1] (0 = collapsed, 1 = expanded hero title). */
  progress: Ref<number>
  /** Whether the attached scroll container has scrolled past the top edge. */
  scrolled: Ref<boolean>
  setExpanded: (next: boolean) => void
  toggle: () => void
  onScroll: (el: HTMLElement | Event) => void
  onPointerDown: (e: PointerEvent) => void
  onPointerMove: (e: PointerEvent) => void
  onPointerUp: () => void
}

/**
 * Scroll- and pull-driven controller for `VlCollapsibleMobileBar`, mirroring
 * Flutter's `VlExpandableHeaderController`.
 *
 * Automatically suppresses expansion/collapse drags that originate inside
 * `[data-no-header-drag]`, sliders, inputs, or canvases (such as the 4-quadrant
 * mood canvas) so drawing/scrubbing never shifts the page vertically.
 */
export function useExpandableHeader(options?: {
  initialExpanded?: boolean
  pullDistancePx?: number
}): ExpandableHeaderController {
  const expanded = ref(options?.initialExpanded ?? false)
  const progress = ref(expanded.value ? 1 : 0)
  const scrolled = ref(false)
  const pullDist = Math.max(24, options?.pullDistancePx ?? 56)

  let tracking = false
  let startY = 0
  let startExpanded = false

  function setExpanded(next: boolean): void {
    expanded.value = next
    progress.value = next ? 1 : 0
  }

  function toggle(): void {
    setExpanded(!expanded.value)
  }

  function onScroll(source: HTMLElement | Event): void {
    const el = source instanceof HTMLElement ? source : (source.target as HTMLElement | null)
    if (!el) return
    const top = el.scrollTop
    scrolled.value = top > 2
    if (top > 12 && expanded.value) {
      setExpanded(false)
    }
  }

  function onPointerDown(e: PointerEvent): void {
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
    startExpanded = expanded.value
  }

  function onPointerMove(e: PointerEvent): void {
    if (!tracking) return
    const dy = e.clientY - startY
    if (!startExpanded && !scrolled.value && dy > 6) {
      progress.value = Math.max(0, Math.min(1, dy / pullDist))
    } else if (startExpanded && dy < -6) {
      progress.value = Math.max(0, Math.min(1, 1 + dy / pullDist))
    }
  }

  function onPointerUp(): void {
    if (!tracking) return
    tracking = false
    setExpanded(progress.value >= 0.45)
  }

  return {
    expanded,
    progress,
    scrolled,
    setExpanded,
    toggle,
    onScroll,
    onPointerDown,
    onPointerMove,
    onPointerUp,
  }
}
