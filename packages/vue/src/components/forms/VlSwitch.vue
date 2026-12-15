<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch, type CSSProperties } from 'vue'
import { useViewportTier } from '../../composables/useViewportTier'
import { useMotionOverlay } from '../../composables/useMotionOverlay'
import { prefersReducedMotion } from '../../styles/motion'
import { VL_SPRINGS, VlSpring, vlRubberBand } from '../../styles/vlSpring'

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

const { isPhone } = useViewportTier({ phoneMaxWidth: 768 })
const overlay = useMotionOverlay()

const effectiveSize = computed<'sm' | 'md'>(() => {
  if (props.size) return props.size
  return isPhone.value ? 'md' : 'sm'
})

// Flutter parity: sm = 40x24 (thumb 16, travel 16), md = 56x32 (thumb 22, travel 24)
const maxTravelPx = computed(() => (effectiveSize.value === 'sm' ? 16 : 24))

const hovered = ref(false)
const pressed = ref(false)
const dragging = ref(false)
const activeZ = ref<number | null>(null)
const progressVal = ref(props.modelValue ? 1 : 0)
const liftVal = ref(0)
const overXVal = ref(0)
const overYVal = ref(0)

const progressSpring = new VlSpring(props.modelValue ? 1 : 0, { rest: 1e-3 })
const liftSpring = new VlSpring(0, { rest: 1e-3 })
const overXSpring = new VlSpring(0, { rest: 0.08 })
const overYSpring = new VlSpring(0, { rest: 0.08 })

function syncSprings(): void {
  progressVal.value = progressSpring.value
  liftVal.value = liftSpring.value
  overXVal.value = overXSpring.value
  overYVal.value = overYSpring.value
  if (!dragging.value && !pressed.value && liftVal.value < 0.01 && Math.abs(overXVal.value) < 0.05) {
    activeZ.value = null
  }
}

progressSpring.subscribe(syncSprings)
liftSpring.subscribe(syncSprings)
overXSpring.subscribe(syncSprings)
overYSpring.subscribe(syncSprings)

watch(
  () => props.modelValue,
  (val) => {
    if (dragging.value) return
    const target = val ? 1 : 0
    if (prefersReducedMotion()) {
      progressSpring.jumpTo(target)
    } else {
      progressSpring.springTo(target, VL_SPRINGS.travel)
    }
  },
)

let startX = 0
let startY = 0
let startTime = 0
let maxDeltaAbs = 0
let startChecked = false
let suppressNextClick = false

const displayChecked = computed(() => progressVal.value >= 0.5)

const trackStyle = computed<CSSProperties>(() => {
  const style: CSSProperties = {}
  if (activeZ.value !== null) {
    style.position = 'relative'
    style.zIndex = activeZ.value
  }
  return style
})

