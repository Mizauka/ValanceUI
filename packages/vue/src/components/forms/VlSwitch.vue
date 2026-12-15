<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useViewportTier } from '../../composables/useViewportTier'
import { useMotionOverlay } from '../../composables/useMotionOverlay'
import { useThemeMode } from '../../composables/useThemeMode'
import { hexToRgb, rgbToHex, vlPressBrighten } from '../../styles/colorEngine'
import { prefersReducedMotion } from '../../styles/motion'
import {
  VL_SPRINGS,
  VlSpring,
  cancelSpringBatch,
  scheduleSpringBatch,
  vlRubberBand,
  type VlSpringSpec,
} from '../../styles/vlSpring'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    label?: string
    description?: string
    tone?: 'primary' | 'secondary'
    size?: 'sm' | 'md'
    disabled?: boolean
  }>(),
  {
    tone: 'primary',
    size: undefined,
    disabled: false,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

// Flutter 1:1 spring specs from `lib/src/forms/vl_switch.dart`
const LIFT_PRESS_SPRING: VlSpringSpec = { duration: 250, bounce: 0.16 }
const THUMB_SETTLE_SPRING: VlSpringSpec = { duration: 300, bounce: 0.18 }

const { isPhone } = useViewportTier({ phoneMaxWidth: 768 })
const { resolvedTheme, accentScheme, paletteId, surfaceMode, effectiveMonetSeed, monetHarmony } =
  useThemeMode()
const overlay = useMotionOverlay()

const effectiveSize = computed<'sm' | 'md'>(() => {
  if (props.size) return props.size
  return isPhone.value ? 'md' : 'sm'
})

// Exact Flutter metrics:
// sm: w=40, h=24, thumb=16 (rest 12..16, pressed 29.28), maxTravel=15, maxOverX=10, maxOverY=7
// md: w=56, h=32, thumb=24 (rest 20..24, pressed 39.04), maxTravel=23, maxOverX=14, maxOverY=10
// `baseD` is intentionally >= max pressed diameter so GPU transform ONLY downscales (<= 0.76),
// eliminating Chromium bitmap upscaling blur and jagged sub-pixel border aliasing.
const metrics = computed(() => {
  if (effectiveSize.value === 'sm') {
    return { w: 40, h: 24, thumb: 16, baseD: 40, maxTravel: 15, maxOverX: 10, maxOverY: 7 }
  }
  return { w: 56, h: 32, thumb: 24, baseD: 52, maxTravel: 23, maxOverX: 14, maxOverY: 10 }
})

const trackRef = ref<HTMLElement | null>(null)
const trackBgRef = ref<HTMLElement | null>(null)
const thumbRef = ref<HTMLElement | null>(null)
const thumbCircleRef = ref<SVGCircleElement | null>(null)

const dragging = ref(false)
const pressed = ref(false)
const displayChecked = ref(props.modelValue)

let hovering = false
let activePointerId: number | null = null
let pressDownX = 0
let pressDownY = 0
let dragStartPos = 0
let isDragActive = false
let activeZ: number | null = null
let suppressNextClick = false
let suppressTimer: ReturnType<typeof setTimeout> | null = null
let velocitySamples: Array<{ t: number; x: number }> = []

interface ResolvedSwitchColors {
  isDark: boolean
  bgChip: string
  bgHover: string
  dividerStrong: string
  textMuted: string
  accentBase: string
  accentInk: string
}

let cachedColors: ResolvedSwitchColors = {
  isDark: false,
  bgChip: '#E5E1D8',
  bgHover: '#DCD7CC',
  dividerStrong: '#C5BFA8',
  textMuted: '#78716C',
  accentBase: '#F9841A',
  accentInk: '#FFFFFF',
}

function cssColorToHex(raw: string, fallback: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return fallback
  if (trimmed.startsWith('#')) return trimmed
  const m = trimmed.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i)
  if (!m) return fallback
  return rgbToHex({ r: Number(m[1]), g: Number(m[2]), b: Number(m[3]) })
}

