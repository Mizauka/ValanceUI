<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  createVlChartStageMetrics,
  vlChartXToTimeH,
  vlComputeWheelZoomRange,
  vlSetupHiDpiCanvas,
  type VlChartStageMetrics,
} from './vlChartCanvasUtils'

const props = withDefaults(
  defineProps<{
    stageHeight?: number
    minPlotHeight?: number
    padLeft?: number
    padRight?: number
    padTop?: number
    padBottom?: number
    isMobile?: boolean
    viewRange: readonly [number, number]
    maxZoomSpanHours?: number
    /** Optional Canvas2D draw callback invoked whenever metrics or paintVersion change. */
    paint?: (ctx: CanvasRenderingContext2D, metrics: VlChartStageMetrics) => void
    /** Bump this token to force a Canvas repaint when external series data changes. */
    paintVersion?: number | string
  }>(),
  {
    stageHeight: 240,
    minPlotHeight: 120,
    padLeft: 56,
    padRight: 16,
    padTop: 22,
    padBottom: 28,
    isMobile: false,
    maxZoomSpanHours: 24 * 365,
    paint: undefined,
    paintVersion: 0,
  },
)

const emit = defineEmits<{
  (e: 'range-change', next: [number, number]): void
  (e: 'reset-zoom'): void
  (e: 'hover-change', timeH: number | null): void
}>()

const containerRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const chartW = ref(720)
const hoverTimeH = ref<number | null>(null)
const isPanning = ref(false)

let ro: ResizeObserver | null = null
let panStartX = 0
let panStartRange: readonly [number, number] = [0, 1]
let activePointers = new Map<number, { x: number; y: number }>()
let pinchStartDist = 0
let pinchStartSpan = 1
let pinchStartRange: readonly [number, number] = [0, 1]
let lastTapMs = 0

const metrics = computed<VlChartStageMetrics>(() => {
  const isNarrowChart = props.isMobile || chartW.value < 460
  const effPadLeft = isNarrowChart ? 46 : props.padLeft
  const effPadRight = isNarrowChart ? 10 : props.padRight
  const plotW = Math.max(120, chartW.value - effPadLeft - effPadRight)
  const plotH = Math.max(props.minPlotHeight, props.stageHeight - props.padTop - props.padBottom)
  return createVlChartStageMetrics({
    chartW: chartW.value,
    stageH: props.stageHeight,
    padLeft: effPadLeft,
    padRight: effPadRight,
    padTop: props.padTop,
    padBottom: props.padBottom,
    plotW,
    plotH,
    isNarrowChart,
    viewRange: props.viewRange,
  })
})

const hoverVisible = computed(
  () =>
    hoverTimeH.value !== null &&
    hoverTimeH.value >= props.viewRange[0] &&
    hoverTimeH.value <= props.viewRange[1],
)

const hoverX = computed(() =>
  hoverTimeH.value !== null ? metrics.value.mapX(hoverTimeH.value) : null,
)

function setHover(t: number | null) {
  if (hoverTimeH.value !== t) {
    hoverTimeH.value = t
    emit('hover-change', t)
  }
}

function updateHoverFromClientX(clientX: number) {
  const rect = containerRef.value?.getBoundingClientRect()
  if (!rect) return
  const localX = clientX - rect.left
  const m = metrics.value
  setHover(vlChartXToTimeH(localX, m.padLeft, m.plotW, m.viewRange))
}

function repaint() {
  if (!canvasRef.value || !props.paint) return
  const m = metrics.value
  const ctx = vlSetupHiDpiCanvas(canvasRef.value, m.chartW, m.stageH)
  if (!ctx) return
  ctx.clearRect(0, 0, m.chartW, m.stageH)
  props.paint(ctx, m)
}

function onWheel(e: WheelEvent) {
  const rect = containerRef.value?.getBoundingClientRect()
  if (!rect) return
  e.preventDefault()
  const localX = e.clientX - rect.left
  const m = metrics.value
  const next = vlComputeWheelZoomRange({
    deltaY: e.deltaY,
    localX,
    padLeft: m.padLeft,
    plotW: m.plotW,
    viewRange: m.viewRange,
    maxSpanHours: props.maxZoomSpanHours,
  })
  emit('range-change', next)
}