const thumbStyle = computed<CSSProperties>(() => {
  const px = progressVal.value * maxTravelPx.value + overXVal.value
  const py = overYVal.value
  const hoverScale = hovered.value && !pressed.value && !dragging.value ? 1.08 : 1
  const scale = hoverScale + (1.22 - hoverScale) * Math.max(0, Math.min(1, liftVal.value))
  return {
    transform: `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
  }
})

function onPointerDown(e: PointerEvent) {
  if (props.disabled) return
  if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return
  startX = e.clientX
  startY = e.clientY
  startTime = Date.now()
  maxDeltaAbs = 0
  startChecked = props.modelValue
  pressed.value = true
  dragging.value = true
  activeZ.value = overlay.promote()

  if (!prefersReducedMotion()) {
    liftSpring.springTo(1, VL_SPRINGS.lift)
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pointermove', onWindowMove)
    window.addEventListener('pointerup', onWindowUp)
    window.addEventListener('pointercancel', onWindowCancel)
  }
}

function onWindowMove(e: PointerEvent) {
  if (!dragging.value) return
  const dx = e.clientX - startX
  const dy = e.clientY - startY
  maxDeltaAbs = Math.max(maxDeltaAbs, Math.abs(dx))
  const span = maxTravelPx.value
  const base = startChecked ? 1 : 0
  const raw = base + dx / span
  const clamped = Math.max(0, Math.min(1, raw))
  const overPx = raw < 0 ? raw * span : raw > 1 ? (raw - 1) * span : 0

  progressSpring.jumpTo(clamped)
  if (!prefersReducedMotion()) {
    overXSpring.springTo(vlRubberBand(overPx, 6, 0.55), VL_SPRINGS.track)
    overYSpring.springTo(vlRubberBand(dy * 0.25, 5, 0.55), VL_SPRINGS.track)
  }
}

function cleanupListeners() {
  if (typeof window !== 'undefined') {
    window.removeEventListener('pointermove', onWindowMove)
    window.removeEventListener('pointerup', onWindowUp)
    window.removeEventListener('pointercancel', onWindowCancel)
  }
}

function finishDrag(e: PointerEvent | null, cancelled: boolean) {
  cleanupListeners()
  pressed.value = false
  if (!dragging.value) return

  const wasSwipe = !cancelled && maxDeltaAbs >= 5
  const ratio = progressVal.value
  const dx = e ? e.clientX - startX : 0
  const elapsedSec = Math.max(0.016, (Date.now() - startTime) / 1000)
  const velocityPxPerSec = dx / elapsedSec

  dragging.value = false

  if (!prefersReducedMotion()) {
    liftSpring.springTo(0, VL_SPRINGS.lift)
    overXSpring.springTo(0, VL_SPRINGS.edgeReturn)
    overYSpring.springTo(0, VL_SPRINGS.edgeReturn)
  } else {
    liftSpring.jumpTo(0)
    overXSpring.jumpTo(0)
    overYSpring.jumpTo(0)
  }

  if (wasSwipe) {
    suppressNextClick = true
    setTimeout(() => {
      suppressNextClick = false
    }, 40)

    let nextValue: boolean
    if (Math.abs(velocityPxPerSec) > 140) {
      nextValue = velocityPxPerSec > 0
    } else {
      nextValue = ratio >= 0.5
    }
    const target = nextValue ? 1 : 0
    if (prefersReducedMotion()) {
      progressSpring.jumpTo(target)
    } else {
      progressSpring.springTo(target, VL_SPRINGS.travel)
    }
    if (nextValue !== props.modelValue) {
      emit('update:modelValue', nextValue)
    }
  } else {
    const target = props.modelValue ? 1 : 0
    if (prefersReducedMotion()) {
      progressSpring.jumpTo(target)
    } else {
      progressSpring.springTo(target, VL_SPRINGS.travel)
    }
  }
}

function onWindowUp(e: PointerEvent) {
  finishDrag(e, false)
}

function onWindowCancel() {
  finishDrag(null, true)
}

function toggle() {
  if (props.disabled) return
  if (suppressNextClick) {
    suppressNextClick = false
    return
  }
  emit('update:modelValue', !props.modelValue)
}

onBeforeUnmount(() => {
  cleanupListeners()
  progressSpring.dispose()
  liftSpring.dispose()
  overXSpring.dispose()
  overYSpring.dispose()
})
</script>

<template>
  <button
    type="button"
    role="switch"
    class="vl-switch-row shape-rect"
    :class="{ 'is-disabled': disabled, 'is-dragging': dragging, 'has-text': Boolean(label || description) }"
    :aria-checked="modelValue"
    :disabled="disabled"
    data-no-drawer-gesture
    data-no-header-drag
    @pointerenter="hovered = true"
    @pointerleave="hovered = false"
    @pointerdown="onPointerDown"
    @click="toggle"
  >
    <span v-if="label || description" class="vl-switch-text">
      <span v-if="label" class="vl-switch-label">{{ label }}</span>
      <span v-if="description" class="vl-switch-desc">{{ description }}</span>
    </span>

    <span
      class="vl-switch-track"
      :class="[`sz-${effectiveSize}`, `t-${tone}`, { checked: displayChecked, dragging, pressed }]"
      :style="trackStyle"
      aria-hidden="true"
    >
      <span class="vl-switch-thumb" :style="thumbStyle" />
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

.vl-switch-row:focus-visible .vl-switch-track {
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
  font-weight: 700;
  color: var(--text-primary);
}

.vl-switch-desc {
  font-size: var(--ui-font-xs);
  color: var(--text-muted);
  line-height: 1.45;
}

.vl-switch-track {
  position: relative;
  display: inline-flex;
  align-items: center;
  padding: 4px;
  background-color: var(--bg-chip);
  border: 1px solid var(--divider-strong);
  flex-shrink: 0;
  cursor: grab;
  touch-action: pan-y;
  transition:
    background-color 0.2s var(--ease-decel),
    border-color 0.2s var(--ease-decel);
}

.vl-switch-track.dragging {
  cursor: grabbing;
}

.vl-switch-track.sz-sm {
  width: 40px;
  height: 24px;
  border-radius: 12px;
  padding: 3px;
}

.vl-switch-track.sz-md {
  width: 56px;
  height: 32px;
  border-radius: 16px;
  padding: 4px;
}

.vl-switch-thumb {
  background-color: var(--text-secondary);
  will-change: transform;
  transition: background-color 0.16s var(--ease-decel);
}

.vl-switch-track.sz-sm .vl-switch-thumb {
  width: 16px;
  height: 16px;
  border-radius: 8px;
}

.vl-switch-track.sz-md .vl-switch-thumb {
  width: 22px;
  height: 22px;
  border-radius: 11px;
}

.vl-switch-track.checked.t-primary {
  background-color: var(--accent-primary);
  border-color: var(--accent-primary);
}

.vl-switch-track.checked.t-primary.pressed {
  background-color: color-mix(in srgb, var(--accent-primary) 82%, #ffffff);
}

.vl-switch-track.checked.t-secondary {
  background-color: var(--accent-secondary);
  border-color: var(--accent-secondary);
}

.vl-switch-track.checked.t-secondary.pressed {
  background-color: color-mix(in srgb, var(--accent-secondary) 82%, #ffffff);
}

.vl-switch-track.checked.t-primary .vl-switch-thumb {
  background-color: var(--accent-primary-ink);
}

.vl-switch-track.checked.t-secondary .vl-switch-thumb {
  background-color: var(--accent-secondary-ink);
}
</style>