function readThemeColors(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  const el = trackRef.value ?? document.documentElement
  const cs = window.getComputedStyle(el)
  const isSecondary = props.tone === 'secondary'
  const isDark =
    resolvedTheme.value === 'dark' || document.documentElement.dataset.theme === 'dark'
  cachedColors = {
    isDark,
    bgChip: cssColorToHex(cs.getPropertyValue('--bg-chip'), isDark ? '#2B2B2E' : '#E5E1D8'),
    bgHover: cssColorToHex(cs.getPropertyValue('--bg-hover'), isDark ? '#38383C' : '#DCD7CC'),
    dividerStrong: cssColorToHex(
      cs.getPropertyValue('--divider-strong'),
      isDark ? '#4B4B50' : '#C5BFA8',
    ),
    textMuted: cssColorToHex(cs.getPropertyValue('--text-muted'), isDark ? '#9A9893' : '#78716C'),
    accentBase: cssColorToHex(
      cs.getPropertyValue(isSecondary ? '--accent-secondary' : '--accent-primary'),
      '#F9841A',
    ),
    accentInk: cssColorToHex(
      cs.getPropertyValue(isSecondary ? '--accent-secondary-ink' : '--accent-primary-ink'),
      '#FFFFFF',
    ),
  }
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const c = Math.max(0, Math.min(1, t))
  const a = hexToRgb(hexA)
  const b = hexToRgb(hexB)
  return rgbToHex({
    r: Math.round(a.r + (b.r - a.r) * c),
    g: Math.round(a.g + (b.g - a.g) * c),
    b: Math.round(a.b + (b.b - a.b) * c),
  })
}

function hexWithAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`
}

const posSpring = new VlSpring(props.modelValue ? 1 : 0, { rest: 1e-3 })
const liftSpring = new VlSpring(0, { rest: 1e-3 })
const followYSpring = new VlSpring(0, { rest: 0.08 })
const hoverSpring = new VlSpring(0, { rest: 1e-3 })

function paintDomFrame(): void {
  const m = metrics.value
  const reduced = prefersReducedMotion()
  const rawVal = posSpring.value
  const clampedVal = Math.max(0, Math.min(1, rawVal))
  const lift = reduced ? 0 : Math.max(0, Math.min(1.2, liftSpring.value))
  const lift01 = Math.max(0, Math.min(1, lift))
  const dy = reduced ? 0 : followYSpring.value

  const nextChecked = clampedVal >= 0.5
  if (displayChecked.value !== nextChecked) {
    displayChecked.value = nextChecked
  }

  const hasMotion =
    activePointerId !== null ||
    lift > 0.002 ||
    Math.abs(dy) > 0.05 ||
    rawVal < -0.005 ||
    rawVal > 1.005

  const trackEl = trackRef.value
  if (trackEl) {
    if (hasMotion && activeZ !== null) {
      trackEl.style.zIndex = String(activeZ)
    } else if (!hasMotion && activeZ !== null) {
      activeZ = null
      trackEl.style.zIndex = ''
    }
  }

  const c = cachedColors
  const trackBgEl = trackBgRef.value
  if (trackBgEl) {
    const baseFill = lerpHex(c.bgChip, c.accentBase, clampedVal)
    const fill =
      lift01 > 0.01
        ? vlPressBrighten(baseFill, { isDark: c.isDark, bgHover: c.bgHover, amount: lift01 * 0.65 })
        : baseFill
    const baseBorder = lerpHex(c.dividerStrong, c.accentBase, clampedVal)
    const borderColor =
      lift01 > 0.01
        ? vlPressBrighten(baseBorder, {
            isDark: c.isDark,
            bgHover: c.bgHover,
            amount: lift01 * 0.65,
          })
        : baseBorder
    trackBgEl.style.backgroundColor = fill
    trackBgEl.style.borderColor = borderColor
    trackBgEl.style.borderWidth = `${(1 + 2 * clampedVal).toFixed(2)}px`
  }

  const thumbEl = thumbRef.value
  if (thumbEl) {
    const travelSpan = m.w - 9 - m.thumb
    const draggedDiameter = m.h * 1.22

    // Resting thumb grows 12->16px (sm) or 20->24px (md) from OFF to ON;
    // swells uniformly to `h * 1.22` (larger than outer track height!) while pressed/dragged.
    const restSize = m.thumb - 4 + 4 * clampedVal
    const hoverT = reduced || props.disabled ? 0 : Math.max(0, Math.min(1, hoverSpring.value))
    const hoverSize = restSize * (1 + 0.08 * hoverT * Math.max(0, 1 - lift01))
    const targetDiameter = hoverSize + (draggedDiameter - hoverSize) * lift
    const baseD = m.baseD
    const gpuScale = Math.max(0.15, Math.min(1.0, targetDiameter / Math.max(1, baseD)))

    // Sub-pixel exact center matching Flutter: left = 5 + rawVal * travelSpan, size = restSize
    const restLeft = 5 + rawVal * travelSpan
    const centerX = restLeft + restSize / 2
    const centerY = m.h / 2 + dy
    const tx = centerX - baseD / 2
    const ty = centerY - baseD / 2

    const baseThumbColor = lerpHex(c.textMuted, c.accentInk, clampedVal)
    const offPressColor = vlPressBrighten(c.textMuted, { isDark: c.isDark, bgHover: c.bgHover })
    const thumbColor =
      lift01 * (1 - clampedVal) > 0.005
        ? lerpHex(baseThumbColor, offPressColor, lift01 * (1 - clampedVal))
        : baseThumbColor

    const thumbRimAlpha = Math.max(0, Math.min(1, lift01 * clampedVal))
    thumbEl.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${gpuScale.toFixed(4)})`

    const circle = thumbCircleRef.value
    if (circle) {
      circle.setAttribute('fill', thumbColor)
      if (thumbRimAlpha > 0.02) {
        const rimColor = vlPressBrighten(c.accentBase, {
          isDark: c.isDark,
          bgHover: c.bgHover,
          amount: lift01 * 0.65,
        })
        // Exact 1.5px screen-space vector stroke inside the outer 50-unit radius
        const strokeUnits = (1.5 / Math.max(8, targetDiameter)) * 100
        circle.setAttribute('r', (50 - strokeUnits / 2).toFixed(2))
        circle.setAttribute('stroke', hexWithAlpha(rimColor, thumbRimAlpha))
        circle.setAttribute('stroke-width', strokeUnits.toFixed(2))
      } else {
        circle.setAttribute('r', '50')
        circle.setAttribute('stroke', 'none')
        circle.setAttribute('stroke-width', '0')
      }
    }
  }
}

