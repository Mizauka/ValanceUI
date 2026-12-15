<script setup lang="ts">
import { inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { VL_FLIP_SCOPE_KEY } from './VlFlipListScope.vue'

const props = defineProps<{
  itemId: string | number
}>()

const tileRef = ref<HTMLElement | null>(null)
const scope = inject(VL_FLIP_SCOPE_KEY, null)

onMounted(() => {
  scope?.register(String(props.itemId), () => tileRef.value)
})

watch(
  () => props.itemId,
  (next, prev) => {
    if (prev !== undefined) scope?.unregister(String(prev))
    scope?.register(String(next), () => tileRef.value)
  },
)

onBeforeUnmount(() => {
  scope?.unregister(String(props.itemId))
})
</script>

<template>
  <div ref="tileRef" class="vl-flip-list-tile">
    <slot />
  </div>
</template>

<style scoped>
.vl-flip-list-tile {
  will-change: transform;
}
</style>
