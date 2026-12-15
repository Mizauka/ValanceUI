<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, useSlots, type CSSProperties } from 'vue'
import { usePushDrawerGesture } from '../../composables/usePushDrawerGesture'
import { useBackHandler } from '../../composables/useBackNavigation'
import { useLocale } from '../../composables/useLocale'
import { prefersReducedMotion, useFocusMemory } from '../../styles/motion'
import VlMotionOverlay from '../primitives/VlMotionOverlay.vue'

const { messages } = useLocale()

const props = withDefaults(
  defineProps<{
    open: boolean
    rightOpen?: boolean
    drawerWidth?: number
    rightDrawerWidth?: number
    fullScreen?: boolean
    contained?: boolean
    disabled?: boolean
    ignoreSelector?: string
    scrimOpacity?: number
    contentCornerRadius?: number
    overlayParallaxProgress?: number
    backProgress?: number
    ariaLabel?: string
    rightAriaLabel?: string
  }>(),
  {
    rightOpen: false,
    fullScreen: false,
    contained: false,
    disabled: false,
    scrimOpacity: 0.28,
    contentCornerRadius: 0,
    overlayParallaxProgress: 0,
    backProgress: 0,
  },
)

const emit = defineEmits<{
  (e: 'update:open', open: boolean): void
  (e: 'update:rightOpen', open: boolean): void
  (e: 'drag-state', state: { progress: number; rightProgress: number; isDragging: boolean; velocity: number }): void
}>()

const slots = useSlots()
const hasRight = computed(() => Boolean(slots['right-drawer']))
const hasLeft = computed(() => Boolean(slots.drawer) || !hasRight.value)

const shellRef = ref<HTMLElement | null>(null)
const measuredHostWidth = ref(390)
const focusMem = useFocusMemory()

let resizeObserver: ResizeObserver | null = null

function measureWidth() {
  if (props.contained && shellRef.value && shellRef.value.clientWidth > 0) {
    measuredHostWidth.value = shellRef.value.clientWidth
  } else if (typeof window !== 'undefined') {
    measuredHostWidth.value = window.innerWidth
  }
}

const isFullScreenMode = computed(
  () => props.fullScreen && !props.contained && !(typeof props.drawerWidth === 'number' && props.drawerWidth > 0),
)

const resolvedDrawerWidth = computed(() => {
  if (typeof props.drawerWidth === 'number' && props.drawerWidth > 0) {
    return props.drawerWidth
  }
  if (isFullScreenMode.value) {
    return measuredHostWidth.value
  }
  if (props.contained) {
    return Math.min(340, Math.max(248, Math.round(measuredHostWidth.value * 0.84)))
  }
  return Math.min(400, Math.max(276, Math.round(measuredHostWidth.value * 0.86)))
})

const resolvedRightWidth = computed(() => {
  if (typeof props.rightDrawerWidth === 'number' && props.rightDrawerWidth > 0) {
    return props.rightDrawerWidth
  }
  return resolvedDrawerWidth.value
})

const isOpenRef = computed(() => props.open)
const isRightOpenRef = computed(() => props.rightOpen)
const enabledRef = computed(() => !props.disabled)

function closeDrawers() {
  if (props.open) emit('update:open', false)
  if (props.rightOpen) emit('update:rightOpen', false)
}

useBackHandler(
  computed(() => (props.open || props.rightOpen) && !props.contained && !props.disabled),
  () => {
    closeDrawers()
    return true
  },
  150,
)

const {
  progress,
  rightProgress,
  isDragging,
  velocity,
  onPointerDown,
  onClickCapture,
} = usePushDrawerGesture({
  isOpen: isOpenRef,
  setOpen: (val) => {
    if (val && props.rightOpen) emit('update:rightOpen', false)
    emit('update:open', val)
  },
  drawerWidth: resolvedDrawerWidth,
  hasLeft,
  isRightOpen: isRightOpenRef,
  setRightOpen: (val) => {
    if (val && props.open) emit('update:open', false)
    emit('update:rightOpen', val)
  },
  rightDrawerWidth: resolvedRightWidth,
  hasRight,
  enabled: enabledRef,
  ignoreSelector: props.ignoreSelector,
})

watch(
  () => props.open || props.rightOpen,
  (anyOpen, prev) => {
    if (anyOpen && !prev) focusMem.capture()
    else if (!anyOpen && prev) focusMem.restore()
  },
)

