<script setup lang="ts">
import { inject, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { VL_MASONRY_KEY } from './VlMasonryGrid.vue'

const props = withDefaults(
  defineProps<{
    colSpan?: number
    itemId?: string | number
  }>(),
  {
    colSpan: 1,
    itemId: undefined,
  },
)

const elRef = ref<HTMLElement | null>(null)
const grid = inject(VL_MASONRY_KEY, null)
const fallbackId = useId()
const resolvedId = () => (props.itemId !== undefined ? String(props.itemId) : fallbackId)

onMounted(() => {
  if (!grid || !elRef.value) return
  grid.register({
    id: resolvedId(),
    el: elRef.value,
    getColSpan: () => props.colSpan,
    order: 0,
  })
})

watch(
  () => props.colSpan,
  () => {
    grid?.requestLayout(true)
  },
)

onBeforeUnmount(() => {
  grid?.unregister(resolvedId())
})
</script>

<template>
  <div ref="elRef" class="vl-masonry-item">
    <slot />
  </div>
</template>

<style scoped>
.vl-masonry-item {
  position: absolute;
  top: 0;
  left: 0;
  will-change: transform;
}
</style>
