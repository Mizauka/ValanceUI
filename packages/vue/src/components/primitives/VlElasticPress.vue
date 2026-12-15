<script setup lang="ts">
import { ref } from 'vue'
import { useElasticPress, type VlElasticMotion } from '../../composables/useElasticPress'
import { useMotionOverlay } from '../../composables/useMotionOverlay'

const props = withDefaults(
  defineProps<{
    enabled?: boolean
    maxSwell?: number
    maxPull?: number
    applyTransform?: boolean
    transformAlignment?: string
    elevateWhileActive?: boolean
    captureDrag?: boolean
    block?: boolean
  }>(),
  {
    enabled: true,
    maxSwell: undefined,
    maxPull: 12,
    applyTransform: true,
    transformAlignment: 'center center',
    elevateWhileActive: true,
    captureDrag: true,
    block: false,
  },
)

const emit = defineEmits<{
  (e: 'pressed-change', pressed: boolean): void
  (e: 'motion-change', motion: VlElasticMotion): void
}>()

const hostRef = ref<HTMLElement | null>(null)
const overlay = useMotionOverlay()

const { pressed, elasticStyle, onPointerDown } = useElasticPress(hostRef, {
  enabled: () => props.enabled,
  maxSwell: () => props.maxSwell,
  maxPull: () => props.maxPull,
  applyTransform: () => props.applyTransform,
  transformAlignment: () => props.transformAlignment,
  elevateWhileActive: () => props.elevateWhileActive,
  captureDrag: () => props.captureDrag,
  promoteZ: overlay.promote,
  onPressedChanged: (val) => emit('pressed-change', val),
  onMotionChanged: (motion) => emit('motion-change', motion),
})
</script>

<template>
  <div
    ref="hostRef"
    class="vl-elastic-press"
    :class="{ 'is-block': block, 'is-pressed': pressed }"
    :style="elasticStyle"
    :data-no-drawer-gesture="enabled && captureDrag ? '' : undefined"
    :data-no-header-drag="enabled && captureDrag ? '' : undefined"
    @pointerdown="onPointerDown"
  >
    <slot :pressed="pressed" />
  </div>
</template>

<style scoped>
.vl-elastic-press {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.vl-elastic-press.is-block {
  display: flex;
  width: 100%;
}
</style>
