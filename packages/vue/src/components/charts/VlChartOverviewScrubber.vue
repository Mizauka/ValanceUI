<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { vlResolveCssVar, vlSetupHiDpiCanvas } from './vlChartCanvasUtils'

const props = withDefaults(
  defineProps<{
    fullExtent: readonly [number, number]
    viewRange: readonly [number, number]
    previewTimes?: readonly number[]
    previewValues?: readonly number[]
    yMax?: number
    tone?: 'primary' | 'secondary'
  }>(),
  {
    previewTimes: () => [],
    previewValues: () => [],
    yMax: 1,
    tone: 'primary',
  },
)

const emit = defineEmits<{
  (e: 'range-change', next: [number, number]): void
}>()

const hostRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const width = ref(280)
const mode = ref<'none' | 'pan' | 'left' | 'right'>('none')

let ro: ResizeObserver | null = null
let startX = 0
let startRange: readonly [number, number] = [0, 1]

const fullSpan = computed(() => Math.max(1, props.fullExtent[1] - props.fullExtent[0]))

const boxMetrics = computed(() => {
  const leftRatio = Math.max(
    0,
    Math.min(1, (props.viewRange[0] - props.fullExtent[0]) / fullSpan.value),
  )
  const rightRatio = Math.max(
    0,
    Math.min(1, (props.viewRange[1] - props.fullExtent[0]) / fullSpan.value),
  )
  const w = Math.max(16, width.value)
  const boxL = leftRatio * w
  const boxR = Math.max(16, Math.min(w, Math.max(boxL + 16, rightRatio * w)))
  return { boxL, boxR, boxW: Math.max(16, boxR - boxL) }
})

function repaintPreview() {
  const canvas = canvasRef.value
  if (!canvas) return
  const w = Math.max(16, width.value)
  const h = 20
  const ctx = vlSetupHiDpiCanvas(canvas, w, h)
  if (!ctx) return
  ctx.clearRect(0, 0, w, h)

  const times = props.previewTimes
  const values = props.previewValues
  const n = Math.min(times.length, values.length)
  if (n < 2) return

  const [minH, maxH] = props.fullExtent
  const span = Math.max(1e-6, maxH - minH)
  let startIdx = 0
  while (startIdx < n - 1 && times[startIdx + 1]! < minH) startIdx++
  let endIdx = n - 1
  while (endIdx > startIdx && times[endIdx - 1]! > maxH) endIdx--
  if (endIdx <= startIdx) return

  const sliceCount = endIdx - startIdx + 1
  const stride = Math.max(1, Math.floor(sliceCount / 180))
  const denom = Math.max(1e-9, props.yMax)
  const strokeColor = vlResolveCssVar('--text-muted', '#78716c', hostRef.value)

  ctx.save()
  ctx.beginPath()
  let started = false
  const addPoint = (idx: number) => {
    const x = ((times[idx]! - minH) / span) * w
    const normY = Math.max(0, Math.min(1, values[idx]! / denom))
    const y = h - 2 - normY * (h - 4)
    if (!started) {
      ctx.moveTo(x, y)
      started = true
    } else {
      ctx.lineTo(x, y)
    }
  }
  for (let i = startIdx; i <= endIdx; i += stride) {
    addPoint(i)
  }
  if ((endIdx - startIdx) % stride !== 0) {
    addPoint(endIdx)
  }
  ctx.strokeStyle = strokeColor
  ctx.globalAlpha = 0.45
  ctx.lineWidth = 1.25
  ctx.stroke()
  ctx.restore()
}

function onPointerDown(e: PointerEvent) {
  if (e.pointerType === 'mouse' && e.button !== 0) return
  const rect = hostRef.value?.getBoundingClientRect()
  if (!rect) return
  hostRef.value?.setPointerCapture?.(e.pointerId)
  const lx = e.clientX - rect.left
  const { boxL, boxR } = boxMetrics.value
  if (Math.abs(lx - boxL) <= 10) {
    mode.value = 'left'
  } else if (Math.abs(lx - boxR) <= 10) {
    mode.value = 'right'
  } else {
    mode.value = 'pan'
  }
  startX = lx
  startRange = [props.viewRange[0], props.viewRange[1]]
}

