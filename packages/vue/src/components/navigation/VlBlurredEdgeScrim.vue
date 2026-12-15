<script setup lang="ts">
withDefaults(
  defineProps<{
    edge?: 'top' | 'bottom'
    height?: number
    color?: string
  }>(),
  {
    edge: 'top',
    height: 28,
    color: 'var(--bg-base)',
  },
)
</script>

<template>
  <div
    class="vl-edge-scrim"
    :class="`edge-${edge}`"
    :style="{
      height: `${height}px`,
      '--vl-scrim-color': color,
    }"
    aria-hidden="true"
  />
</template>

<style scoped>
.vl-edge-scrim {
  position: absolute;
  left: 0;
  right: 0;
  pointer-events: none;
  z-index: 12;
}

.vl-edge-scrim.edge-top {
  top: 0;
  background: linear-gradient(to bottom, var(--vl-scrim-color, var(--bg-base)), transparent);
}

.vl-edge-scrim.edge-bottom {
  bottom: 0;
  background: linear-gradient(to top, var(--vl-scrim-color, var(--bg-base)), transparent);
}
</style>
