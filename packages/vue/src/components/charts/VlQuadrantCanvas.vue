<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useThemeMode } from '../../composables/useThemeMode'
import { hexToRgb } from '../../styles/colorEngine'
import { VL_CHART_FONT_FAMILY, vlResolveCssVar, vlSetupHiDpiCanvas } from './vlChartCanvasUtils'
import {
  computeVlQuadrantMetrics,
  quadrantDistance,
  vlQuadrantColor,
  type VlQuadrantLabels,
  type VlQuadrantMetrics,
  type VlQuadrantPalette,
  type VlQuadrantPoint,
  type VlQuadrantStroke,
  type VlQuadrantTrajectoryNode,
} from './vlQuadrantMath'

const props = withDefaults(
  defineProps<{
    points?: readonly VlQuadrantPoint[]
    strokes?: readonly VlQuadrantStroke[]
    overrideCentroid?: VlQuadrantPoint | null
    overrideSpread?: number | null
    trajectoryNodes?: readonly VlQuadrantTrajectoryNode[]
    interactive?: boolean
    labels?: VlQuadrantLabels
    borderRadius?: number
    showBorder?: boolean
    showCentroidReadout?: boolean
    height?: number
  }>(),
  {
    points: () => [],
    strokes: () => [],
    overrideCentroid: null,
    overrideSpread: null,
    trajectoryNodes: () => [],
    interactive: true,
    labels: () => ({}),
    borderRadius: 0,
    showBorder: false,
    showCentroidReadout: true,
    height: 220,
  },
)

const emit = defineEmits<{
  (e: 'point-added', point: VlQuadrantPoint): void
  (e: 'stroke-added', stroke: VlQuadrantStroke): void
  (e: 'metrics-change', metrics: VlQuadrantMetrics): void
}>()

const { resolvedTheme, accentScheme, surfaceMode } = useThemeMode()

const PAD = 14
const TAP_THRESHOLD_PX = 7

const hostRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const canvasW = ref(320)
const canvasH = ref(props.height)
const activeStroke = ref<VlQuadrantPoint[]>([])

let ro: ResizeObserver | null = null
let activePointerId: number | null = null
let lastLocalPos: { x: number; y: number } | null = null
let totalPixelTravel = 0

const computedMetrics = computed<VlQuadrantMetrics>(() => {
  const allStrokes: VlQuadrantStroke[] =
    activeStroke.value.length > 0
      ? [...props.strokes, { points: [...activeStroke.value] }]
      : [...props.strokes]
  return computeVlQuadrantMetrics({
    points: props.points,
    strokes: allStrokes,
  })
})

watch(
  computedMetrics,
  (m) => {
    emit('metrics-change', m)
  },
  { immediate: true },
)

function localToCoord(lx: number, ly: number): VlQuadrantPoint {
  const w = Math.max(1, canvasW.value - PAD * 2)
  const h = Math.max(1, canvasH.value - PAD * 2)
  const nx = Math.max(-1, Math.min(1, ((lx - PAD) / w) * 2 - 1))
  const ny = Math.max(-1, Math.min(1, 1 - ((ly - PAD) / h) * 2))
  return { x: nx, y: ny }
}

function toOffset(valence: number, arousal: number, w: number, h: number): [number, number] {
  const plotW = Math.max(1, w - PAD * 2)
  const plotH = Math.max(1, h - PAD * 2)
  const x = PAD + ((Math.max(-1, Math.min(1, valence)) + 1) * 0.5) * plotW
  const y = PAD + ((1 - Math.max(-1, Math.min(1, arousal))) * 0.5) * plotH
  return [x, y]
}

function colorWithAlpha(hexOrCss: string, alpha: number): string {
  const trimmed = hexOrCss.trim()
  if (trimmed.startsWith('#')) {
    const { r, g, b } = hexToRgb(trimmed)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }
  return trimmed
}

