<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    minWidthForMultiCol?: number
    targetTileWidth?: number
    maxCols?: number
    spacing?: number
  }>(),
  {
    minWidthForMultiCol: 440,
    targetTileWidth: 220,
    maxCols: 4,
    spacing: 8,
  },
)

const gridRef = ref<HTMLElement | null>(null)
const containerWidth = ref<number | null>(null)
let ro: ResizeObserver | null = null

const resolvedCols = computed(() => {
  if (containerWidth.value === null) return null
  const w = containerWidth.value
  if (w < props.minWidthForMultiCol) return 1
  const raw = Math.floor(w / Math.max(1, props.targetTileWidth))
  return Math.max(1, Math.min(props.maxCols, raw))
})

const gridStyle = computed(() => {
  const cols = resolvedCols.value
  return {
    gap: `${props.spacing}px`,
    gridTemplateColumns:
      cols !== null
        ? `repeat(${cols}, minmax(0, 1fr))`
        : `repeat(auto-fit, minmax(${props.targetTileWidth}px, 1fr))`,
  }
})

onMounted(() => {
  if (typeof ResizeObserver === 'undefined' || !gridRef.value) return
  containerWidth.value = gridRef.value.clientWidth || null
  ro = new ResizeObserver((entries) => {
    const entry = entries[0]
    if (entry && entry.contentRect.width > 0) {
      containerWidth.value = entry.contentRect.width
    }
  })
  ro.observe(gridRef.value)
})

onBeforeUnmount(() => {
  ro?.disconnect()
  ro = null
})
</script>

<template>
  <div ref="gridRef" class="vl-metric-grid" :style="gridStyle">
    <slot />
  </div>
</template>

<style scoped>
.vl-metric-grid {
  display: grid;
  align-items: stretch;
  width: 100%;
}
</style>
