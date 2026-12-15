<script lang="ts">
import type { InjectionKey } from 'vue'

export interface VlMasonryItemEntry {
  id: string
  el: HTMLElement
  getColSpan: () => number
  order: number
}

export interface VlMasonryGridContext {
  register: (entry: VlMasonryItemEntry) => void
  unregister: (id: string) => void
  requestLayout: (animate?: boolean) => void
}

export const VL_MASONRY_KEY: InjectionKey<VlMasonryGridContext> = Symbol('vl-masonry-grid')
</script>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
import { prefersReducedMotion, scaledDuration } from '../../styles/motion'

const props = withDefaults(
  defineProps<{
    totalCols?: number
    mainAxisSpacing?: number
    crossAxisSpacing?: number
  }>(),
  {
    totalCols: 2,
    mainAxisSpacing: 12,
    crossAxisSpacing: 12,
  },
)

const containerRef = ref<HTMLElement | null>(null)
const totalHeight = ref(0)

const entries = new Map<string, VlMasonryItemEntry>()
const lastPositions = new Map<string, { x: number; y: number }>()
let lastContainerWidth = -1
let lastCols = -1
let layoutPending = false
let resizeObserver: ResizeObserver | null = null
let itemObserver: ResizeObserver | null = null

function computeLayout(allowFlip: boolean): void {
  const host = containerRef.value
  if (!host) return
  const maxWidth = host.clientWidth
  if (maxWidth <= 0) return

  const cols = Math.max(1, props.totalCols)
  const crossGap = props.crossAxisSpacing
  const mainGap = props.mainAxisSpacing
  const colWidth = Math.max(0, (maxWidth - crossGap * (cols - 1)) / cols)

  const widthOrColsChanged =
    lastContainerWidth >= 0 &&
    (Math.abs(lastContainerWidth - maxWidth) > 1 || lastCols !== cols)
  const shouldFlip =
    allowFlip &&
    !widthOrColsChanged &&
    lastContainerWidth >= 0 &&
    !prefersReducedMotion()

  // Sort items by actual DOM order inside the grid container
  const domOrder = Array.from(host.children)
  const ordered = Array.from(entries.values()).sort(
    (a, b) => domOrder.indexOf(a.el) - domOrder.indexOf(b.el),
  )

  const colHeights = new Array<number>(cols).fill(0)
  const nextPositions = new Map<string, { x: number; y: number }>()

  for (const item of ordered) {
    const span = Math.max(1, Math.min(cols, Math.round(item.getColSpan())))
    const itemW = colWidth * span + crossGap * (span - 1)
    item.el.style.width = `${itemW.toFixed(2)}px`

    // 2D Skyline placement: pick the earliest window of `span` columns with minimal peak height
    let bestCol = 0
    let bestY = Infinity
    for (let c = 0; c <= cols - span; c++) {
      let peak = 0
      for (let k = c; k < c + span; k++) {
        if (colHeights[k]! > peak) peak = colHeights[k]!
      }
      if (peak < bestY - 0.5) {
        bestY = peak
        bestCol = c
      }
    }

    const x = bestCol * (colWidth + crossGap)
    const y = bestY
    nextPositions.set(item.id, { x, y })

    const measuredH = item.el.offsetHeight
    const nextBottom = y + measuredH + mainGap
    for (let k = bestCol; k < bestCol + span; k++) {
      colHeights[k] = nextBottom
    }
  }

  const maxH = colHeights.reduce((acc, h) => Math.max(acc, h), 0)
  totalHeight.value = maxH > 0 ? Math.max(0, maxH - mainGap) : 0

  const flipDur = scaledDuration(300)
  for (const item of ordered) {
    const pos = nextPositions.get(item.id)
    if (!pos) continue
    const prev = lastPositions.get(item.id)
    if (shouldFlip && prev && (Math.abs(prev.x - pos.x) > 0.5 || Math.abs(prev.y - pos.y) > 0.5)) {
      item.el.style.transition = `transform ${flipDur}ms cubic-bezier(0.16, 1, 0.3, 1)`
    } else if (shouldFlip && !prev) {
      item.el.style.transition = 'none'
      item.el.style.opacity = '0'
      item.el.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${(pos.y + 10).toFixed(2)}px, 0)`
      void item.el.offsetHeight
      item.el.style.transition = `transform ${flipDur}ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms cubic-bezier(0.16, 1, 0.3, 1)`
      item.el.style.opacity = '1'
      item.el.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`
      continue
    } else {
      item.el.style.transition = 'none'
    }
    item.el.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`
  }

  lastPositions.clear()
  for (const [id, pos] of nextPositions) {
    lastPositions.set(id, pos)
  }
  lastContainerWidth = maxWidth
  lastCols = cols
}

function scheduleLayout(animate = true): void {
  if (layoutPending) return
  layoutPending = true
  nextTick(() => {
    layoutPending = false
    computeLayout(animate)
  })
}

provide(VL_MASONRY_KEY, {
  register(entry) {
    entries.set(entry.id, entry)
    itemObserver?.observe(entry.el)
    scheduleLayout(true)
  },
  unregister(id) {
    const prev = entries.get(id)
    if (prev) itemObserver?.unobserve(prev.el)
    entries.delete(id)
    lastPositions.delete(id)
    scheduleLayout(true)
  },
  requestLayout(animate = true) {
    scheduleLayout(animate)
  },
})

watch(
  () => [props.totalCols, props.mainAxisSpacing, props.crossAxisSpacing],
  () => scheduleLayout(false),
)

onMounted(() => {
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => computeLayout(false))
    if (containerRef.value) resizeObserver.observe(containerRef.value)
    itemObserver = new ResizeObserver(() => scheduleLayout(false))
    for (const entry of entries.values()) {
      itemObserver.observe(entry.el)
    }
  }
  scheduleLayout(false)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  itemObserver?.disconnect()
  entries.clear()
  lastPositions.clear()
})

defineExpose({
  relayout: () => computeLayout(false),
})
</script>

<template>
  <div
    ref="containerRef"
    class="vl-masonry-grid"
    :style="{ height: totalHeight > 0 ? `${totalHeight}px` : undefined }"
  >
    <slot />
  </div>
</template>

<style scoped>
.vl-masonry-grid {
  position: relative;
  width: 100%;
  min-width: 0;
}
</style>
