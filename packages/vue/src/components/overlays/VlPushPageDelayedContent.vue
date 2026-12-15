<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    ready?: boolean
    delayMs?: number
  }>(),
  {
    ready: true,
    delayMs: 120,
  },
)

const visible = ref(props.ready && props.delayMs <= 0)
let timer: ReturnType<typeof setTimeout> | null = null

function schedule() {
  if (timer !== null) {
    clearTimeout(timer)
    timer = null
  }
  if (!props.ready) {
    visible.value = false
    return
  }
  if (props.delayMs <= 0) {
    visible.value = true
    return
  }
  timer = setTimeout(() => {
    timer = null
    visible.value = true
  }, props.delayMs)
}

watch(() => [props.ready, props.delayMs], schedule, { immediate: true })

onBeforeUnmount(() => {
  if (timer !== null) clearTimeout(timer)
})
</script>

<template>
  <Transition name="panel-fade">
    <div v-if="visible" class="vl-push-delayed">
      <slot />
    </div>
  </Transition>
</template>

<style scoped>
.vl-push-delayed {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
</style>