function schedulePaint(): void {
  scheduleSpringBatch(paintDomFrame)
}

posSpring.subscribe(schedulePaint)
liftSpring.subscribe(schedulePaint)
followYSpring.subscribe(schedulePaint)
hoverSpring.subscribe(schedulePaint)

function recordVelocitySample(clientX: number): void {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
  velocitySamples.push({ t: now, x: clientX })
  const cutoff = now - 100
  while (velocitySamples.length > 2 && velocitySamples[0]!.t < cutoff) {
    velocitySamples.shift()
  }
}

function computeVelocityPxPerSec(): number {
  if (velocitySamples.length < 2) return 0
  const first = velocitySamples[0]!
  const last = velocitySamples[velocitySamples.length - 1]!
  const dtSec = (last.t - first.t) / 1000
  if (dtSec < 0.004) return 0
  return (last.x - first.x) / dtSec
}

function detachWindowListeners(): void {
  if (typeof window === 'undefined') return
  window.removeEventListener('pointermove', onWindowMove)
  window.removeEventListener('pointerup', onWindowUp)
  window.removeEventListener('pointercancel', onWindowCancel)
}

function armSuppressClick(): void {
  suppressNextClick = true
  if (suppressTimer !== null) clearTimeout(suppressTimer)
  suppressTimer = setTimeout(() => {
    suppressNextClick = false
    suppressTimer = null
  }, 80)
}

function onRowPointerDown(e: PointerEvent): void {
  if (props.disabled || activePointerId !== null) return
  if (e.pointerType === 'mouse' && e.button !== 0) return
  const target = e.target as HTMLElement | null
  // Clicking the label/description text directly toggles on click without pulling the thumb
  if (e.isTrusted && target?.closest('.vl-switch-text')) return

  readThemeColors()
  activePointerId = e.pointerId
  pressDownX = e.clientX
  pressDownY = e.clientY
  dragStartPos = Math.max(0, Math.min(1, posSpring.value))
  isDragActive = false
  velocitySamples = []
  recordVelocitySample(e.clientX)

  pressed.value = true
  dragging.value = false
  activeZ = overlay.promote()

  if (typeof window !== 'undefined') {
    window.addEventListener('pointermove', onWindowMove, { passive: true })
    window.addEventListener('pointerup', onWindowUp)
    window.addEventListener('pointercancel', onWindowCancel)
  }

  if (!prefersReducedMotion()) {
    liftSpring.springTo(1, LIFT_PRESS_SPRING)
    paintDomFrame()
  }
}

