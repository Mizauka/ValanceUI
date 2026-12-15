<script lang="ts">
import type { InjectionKey } from 'vue'

export interface VlFlipScopeContext {
  register: (id: string, getEl: () => HTMLElement | null) => void
  unregister: (id: string) => void
}

export const VL_FLIP_SCOPE_KEY: InjectionKey<VlFlipScopeContext> = Symbol('vl-flip-scope')
</script>

<script setup lang="ts">
import { nextTick, provide, ref, watch } from 'vue'
import { prefersReducedMotion, scaledDuration } from '../../styles/motion'

const props = withDefaults(
  defineProps<{
    /** FLIP only runs when `filterKey` changes (prevents noise on scroll or resize). */
    filterKey: string | number
    durationMs?: number
  }>(),
  {
    durationMs: 280,
  },
)

const entries = new Map<string, () => HTMLElement | null>()
const lastTops = new Map<string, number>()

provide(VL_FLIP_SCOPE_KEY, {
  register(id, getEl) {
    entries.set(id, getEl)
  },
  unregister(id) {
    entries.delete(id)
    lastTops.delete(id)
  },
})

function snapshotVisualPositions() {
  lastTops.clear()
  for (const [id, getEl] of entries) {
    const el = getEl()
    if (!el) continue
    lastTops.set(id, el.getBoundingClientRect().top)
  }
}

watch(
  () => props.filterKey,
  async () => {
    if (typeof window === 'undefined' || prefersReducedMotion()) {
      snapshotVisualPositions()
      return
    }
    const prevTops = new Map<string, number>()
    for (const [id, getEl] of entries) {
      const el = getEl()
      if (!el) continue
      prevTops.set(id, el.getBoundingClientRect().top)
    }

    await nextTick()

    const dur = scaledDuration(props.durationMs)
    for (const [id, getEl] of entries) {
      const el = getEl()
      const oldTop = prevTops.get(id)
      if (!el || oldTop === undefined) continue
      const newTop = el.getBoundingClientRect().top
      const deltaY = oldTop - newTop
      if (Math.abs(deltaY) < 0.5) continue

      el.style.transition = 'none'
      el.style.transform = `translate3d(0, ${deltaY.toFixed(2)}px, 0)`
      void el.offsetHeight
      el.style.transition = `transform ${dur}ms cubic-bezier(0.16, 1, 0.3, 1)`
      el.style.transform = 'translate3d(0, 0, 0)'
    }
  },
  { flush: 'pre' },
)

const scopeRef = ref<HTMLElement | null>(null)
defineExpose({ scopeRef })
</script>

<template>
  <div ref="scopeRef" class="vl-flip-list-scope">
    <slot />
  </div>
</template>

<style scoped>
.vl-flip-list-scope {
  display: flex;
  flex-direction: column;
}
</style>