function onPointerMove(e: PointerEvent) {
  if (mode.value === 'none') return
  const rect = hostRef.value?.getBoundingClientRect()
  if (!rect) return
  const lx = e.clientX - rect.left
  const deltaH = ((lx - startX) / Math.max(1, width.value)) * fullSpan.value
  const [sMin, sMax] = startRange
  const [fMin, fMax] = props.fullExtent

  if (mode.value === 'pan') {
    const widthH = sMax - sMin
    const nextMin = Math.max(fMin, Math.min(Math.max(fMin, fMax - widthH), sMin + deltaH))
    emit('range-change', [nextMin, nextMin + widthH])
  } else if (mode.value === 'left') {
    const nextMin = Math.max(fMin, Math.min(Math.max(fMin, sMax - 2), sMin + deltaH))
    emit('range-change', [nextMin, sMax])
  } else if (mode.value === 'right') {
    const nextMax = Math.max(Math.min(fMax, sMin + 2), Math.min(fMax, sMax + deltaH))
    emit('range-change', [sMin, nextMax])
  }
}

function onPointerEnd() {
  mode.value = 'none'
}

watch(
  [width, () => props.fullExtent, () => props.previewTimes, () => props.previewValues, () => props.yMax],
  () => {
    repaintPreview()
  },
  { flush: 'post' },
)

onMounted(() => {
  if (hostRef.value) {
    if (hostRef.value.clientWidth > 0) width.value = hostRef.value.clientWidth
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver((entries) => {
        const entry = entries[0]
        if (entry && entry.contentRect.width > 0) {
          width.value = entry.contentRect.width
        }
      })
      ro.observe(hostRef.value)
    }
  }
  repaintPreview()
})

onBeforeUnmount(() => {
  ro?.disconnect()
  ro = null
})
</script>

<template>
  <div
    ref="hostRef"
    class="vl-chart-scrubber shape-rect"
    :class="[`t-${tone}`, { 'is-active': mode !== 'none' }]"
    data-no-drawer-gesture="true"
    data-no-header-drag="true"
    data-no-sheet-drag="true"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerEnd"
    @pointercancel="onPointerEnd"
  >
    <canvas
      ref="canvasRef"
      class="vl-scrubber-canvas"
      :style="{ width: `${width}px`, height: '20px' }"
    />
    <div
      class="vl-scrubber-window shape-rect"
      :style="{
        left: `${boxMetrics.boxL}px`,
        width: `${boxMetrics.boxW}px`,
      }"
    >
      <span class="vl-scrubber-handle left shape-rect" aria-hidden="true" />
      <span class="vl-scrubber-handle right shape-rect" aria-hidden="true" />
    </div>
  </div>
</template>

<style scoped>
.vl-chart-scrubber {
  position: relative;
  height: 20px;
  width: 100%;
  overflow: hidden;
  background-color: var(--bg-activity);
  border-top: 1px solid var(--divider-hairline);
  border-bottom: 1px solid var(--divider-hairline);
  user-select: none;
  touch-action: none;
  cursor: grab;
  --vl-scrub-accent: var(--accent-primary);
  --vl-scrub-soft: var(--accent-primary-soft);
}

.vl-chart-scrubber.t-secondary {
  --vl-scrub-accent: var(--accent-secondary);
  --vl-scrub-soft: var(--accent-secondary-soft);
}

.vl-chart-scrubber.is-active {
  cursor: grabbing;
}

.vl-scrubber-canvas {
  display: block;
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.vl-scrubber-window {
  position: absolute;
  top: 0;
  bottom: 0;
  display: flex;
  justify-content: space-between;
  background-color: color-mix(in srgb, var(--vl-scrub-soft) 72%, transparent);
  border-top: 2px solid var(--vl-scrub-accent);
  border-bottom: 2px solid var(--vl-scrub-accent);
  pointer-events: none;
}

.vl-chart-scrubber.is-active .vl-scrubber-window {
  background-color: color-mix(in srgb, var(--vl-scrub-soft) 90%, transparent);
}

.vl-scrubber-handle {
  width: 8px;
  height: 100%;
  background-color: var(--vl-scrub-accent);
  flex-shrink: 0;
}
</style>