watch([progress, rightProgress, isDragging, velocity], () => {
  emit('drag-state', {
    progress: progress.value,
    rightProgress: rightProgress.value,
    isDragging: isDragging.value,
    velocity: velocity.value,
  })
})

const effectiveLeftProgress = computed(() =>
  Math.max(0, Math.min(1, progress.value * (1 - props.backProgress * 0.25))),
)

const drawerTransformStyle = computed<CSSProperties>(() => {
  const p = effectiveLeftProgress.value
  const reduced = prefersReducedMotion()
  const scale = reduced ? 1 : 0.92 + 0.08 * p
  const opacity = reduced ? 1 : 0.65 + 0.35 * p
  const offset = (p - 1) * resolvedDrawerWidth.value * (reduced ? 1 : 0.28)
  return {
    width: `${resolvedDrawerWidth.value}px`,
    opacity: p > 0.001 ? opacity : 0,
    transform: `translate3d(${offset.toFixed(2)}px, 0, 0) scale(${scale.toFixed(4)})`,
    pointerEvents: p > 0.02 ? 'auto' : 'none',
  }
})

const rightDrawerTransformStyle = computed<CSSProperties>(() => {
  const p = rightProgress.value
  const reduced = prefersReducedMotion()
  const scale = reduced ? 1 : 0.92 + 0.08 * p
  const opacity = reduced ? 1 : 0.65 + 0.35 * p
  const offset = (1 - p) * resolvedRightWidth.value * (reduced ? 1 : 0.28)
  return {
    width: `${resolvedRightWidth.value}px`,
    opacity: p > 0.001 ? opacity : 0,
    transform: `translate3d(${offset.toFixed(2)}px, 0, 0) scale(${scale.toFixed(4)})`,
    pointerEvents: p > 0.02 ? 'auto' : 'none',
  }
})

const pushedMainTransformStyle = computed<CSSProperties>(() => {
  const leftP = effectiveLeftProgress.value
  const rightP = rightProgress.value
  const parallax = props.overlayParallaxProgress * -18
  const offset =
    leftP * resolvedDrawerWidth.value -
    rightP * resolvedRightWidth.value +
    parallax
  const activeP = Math.max(leftP, rightP)
  const radius = props.contentCornerRadius > 0 && activeP > 0.001
    ? props.contentCornerRadius * Math.min(1, activeP * 3)
    : 0
  // Edge shadow cast by the pushed main surface onto the drawer underneath;
  // fades cleanly to 0 at fullScreen completion (p -> 1).
  const shadowStrength = activeP > 0.01
    ? (isFullScreenMode.value ? Math.sin(activeP * Math.PI) : activeP)
    : 0
  const style: CSSProperties = {
    transform: `translate3d(${offset.toFixed(2)}px, 0, 0)`,
    borderRadius: radius > 0 ? `${radius.toFixed(1)}px` : undefined,
  }
  if (shadowStrength > 0.01) {
    const dir = leftP >= rightP ? -1 : 1
    style.boxShadow = `${dir * 12}px 0 28px rgba(0, 0, 0, ${(shadowStrength * 0.2).toFixed(3)})`
  }
  return style
})

const effectiveScrimOpacity = computed(() => {
  if (isFullScreenMode.value) return 0
  return Math.max(effectiveLeftProgress.value, rightProgress.value) * props.scrimOpacity
})

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && (props.open || props.rightOpen) && !props.disabled) {
    closeDrawers()
  }
}

onMounted(() => {
  measureWidth()
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', measureWidth, { passive: true })
    window.addEventListener('keydown', onKeydown)
  }
  if (typeof ResizeObserver !== 'undefined' && shellRef.value) {
    resizeObserver = new ResizeObserver(measureWidth)
    resizeObserver.observe(shellRef.value)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  if (typeof window !== 'undefined') {
    window.removeEventListener('resize', measureWidth)
    window.removeEventListener('keydown', onKeydown)
  }
})

defineExpose({
  progress,
  rightProgress,
  isDragging,
  drawerWidth: resolvedDrawerWidth,
  rightDrawerWidth: resolvedRightWidth,
})
</script>