function onWindowMove(e: PointerEvent): void {
  if (e.pointerId !== activePointerId || props.disabled) return
  recordVelocitySample(e.clientX)

  const dx = e.clientX - pressDownX
  const dy = e.clientY - pressDownY
  if (!isDragActive) {
    const slop = e.pointerType === 'mouse' || e.pointerType === 'pen' ? 2 : 5
    if (Math.hypot(dx, dy) < slop) return
    isDragActive = true
    dragging.value = true
    window.getSelection?.()?.removeAllRanges()
  }
  if (prefersReducedMotion()) return

  const m = metrics.value
  const rawPos = dragStartPos + dx / m.maxTravel
  const maxOvershootRatio = m.maxOverX / m.maxTravel
  let targetPos: number
  if (rawPos < 0) {
    targetPos = vlRubberBand(rawPos, maxOvershootRatio, 0.55)
  } else if (rawPos > 1) {
    targetPos = 1 + vlRubberBand(rawPos - 1, maxOvershootRatio, 0.55)
  } else {
    targetPos = rawPos
  }
  const targetY = vlRubberBand(dy * 0.34, m.maxOverY, 0.55)

  posSpring.springTo(targetPos, VL_SPRINGS.follow)
  followYSpring.springTo(targetY, VL_SPRINGS.track)
}

function finishPointer(e: PointerEvent | null, cancelled: boolean): void {
  if (activePointerId === null) return
  if (e && e.pointerId !== activePointerId) return

  const wasDragging = isDragActive
  const vx = computeVelocityPxPerSec()
  activePointerId = null
  isDragActive = false
  velocitySamples = []
  detachWindowListeners()
  pressed.value = false
  dragging.value = false

  if (cancelled) {
    const target = props.modelValue ? 1 : 0
    if (prefersReducedMotion()) {
      posSpring.jumpTo(target)
      followYSpring.jumpTo(0)
      liftSpring.jumpTo(0)
    } else {
      posSpring.springTo(target, VL_SPRINGS.edgeReturn)
      followYSpring.springTo(0, VL_SPRINGS.edgeReturn)
      liftSpring.springTo(0, VL_SPRINGS.lift, { endsOnArrival: true })
    }
    paintDomFrame()
    return
  }

  let shouldCommit = true
  let nextValue: boolean
  const m = metrics.value
  if (wasDragging && e) {
    const rawPos = dragStartPos + (e.clientX - pressDownX) / m.maxTravel
    if (Math.abs(vx) > 140) {
      nextValue = vx > 0
    } else {
      nextValue = rawPos >= 0.5
    }
  } else {
    if (e && trackRef.value && typeof trackRef.value.getBoundingClientRect === 'function') {
      const rect = trackRef.value.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        shouldCommit =
          e.clientX >= rect.left - 20 &&
          e.clientX <= rect.right + 20 &&
          e.clientY >= rect.top - 20 &&
          e.clientY <= rect.bottom + 20
      }
    }
    nextValue = !props.modelValue
  }

  armSuppressClick()
  const finalBool = shouldCommit ? nextValue : props.modelValue
  const target = finalBool ? 1 : 0

  if (prefersReducedMotion()) {
    posSpring.jumpTo(target)
    followYSpring.jumpTo(0)
    liftSpring.jumpTo(0)
  } else {
    const wasOvershot = posSpring.value < -0.01 || posSpring.value > 1.01
    posSpring.springTo(target, wasOvershot ? VL_SPRINGS.edgeReturn : THUMB_SETTLE_SPRING)
    followYSpring.springTo(0, VL_SPRINGS.edgeReturn)
    liftSpring.springTo(0, VL_SPRINGS.lift, { endsOnArrival: true })
  }
  paintDomFrame()

  if (shouldCommit && finalBool !== props.modelValue) {
    emit('update:modelValue', finalBool)
  }
}

function onWindowUp(e: PointerEvent): void {
  finishPointer(e, false)
}

function onWindowCancel(e: PointerEvent): void {
  finishPointer(e, true)
}

function onTrackHover(enter: boolean, e: PointerEvent): void {
  if (e.pointerType === 'touch') return
  if (hovering === enter) return
  hovering = enter
  if (prefersReducedMotion()) {
    hoverSpring.jumpTo(enter ? 1 : 0)
    paintDomFrame()
  } else {
    hoverSpring.springTo(enter ? 1 : 0, { duration: 150, bounce: 0 })
  }
}

function onRowClick(): void {
  if (props.disabled) return
  if (suppressNextClick) {
    suppressNextClick = false
    return
  }
  emit('update:modelValue', !props.modelValue)
}

watch(
  () => props.modelValue,
  (val) => {
    if (activePointerId !== null) return
    const target = val ? 1 : 0
    if (prefersReducedMotion()) {
      posSpring.jumpTo(target)
    } else {
      posSpring.springTo(target, THUMB_SETTLE_SPRING)
    }
    paintDomFrame()
  },
)

watch(
  () => props.disabled,
  (isDis) => {
    if (isDis && activePointerId !== null) {
      finishPointer(null, true)
    }
  },
)

