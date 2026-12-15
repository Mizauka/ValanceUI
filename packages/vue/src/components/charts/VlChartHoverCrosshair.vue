<script lang="ts">
export interface VlChartHoverDot {
  color: string
  y: number
}
</script>

<script setup lang="ts">
defineProps<{
  padTop: number
  baseY: number
  hoverX: number
  dots?: readonly VlChartHoverDot[]
}>()
</script>

<template>
  <svg class="vl-chart-crosshair-svg" aria-hidden="true">
    <line
      class="vl-crosshair-line"
      :x1="hoverX"
      :y1="padTop"
      :x2="hoverX"
      :y2="baseY"
    />
    <circle
      v-for="(dot, i) in dots ?? []"
      :key="i"
      class="vl-crosshair-dot"
      :cx="hoverX"
      :cy="dot.y"
      r="4.5"
      :fill="dot.color"
    />
  </svg>
</template>

<style scoped>
.vl-chart-crosshair-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: visible;
}

.vl-crosshair-line {
  stroke: var(--text-secondary);
  stroke-opacity: 0.65;
  stroke-width: 1;
}

.vl-crosshair-dot {
  stroke: var(--bg-base);
  stroke-width: 2;
}
</style>