<template>
  <div
    ref="shellRef"
    class="vl-push-shell shape-rect"
    :class="{ contained, 'is-fullscreen-drawer': isFullScreenMode }"
    @pointerdown="onPointerDown"
    @click.capture="onClickCapture"
  >
    <div v-if="$slots['drawer-backdrop']" class="vl-drawer-backdrop-slot">
      <slot name="drawer-backdrop" />
    </div>

    <aside
      v-if="hasLeft"
      class="vl-push-drawer side-left shape-rect"
      :class="{ dragging: isDragging, contained, fullscreen: isFullScreenMode }"
      :style="drawerTransformStyle"
      :aria-hidden="!open && !isDragging"
      :aria-label="ariaLabel ?? messages.pushDrawer.leftAriaLabel"
    >
      <VlMotionOverlay class="vl-push-drawer-overlay">
        <slot name="drawer" />
      </VlMotionOverlay>
    </aside>

    <aside
      v-if="hasRight"
      class="vl-push-drawer side-right shape-rect"
      :class="{ dragging: isDragging, contained }"
      :style="rightDrawerTransformStyle"
      :aria-hidden="!rightOpen && !isDragging"
      :aria-label="rightAriaLabel ?? messages.pushDrawer.rightAriaLabel"
    >
      <VlMotionOverlay class="vl-push-drawer-overlay">
        <slot name="right-drawer" />
      </VlMotionOverlay>
    </aside>

    <div
      class="vl-push-stage vl-motion-shadow shape-rect"
      :class="{ dragging: isDragging }"
      :style="pushedMainTransformStyle"
    >
      <VlMotionOverlay class="vl-push-stage-overlay">
        <slot />
      </VlMotionOverlay>

      <div
        class="vl-drawer-scrim"
        :class="{ active: Math.max(progress, rightProgress) > 0.02, dragging: isDragging }"
        :style="{ opacity: effectiveScrimOpacity }"
        @click="closeDrawers"
      />
    </div>

    <slot name="overlay" />
  </div>
</template>

<style scoped>
.vl-push-shell {
  position: relative;
  width: 100vw;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background-color: var(--bg-sidebar, var(--bg-surface));
  touch-action: pan-y;
}

.vl-push-shell.contained {
  width: 100%;
  height: 100%;
  --vl-safe-top: 0px;
  --vl-safe-bottom: 0px;
  --vl-safe-left: 0px;
  --vl-safe-right: 0px;
}

.vl-drawer-backdrop-slot {
  position: absolute;
  inset: 0;
  z-index: 1;
}

.vl-push-drawer {
  position: absolute;
  top: 0;
  left: 0;
  bottom: 0;
  z-index: 10;
  display: flex;
  background-color: var(--bg-sidebar, var(--bg-surface));
  border-right: 1px solid var(--divider-hairline);
  transform-origin: center center;
  will-change: transform, opacity;
  backface-visibility: hidden;
  transition:
    transform 0.36s var(--ease-standard),
    opacity 0.28s var(--ease-standard);
}

.vl-push-drawer.fullscreen {
  border-right: none;
}

.vl-push-drawer-overlay {
  display: flex;
  flex: 1;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
}

.vl-push-drawer.side-right {
  left: auto;
  right: 0;
  border-right: none;
  border-left: 1px solid var(--divider-hairline);
}

.vl-push-drawer.dragging {
  transition: none;
}

.vl-push-drawer:not(.contained) > .vl-push-drawer-overlay > :not(.vl-activity-bar) {
  padding-top: var(--vl-safe-top, env(safe-area-inset-top, 0px));
}

.vl-push-stage {
  position: relative;
  width: 100%;
  height: 100%;
  z-index: 20;
  display: flex;
  flex-direction: column;
  background-color: var(--bg-base);
  will-change: transform;
  backface-visibility: hidden;
  overflow: hidden;
  transition:
    transform 0.36s var(--ease-standard),
    border-radius 0.28s var(--ease-standard),
    box-shadow 0.28s var(--ease-standard);
}

.vl-push-stage-overlay {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.vl-push-stage.dragging {
  transition: none;
}

.vl-drawer-scrim {
  position: absolute;
  inset: 0;
  background-color: #000000;
  opacity: 0;
  pointer-events: none;
  z-index: 50;
  backface-visibility: hidden;
  transition: opacity 0.32s var(--ease-standard);
}

.vl-drawer-scrim.dragging {
  transition: none;
}

.vl-drawer-scrim.active {
  pointer-events: auto;
}
</style>