function readPalette(): {
  palette: VlQuadrantPalette
  isDark: boolean
  bgActivity: string
  bgSurface: string
  bgElevated: string
  dividerHairline: string
  dividerStrong: string
  textPrimary: string
  textMuted: string
  successText: string
  infoText: string
  dangerText: string
} {
  const el = hostRef.value
  const primary = vlResolveCssVar('--accent-primary', '#d9534f', el)
  const success = vlResolveCssVar('--accent-success', '#2f9e66', el)
  const info = vlResolveCssVar('--accent-info', '#0284c7', el)
  const danger = vlResolveCssVar('--accent-danger', '#dc2626', el)
  const textMuted = vlResolveCssVar('--text-muted', '#78716c', el)
  return {
    palette: { primary, success, info, danger, textMuted },
    isDark: resolvedTheme.value === 'dark',
    bgActivity: vlResolveCssVar('--bg-activity', '#f3f1ec', el),
    bgSurface: vlResolveCssVar('--bg-surface', '#faf9f5', el),
    bgElevated: vlResolveCssVar('--bg-elevated', '#ffffff', el),
    dividerHairline: vlResolveCssVar('--divider-hairline', '#e7e3da', el),
    dividerStrong: vlResolveCssVar('--divider-strong', '#c8c2b6', el),
    textPrimary: vlResolveCssVar('--text-primary', '#241f1c', el),
    textMuted,
    successText: vlResolveCssVar('--accent-success-text', success, el),
    infoText: vlResolveCssVar('--accent-info-text', info, el),
    dangerText: vlResolveCssVar('--accent-danger-text', danger, el),
  }
}

function drawDashedArrow(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  color: string,
) {
  const vx = bx - ax
  const vy = by - ay
  const dist = Math.hypot(vx, vy)
  if (dist < 14) return
  const dx = vx / dist
  const dy = vy / dist
  const sx = ax + dx * 8
  const sy = ay + dy * 8
  const ex = bx - dx * 9
  const ey = by - dy * 9

  ctx.save()
  ctx.beginPath()
  ctx.setLineDash([5, 4])
  ctx.strokeStyle = colorWithAlpha(color, 0.78)
  ctx.lineWidth = 1.6
  ctx.lineCap = 'round'
  ctx.moveTo(sx, sy)
  ctx.lineTo(ex, ey)
  ctx.stroke()

  ctx.setLineDash([])
  const px = -dy
  const py = dx
  ctx.beginPath()
  ctx.moveTo(ex, ey)
  ctx.lineTo(ex - dx * 6.5 + px * 3.8, ey - dy * 6.5 + py * 3.8)
  ctx.lineTo(ex - dx * 6.5 - px * 3.8, ey - dy * 6.5 - py * 3.8)
  ctx.closePath()
  ctx.fillStyle = colorWithAlpha(color, 0.9)
  ctx.fill()
  ctx.restore()
}