watch(
  [
    effectiveSize,
    () => props.tone,
    resolvedTheme,
    accentScheme,
    paletteId,
    surfaceMode,
    effectiveMonetSeed,
    monetHarmony,
  ],
  () => {
    readThemeColors()
    paintDomFrame()
  },
  { flush: 'post' },
)

onMounted(() => {
  readThemeColors()
  paintDomFrame()
})

onBeforeUnmount(() => {
  if (suppressTimer !== null) clearTimeout(suppressTimer)
  detachWindowListeners()
  cancelSpringBatch(paintDomFrame)
  posSpring.dispose()
  liftSpring.dispose()
  followYSpring.dispose()
  hoverSpring.dispose()
})
</script>

<template>
  <button
    type="button"
    role="switch"
    class="vl-switch-row shape-rect"
    :class="{
      'is-disabled': disabled,
      'is-dragging': dragging,
      'has-text': Boolean(label || description),
    }"
    :aria-checked="modelValue"
    :disabled="disabled"
    data-no-drawer-gesture
    data-no-header-drag
    @pointerdown="onRowPointerDown"
    @click="onRowClick"
  >
    <span v-if="label || description" class="vl-switch-text">
      <span v-if="label" class="vl-switch-label">{{ label }}</span>
      <span v-if="description" class="vl-switch-desc">{{ description }}</span>
    </span>

    <span
      ref="trackRef"
      class="vl-switch-track"
      :class="[`sz-${effectiveSize}`, `t-${tone}`, { checked: displayChecked, dragging, pressed }]"
      aria-hidden="true"
      @pointerenter="onTrackHover(true, $event)"
      @pointerleave="onTrackHover(false, $event)"
    >
      <span ref="trackBgRef" class="vl-switch-track-bg" />
      <span ref="thumbRef" class="vl-switch-thumb">
        <svg class="vl-switch-thumb-svg" viewBox="0 0 100 100" aria-hidden="true">
          <circle ref="thumbCircleRef" cx="50" cy="50" r="50" />
        </svg>
      </span>
    </span>
  </button>
</template>

<style scoped>
.vl-switch-row {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  text-align: left;
  user-select: none;
  touch-action: pan-y;
}

.vl-switch-row:focus-visible {
  outline: none;
}

.vl-switch-row:focus-visible .vl-switch-track-bg {
  outline: 2px solid var(--accent-primary);
  outline-offset: 2px;
}

.vl-switch-row.has-text {
  width: 100%;
}

.vl-switch-row.is-disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.vl-switch-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.vl-switch-label {
  font-size: var(--ui-font-md);
  font-weight: 600;
  color: var(--text-primary);
}

.vl-switch-desc {
  font-size: var(--ui-font-xs);
  color: var(--text-muted);
  line-height: 1.4;
}

.vl-switch-track {
  position: relative;
  display: inline-block;
  flex-shrink: 0;
  overflow: visible;
  cursor: pointer;
  touch-action: none;
}

.vl-switch-track.dragging {
  cursor: grabbing;
}

.vl-switch-row.is-disabled .vl-switch-track {
  cursor: not-allowed;
}

.vl-switch-track.sz-sm {
  width: 40px;
  height: 24px;
  border-radius: 12px;
}

.vl-switch-track.sz-md {
  width: 56px;
  height: 32px;
  border-radius: 16px;
}

.vl-switch-track-bg {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-sizing: border-box;
  border: 1px solid var(--divider-strong);
  background-color: var(--bg-chip);
  pointer-events: none;
}

.vl-switch-track.checked.t-primary .vl-switch-track-bg {
  background-color: var(--accent-primary);
  border-color: var(--accent-primary);
  border-width: 3px;
}

.vl-switch-track.checked.t-secondary .vl-switch-track-bg {
  background-color: var(--accent-secondary);
  border-color: var(--accent-secondary);
  border-width: 3px;
}

.vl-switch-thumb {
  position: absolute;
  left: 0;
  top: 0;
  display: block;
  transform-origin: center center;
  will-change: transform;
  pointer-events: none;
}

.vl-switch-thumb-svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: var(--text-muted);
}

.vl-switch-track.sz-sm .vl-switch-thumb {
  width: 40px;
  height: 40px;
}

.vl-switch-track.sz-md .vl-switch-thumb {
  width: 52px;
  height: 52px;
}

.vl-switch-track.checked.t-primary .vl-switch-thumb-svg {
  fill: var(--accent-primary-ink);
}

.vl-switch-track.checked.t-secondary .vl-switch-thumb-svg {
  fill: var(--accent-secondary-ink);
}
</style>
