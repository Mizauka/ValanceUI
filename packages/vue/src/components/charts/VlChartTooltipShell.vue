<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    hoverX: number
    chartWidth: number
    padLeft: number
    padTop: number
    isMobile?: boolean
    timeLabel: string
  }>(),
  {
    isMobile: false,
  },
)

const placementStyle = computed(() => {
  const edgeMargin = 8
  const cursorGap = 10
  const minLeft = props.padLeft + 4
  const availRight = props.chartWidth - (props.hoverX + cursorGap) - edgeMargin
  const availLeft = props.hoverX - cursorGap - minLeft
  const placeLeft = availLeft > availRight
  const sideAvail = placeLeft ? availLeft : availRight
  const totalAvail = Math.max(108, props.chartWidth - minLeft - edgeMargin)
  const maxW = Math.min(
    props.isMobile ? 196 : 224,
    Math.min(totalAvail, Math.max(128, sideAvail)),
  )

  const style: Record<string, string> = {
    top: `${props.padTop + 4}px`,
    maxWidth: `${Math.round(maxW)}px`,
  }

  if (placeLeft) {
    const rightPos = Math.min(
      Math.max(edgeMargin, props.chartWidth - props.hoverX + cursorGap),
      Math.max(edgeMargin, props.chartWidth - minLeft - maxW),
    )
    style.right = `${Math.round(rightPos)}px`
  } else {
    const leftPos = Math.min(
      Math.max(minLeft, props.hoverX + cursorGap),
      Math.max(minLeft, props.chartWidth - maxW - edgeMargin),
    )
    style.left = `${Math.round(leftPos)}px`
  }

  return style
})
</script>

<template>
  <div class="vl-chart-tooltip shape-rect" :style="placementStyle">
    <div class="vl-chart-tooltip-time">{{ timeLabel }}</div>
    <div class="vl-chart-tooltip-rows">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.vl-chart-tooltip {
  position: absolute;
  pointer-events: none;
  z-index: 5;
  padding: 7px 10px;
  background-color: color-mix(in srgb, var(--bg-base) 84%, transparent);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid var(--divider-strong);
  display: flex;
  flex-direction: column;
  width: max-content;
}

.vl-chart-tooltip-time {
  padding-bottom: 4px;
  margin-bottom: 4px;
  border-bottom: 1px solid var(--divider-hairline);
  font-size: 12.5px;
  font-weight: 800;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vl-chart-tooltip-rows {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
</style>
