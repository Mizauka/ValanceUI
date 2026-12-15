<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { prefersReducedMotion } from '../../styles/motion'

const props = withDefaults(
  defineProps<{
    open: boolean
    maintainState?: boolean
    durationMs?: number
  }>(),
  {
    maintainState: true,
    durationMs: 320,
  },
)

const animating = ref(false)
const rendered = ref(props.open || props.maintainState)
let settleTimer: ReturnType<typeof setTimeout> | null = null

function clearTimer() {
  if (settleTimer !== null) {
    clearTimeout(settleTimer)
    settleTimer = null
  }
}

watch(
  () => props.open,
  (isOpen) => {
    clearTimer()
    if (isOpen) {
      rendered.value = true
    }
    const reduced = prefersReducedMotion()
    animating.value = true
    const delay = reduced ? 160 : props.durationMs + 20
    settleTimer = setTimeout(() => {
      settleTimer = null
      animating.value = false
      if (!props.open && !props.maintainState) {
        rendered.value = false
      }
    }, delay)
  },
)

onBeforeUnmount(() => {
  clearTimer()
})
</script>

<template>
  <div
    class="vl-collapse"
    :class="{ 'is-open': open, 'is-animating': animating }"
    :style="{ '--vl-collapse-ms': `${durationMs}ms` }"
    :aria-hidden="!open || undefined"
  >
    <div class="vl-collapse-inner">
      <div v-if="rendered" class="vl-collapse-content">
        <slot />
      </div>
    </div>
  </div>
</template>

<style scoped>
.vl-collapse {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition:
    grid-template-rows var(--vl-collapse-ms, 320ms) var(--ease-decel),
    opacity 220ms var(--ease-decel);
}

.vl-collapse.is-open {
  grid-template-rows: 1fr;
  opacity: 1;
}

.vl-collapse-inner {
  min-height: 0;
  overflow: hidden;
}

/* Invariant: settled open collapses release overflow clipping so elevated elastic controls never clip */
.vl-collapse.is-open:not(.is-animating) .vl-collapse-inner {
  overflow: visible;
}

.vl-collapse-content {
  transform: translateY(-4px);
  transition: transform var(--vl-collapse-ms, 320ms) var(--ease-decel);
}

.vl-collapse.is-open .vl-collapse-content {
  transform: translateY(0);
}

@media (prefers-reduced-motion: reduce) {
  .vl-collapse {
    transition: opacity 150ms ease;
  }

  .vl-collapse-content {
    transform: none;
    transition: none;
  }
}
</style>
