<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { prefersReducedMotion, scaledDuration } from '../../styles/motion'

const props = withDefaults(
  defineProps<{
    removing: boolean
    durationMs?: number
  }>(),
  {
    durationMs: 300,
  },
)

const emit = defineEmits<{
  (e: 'removed'): void
}>()

const rootRef = ref<HTMLElement | null>(null)
const phase = ref<'idle' | 'removing' | 'done'>('idle')
const measuredHeight = ref<number | null>(null)
const reduced = ref(false)
const activeDurationMs = ref(300)

let rafId: number | null = null
let timerId: ReturnType<typeof setTimeout> | null = null
let fired = false

function clearTimers() {
  if (rafId !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(rafId)
    rafId = null
  }
  if (timerId !== null) {
    clearTimeout(timerId)
    timerId = null
  }
}

function startRemoval() {
  if (fired) return
  clearTimers()
  reduced.value = prefersReducedMotion()
  const dur = scaledDuration(props.durationMs, { reduced: reduced.value })
  activeDurationMs.value = dur

  if (!reduced.value && rootRef.value) {
    measuredHeight.value = rootRef.value.getBoundingClientRect().height
  } else {
    measuredHeight.value = null
  }

  const triggerCollapse = () => {
    rafId = null
    phase.value = 'removing'
    timerId = setTimeout(() => {
      timerId = null
      phase.value = 'done'
      if (!fired) {
        fired = true
        emit('removed')
      }
    }, dur)
  }

  if (typeof requestAnimationFrame === 'function') {
    rafId = requestAnimationFrame(() => {
      // Force layout read so initial measured height commits before transitioning to 0
      void rootRef.value?.offsetHeight
      triggerCollapse()
    })
  } else {
    triggerCollapse()
  }
}

watch(
  () => props.removing,
  (isRemoving) => {
    if (isRemoving) {
      startRemoval()
    } else {
      clearTimers()
      fired = false
      phase.value = 'idle'
      measuredHeight.value = null
    }
  },
)

onMounted(() => {
  if (props.removing) {
    startRemoval()
  }
})

onBeforeUnmount(() => {
  clearTimers()
})
</script>

<template>
  <div
    ref="rootRef"
    class="vl-row-removal"
    :class="{
      'is-removing': phase === 'removing' || phase === 'done',
      'is-reduced': reduced,
    }"
    :style="
      phase === 'idle' && measuredHeight !== null
        ? { maxHeight: `${measuredHeight}px` }
        : phase !== 'idle'
          ? {
              '--vl-rm-dur': `${activeDurationMs}ms`,
              '--vl-rm-fade-dur': `${Math.round(activeDurationMs * 0.32)}ms`,
              '--vl-rm-size-delay': `${Math.round(activeDurationMs * 0.26)}ms`,
              '--vl-rm-size-dur': `${Math.round(activeDurationMs * 0.74)}ms`,
              maxHeight: reduced ? undefined : '0px',
            }
          : undefined
    "
  >
    <slot />
  </div>
</template>

<style scoped>
.vl-row-removal {
  overflow: visible;
  opacity: 1;
}

.vl-row-removal.is-removing {
  pointer-events: none;
  overflow: hidden;
  opacity: 0;
  transition:
    opacity var(--vl-rm-fade-dur, 96ms) ease-out,
    max-height var(--vl-rm-size-dur, 222ms) ease-in-out var(--vl-rm-size-delay, 78ms);
}

.vl-row-removal.is-removing.is-reduced {
  overflow: visible;
  transition: opacity var(--vl-rm-dur, 150ms) ease-out;
}
</style>