function paint() {
  const canvas = canvasRef.value
  if (!canvas) return
  const w = Math.max(1, canvasW.value)
  const h = Math.max(1, canvasH.value)
  const ctx = vlSetupHiDpiCanvas(canvas, w, h)
  if (!ctx) return

  const theme = readPalette()
  const { palette, isDark } = theme

  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = theme.bgActivity
  ctx.fillRect(0, 0, w, h)

  const plotW = Math.max(1, w - PAD * 2)
  const plotH = Math.max(1, h - PAD * 2)
  const cx = PAD + plotW * 0.5
  const cy = PAD + plotH * 0.5
  const halfW = plotW * 0.5
  const halfH = plotH * 0.5

  // 1. Soft overlapping radial corner washes
  const washAlpha = isDark ? 0.17 : 0.13
  const washR = Math.max(w, h) * 0.78
  const drawWash = (ox: number, oy: number, color: string) => {
    const grad = ctx.createRadialGradient(ox, oy, 0, ox, oy, washR)
    grad.addColorStop(0, colorWithAlpha(color, washAlpha))
    grad.addColorStop(0.48, colorWithAlpha(color, washAlpha * 0.32))
    grad.addColorStop(1, colorWithAlpha(color, 0))
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
  }
  drawWash(w, 0, palette.success)
  drawWash(w, h, palette.info)
  drawWash(0, 0, palette.danger)
  drawWash(0, h, palette.primary)

  // 2. Concentric guide rings + soft hairline axes
  ctx.save()
  ctx.strokeStyle = colorWithAlpha(theme.dividerHairline, isDark ? 0.35 : 0.5)
  ctx.lineWidth = 0.75
  for (const frac of [0.5, 1.0]) {
    ctx.beginPath()
    ctx.ellipse(cx, cy, halfW * frac, halfH * frac, 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  ctx.strokeStyle = colorWithAlpha(theme.dividerStrong, isDark ? 0.45 : 0.42)
  ctx.lineWidth = 0.9
  ctx.beginPath()
  ctx.moveTo(PAD, cy)
  ctx.lineTo(PAD + plotW, cy)
  ctx.moveTo(cx, PAD)
  ctx.lineTo(cx, PAD + plotH)
  ctx.stroke()
  ctx.restore()

  // 3. Corner labels
  const drawCornerLabel = (
    text: string | undefined,
    x: number,
    y: number,
    align: CanvasTextAlign,
    color: string,
  ) => {
    if (!text) return
    ctx.save()
    ctx.font = `600 10.5px ${VL_CHART_FONT_FAMILY}`
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.textBaseline = 'top'
    ctx.fillText(text, x, y)
    ctx.restore()
  }
  drawCornerLabel(
    props.labels.topRight,
    PAD + plotW - 4,
    PAD + 3,
    'right',
    colorWithAlpha(theme.successText, 0.72),
  )
  drawCornerLabel(
    props.labels.bottomRight,
    PAD + plotW - 4,
    PAD + plotH - 16,
    'right',
    colorWithAlpha(theme.infoText, 0.72),
  )
  drawCornerLabel(
    props.labels.topLeft,
    PAD + 4,
    PAD + 3,
    'left',
    colorWithAlpha(theme.dangerText, 0.72),
  )
  drawCornerLabel(
    props.labels.bottomLeft,
    PAD + 4,
    PAD + plotH - 16,
    'left',
    colorWithAlpha(theme.textMuted, 0.82),
  )

  const hasOverride = props.overrideCentroid !== null
  const hasAnyData = !computedMetrics.value.isEmpty || hasOverride
  const effectiveValence = hasOverride ? props.overrideCentroid!.x : computedMetrics.value.valence
  const effectiveArousal = hasOverride ? props.overrideCentroid!.y : computedMetrics.value.arousal
  const effectiveSpread = Math.max(
    0,
    Math.min(1, props.overrideSpread ?? computedMetrics.value.spread),
  )

  if (
    props.interactive &&
    !hasAnyData &&
    props.trajectoryNodes.length === 0 &&
    props.labels.emptyHint
  ) {
    ctx.save()
    ctx.font = `500 11.5px ${VL_CHART_FONT_FAMILY}`
    ctx.fillStyle = colorWithAlpha(theme.textMuted, 0.85)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(props.labels.emptyHint, cx, cy + 20, Math.max(60, w - 40))
    ctx.restore()
  }

  // 4. Drawn freehand strokes
  const drawStroke = (pts: readonly VlQuadrantPoint[], isActive = false) => {
    if (pts.length < 2) return
    const mid = pts[Math.floor(pts.length / 2)]!
    const strokeColor = vlQuadrantColor(mid.x, mid.y, palette)

    ctx.save()
    ctx.beginPath()
    const [fx, fy] = toOffset(pts[0]!.x, pts[0]!.y, w, h)
    ctx.moveTo(fx, fy)
    for (let i = 1; i < pts.length; i++) {
      const [ox, oy] = toOffset(pts[i]!.x, pts[i]!.y, w, h)
      ctx.lineTo(ox, oy)
    }
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = colorWithAlpha(strokeColor, isActive ? 0.24 : 0.16)
    ctx.lineWidth = 9
    ctx.stroke()

    ctx.strokeStyle = colorWithAlpha(strokeColor, isActive ? 0.95 : 0.82)
    ctx.lineWidth = 2.4
    ctx.stroke()
    ctx.restore()
  }

  for (const stroke of props.strokes) {
    drawStroke(stroke.points)
  }
  if (activeStroke.value.length >= 2) {
    drawStroke(activeStroke.value, true)
  } else if (activeStroke.value.length === 1) {
    const pt = activeStroke.value[0]!
    const [ox, oy] = toOffset(pt.x, pt.y, w, h)
    const c = vlQuadrantColor(pt.x, pt.y, palette)
    ctx.beginPath()
    ctx.arc(ox, oy, 7, 0, Math.PI * 2)
    ctx.fillStyle = colorWithAlpha(c, 0.25)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(ox, oy, 3.6, 0, Math.PI * 2)
    ctx.fillStyle = c
    ctx.fill()
  }

  // 5. Discrete tap points
  for (const pt of props.points) {
    const [ox, oy] = toOffset(pt.x, pt.y, w, h)
    const c = vlQuadrantColor(pt.x, pt.y, palette)
    ctx.beginPath()
    ctx.arc(ox, oy, 7.5, 0, Math.PI * 2)
    ctx.fillStyle = colorWithAlpha(c, 0.18)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(ox, oy, 4, 0, Math.PI * 2)
    ctx.fillStyle = c
    ctx.fill()
    ctx.strokeStyle = theme.bgSurface
    ctx.lineWidth = 1.4
    ctx.stroke()
  }

  // 6. Centroid reticle + spread dispersion halo
  if (hasAnyData && props.trajectoryNodes.length === 0) {
    const [mx, my] = toOffset(effectiveValence, effectiveArousal, w, h)
    const accent = vlQuadrantColor(effectiveValence, effectiveArousal, palette)

    if (effectiveSpread > 0.02) {
      const rx = Math.max(12, effectiveSpread * halfW)
      const ry = Math.max(12, effectiveSpread * halfH)
      ctx.save()
      ctx.beginPath()
      ctx.ellipse(mx, my, rx, ry, 0, 0, Math.PI * 2)
      ctx.fillStyle = colorWithAlpha(accent, 0.11)
      ctx.fill()
      ctx.setLineDash([5, 4])
      ctx.strokeStyle = colorWithAlpha(accent, 0.65)
      ctx.lineWidth = 1.3
      ctx.stroke()
      ctx.restore()
    }

    const arm = 8
    ctx.save()
    ctx.strokeStyle = accent
    ctx.lineWidth = 1.8
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(mx - arm, my)
    ctx.lineTo(mx - 3.5, my)
    ctx.moveTo(mx + 3.5, my)
    ctx.lineTo(mx + arm, my)
    ctx.moveTo(mx, my - arm)
    ctx.lineTo(mx, my - 3.5)
    ctx.moveTo(mx, my + 3.5)
    ctx.lineTo(mx, my + arm)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(mx, my, 4.5, 0, Math.PI * 2)
    ctx.fillStyle = accent
    ctx.fill()
    ctx.strokeStyle = theme.bgSurface
    ctx.lineWidth = 1.6
    ctx.stroke()
    ctx.restore()
  }

  // 7. Trajectory overlay
  if (props.trajectoryNodes.length > 0) {
    const offsets = props.trajectoryNodes.map((n) => toOffset(n.valence, n.arousal, w, h))
    for (let i = 0; i < offsets.length - 1; i++) {
      const a = offsets[i]!
      const b = offsets[i + 1]!
      const nodeB = props.trajectoryNodes[i + 1]!
      const c = nodeB.color ?? vlQuadrantColor(nodeB.valence, nodeB.arousal, palette)
      drawDashedArrow(ctx, a[0], a[1], b[0], b[1], c)
    }

    for (let i = 0; i < props.trajectoryNodes.length; i++) {
      const node = props.trajectoryNodes[i]!
      const [ox, oy] = offsets[i]!
      const c = node.color ?? vlQuadrantColor(node.valence, node.arousal, palette)
      const nodeSpread = node.spread ?? 0

      if (nodeSpread > 0.03) {
        const r = Math.max(9, nodeSpread * Math.min(halfW, halfH) * 0.55)
        ctx.beginPath()
        ctx.arc(ox, oy, r, 0, Math.PI * 2)
        ctx.fillStyle = colorWithAlpha(c, 0.14)
        ctx.fill()
      }

      ctx.beginPath()
      ctx.arc(ox, oy, 7, 0, Math.PI * 2)
      ctx.fillStyle = c
      ctx.fill()
      ctx.strokeStyle = theme.bgSurface
      ctx.lineWidth = 1.6
      ctx.stroke()

      ctx.save()
      ctx.font = `700 9px ${VL_CHART_FONT_FAMILY}`
      ctx.fillStyle = theme.bgSurface
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(i + 1), ox, oy + 0.5)
      ctx.restore()

      if (node.label) {
        ctx.save()
        ctx.font = `600 10px ${VL_CHART_FONT_FAMILY}`
        const metrics = ctx.measureText(node.label)
        const tw = metrics.width
        const th = 12
        const lx = Math.max(PAD + 2, Math.min(w - PAD - tw - 2, ox - tw / 2))
        const ly = Math.max(PAD + 2, Math.min(h - PAD - 14, oy - 19))
        ctx.fillStyle = colorWithAlpha(theme.bgElevated, 0.88)
        ctx.fillRect(lx - 4, ly - 1, tw + 8, th + 2)
        ctx.fillStyle = theme.textPrimary
        ctx.textAlign = 'left'
        ctx.textBaseline = 'top'
        ctx.fillText(node.label, lx, ly)
        ctx.restore()
      }
    }
  }
}

function getLocalPos(e: PointerEvent): { x: number; y: number } | null {
  const rect = hostRef.value?.getBoundingClientRect()
  if (!rect) return null
  return { x: e.clientX - rect.left, y: e.clientY - rect.top }
}

function onPointerDown(e: PointerEvent) {
  if (!props.interactive || activePointerId !== null) return
  if (e.pointerType === 'mouse' && e.button !== 0) return
  const local = getLocalPos(e)
  if (!local) return
  activePointerId = e.pointerId
  hostRef.value?.setPointerCapture?.(e.pointerId)
  lastLocalPos = local
  totalPixelTravel = 0
  activeStroke.value = [localToCoord(local.x, local.y)]
}

function onPointerMove(e: PointerEvent) {
  if (!props.interactive || e.pointerId !== activePointerId || activeStroke.value.length === 0) return
  const local = getLocalPos(e)
  if (!local) return
  if (lastLocalPos) {
    const delta = Math.hypot(local.x - lastLocalPos.x, local.y - lastLocalPos.y)
    if (delta < 2.5) return
    totalPixelTravel += delta
  }
  lastLocalPos = local
  activeStroke.value = [...activeStroke.value, localToCoord(local.x, local.y)]
}

function onPointerUp(e: PointerEvent) {
  if (!props.interactive || e.pointerId !== activePointerId) return
  activePointerId = null
  const captured = [...activeStroke.value]
  const wasTap = totalPixelTravel < TAP_THRESHOLD_PX || captured.length <= 2
  const local = getLocalPos(e)
  activeStroke.value = []
  lastLocalPos = null
  totalPixelTravel = 0
  if (captured.length === 0) return

  if (wasTap) {
    emit('point-added', captured[0]!)
  } else {
    if (local) {
      const endPt = localToCoord(local.x, local.y)
      if (quadrantDistance(captured[captured.length - 1]!, endPt) > 0.005) {
        captured.push(endPt)
      }
    }
    emit('stroke-added', { points: captured })
  }
}

function onPointerCancel(e: PointerEvent) {
  if (e.pointerId !== activePointerId) return
  activePointerId = null
  activeStroke.value = []
  lastLocalPos = null
  totalPixelTravel = 0
}

watch(
  [
    canvasW,
    canvasH,
    () => props.points,
    () => props.strokes,
    activeStroke,
    () => props.overrideCentroid,
    () => props.overrideSpread,
    () => props.trajectoryNodes,
    () => props.labels,
    resolvedTheme,
    accentScheme,
    surfaceMode,
  ],
  () => {
    paint()
  },
  { deep: true, flush: 'post' },
)

onMounted(() => {
  if (hostRef.value) {
    if (hostRef.value.clientWidth > 0) canvasW.value = hostRef.value.clientWidth
    if (hostRef.value.clientHeight > 0) canvasH.value = hostRef.value.clientHeight
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver((entries) => {
        const entry = entries[0]
        if (entry && entry.contentRect.width > 0 && entry.contentRect.height > 0) {
          canvasW.value = entry.contentRect.width
          canvasH.value = entry.contentRect.height
        }
      })
      ro.observe(hostRef.value)
    }
  }
  paint()
})

