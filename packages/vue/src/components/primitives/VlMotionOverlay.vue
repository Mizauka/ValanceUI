<script setup lang="ts">
import { ref } from 'vue'
import { provideMotionOverlay } from '../../composables/useMotionOverlay'

withDefaults(
  defineProps<{
    clip?: boolean
  }>(),
  {
    clip: false,
  },
)

const stageEl = ref<HTMLElement | null>(null)
provideMotionOverlay(stageEl)
</script>

<template>
  <div class="vl-motion-overlay" :class="{ 'is-clipped': clip }">
    <slot />
    <div ref="stageEl" class="vl-motion-overlay-stage" aria-hidden="true" />
  </div>
</template>

<style scoped>
.vl-motion-overlay {
  position: relative;
  isolation: isolate;
}

.vl-motion-overlay.is-clipped {
  overflow: hidden;
}

.vl-motion-overlay-stage {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 9999;
}
</style>