function onPointerDown(e: PointerEvent) {
  const el = containerRef.value
  if (!el) return
  if (e.pointerType === 'mouse' && e.button !== 0) return
  el.setPointerCapture?.(e.pointerId)
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY })

  if (activePointers.size >= 2) {
    const pts = Array.from(activePointers.values())
    pinchStartDist = Math.max(1, Math.abs(pts[0]!.x - pts[1]!.x))
    pinchStartRange = [props.viewRange[0], props.viewRange[1]]
    pinchStartSpan = pinchStartRange[1] - pinchStartRange[0]
    isPanning.value = false
    return
  }

  if (e.pointerType !== 'mouse' || props.isMobile) {
    const now = Date.now()
    if (now - lastTapMs < 300) {
      lastTapMs = 0
      emit('reset-zoom')
      return
    }
    lastTapMs = now
    updateHoverFromClientX(e.clientX)
  } else {
    isPanning.value = true
    panStartX = e.clientX
    panStartRange = [props.viewRange[0], props.viewRange[1]]
  }
}

function onPointerMove(e: PointerEvent) {
  if (activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }

  if (activePointers.size >= 2) {
    const pts = Array.from(activePointers.values())
    const dist = Math.max(1, Math.abs(pts[0]!.x - pts[1]!.x))
    const scaleVal = Math.max(0.2, dist / Math.max(1, pinchStartDist))
    const nextSpan = Math.max(2, Math.min(props.maxZoomSpanHours, pinchStartSpan / scaleVal))
    const mid = (pinchStartRange[0] + pinchStartRange[1]) / 2
    emit('range-change', [mid - nextSpan / 2, mid + nextSpan / 2])
    return
  }

  if (isPanning.value) {
    const dx = e.clientX - panStartX
    const span = panStartRange[1] - panStartRange[0]
    const shiftH = -(dx / Math.max(1, metrics.value.plotW)) * span
    emit('range-change', [panStartRange[0] + shiftH, panStartRange[1] + shiftH])
    return
  }

  if (e.pointerType === 'mouse' || activePointers.has(e.pointerId)) {
    updateHoverFromClientX(e.clientX)
  }
}

function onPointerUpOrCancel(e: PointerEvent) {
  activePointers.delete(e.pointerId)
  if (isPanning.value && activePointers.size === 0) {
    isPanning.value = false
  }
  if (e.pointerType !== 'mouse' && activePointers.size === 0) {
    setHover(null)
  }
}

function onPointerLeave(e: PointerEvent) {
  if (e.pointerType === 'mouse' && !isPanning.value) {
    setHover(null)
  }
}

function onDoubleClick() {
  emit('reset-zoom')
}

watch(
  [metrics, () => props.paint, () => props.paintVersion],
  () => {
    repaint()
  },
  { flush: 'post' },
)

onMounted(() => {
  if (containerRef.value) {
    if (containerRef.value.clientWidth > 0) {
      chartW.value = containerRef.value.clientWidth
    }
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver((entries) => {
        const entry = entries[0]
        if (entry && entry.contentRect.width > 0) {
          chartW.value = entry.contentRect.width
        }
      })
      ro.observe(containerRef.value)
    }
  }
  repaint()
})

onBeforeUnmount(() => {
  ro?.disconnect()
  ro = null
  activePointers.clear()
})

defineExpose({ metrics, repaint })
</script>

<template>
  <div
    ref="containerRef"
    class="vl-chart-stage"
    :class="{ 'is-panning': isPanning }"
    :style="{ height: `${stageHeight}px` }"
    data-no-drawer-gesture="true"
    data-no-header-drag="true"
    data-no-sheet-drag="true"
    @wheel="onWheel"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUpOrCancel"
    @pointercancel="onPointerUpOrCancel"
    @pointerleave="onPointerLeave"
    @dblclick="onDoubleClick"
  >
    <canvas
      v-if="Boolean(props.paint)"
      ref="canvasRef"
      class="vl-chart-stage-canvas"
      :style="{ width: `${metrics.chartW}px`, height: `${metrics.stageH}px` }"
    />
    <slot :metrics="metrics" />
    <slot
      v-if="hoverVisible && hoverTimeH !== null && hoverX !== null"
      name="overlay"
      :metrics="metrics"
      :hover-time-h="hoverTimeH"
      :hover-x="hoverX"
    />
  </div>
</template>

<style scoped>
.vl-chart-stage {
  position: relative;
  width: 100%;
  overflow: hidden;
  background-color: var(--bg-base);
  user-select: none;
  touch-action: none;
  cursor: crosshair;
}

.vl-chart-stage.is-panning {
  cursor: grabbing;
}

.vl-chart-stage-canvas {
  display: block;
  position: absolute;
  inset: 0;
  pointer-events: none;
}
</style>