onBeforeUnmount(() => {
  ro?.disconnect()
  ro = null
})

defineExpose({ metrics: computedMetrics, repaint: paint })
</script>

<template>
  <div
    ref="hostRef"
    class="vl-quadrant-canvas"
    :class="{ 'is-interactive': interactive, 'has-border': showBorder }"
    :style="{
      height: `${height}px`,
      borderRadius: borderRadius > 0 ? `${borderRadius}px` : undefined,
    }"
    data-no-drawer-gesture="true"
    data-no-header-drag="true"
    data-no-sheet-drag="true"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerCancel"
  >
    <canvas
      ref="canvasRef"
      class="vl-quadrant-canvas-el"
      :style="{ width: `${canvasW}px`, height: `${canvasH}px` }"
    />
  </div>
</template>

<style scoped>
.vl-quadrant-canvas {
  position: relative;
  width: 100%;
  overflow: hidden;
  background-color: var(--bg-activity);
  user-select: none;
}

.vl-quadrant-canvas.is-interactive {
  touch-action: none;
  cursor: crosshair;
}

.vl-quadrant-canvas.has-border {
  border: 1px solid var(--divider-hairline);
}

.vl-quadrant-canvas-el {
  display: block;
  position: absolute;
  inset: 0;
  pointer-events: none;
}
</style>
