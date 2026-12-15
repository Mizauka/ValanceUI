<script setup lang="ts">
defineProps<{
  color: string
}>()
</script>

<template>
  <span
    class="vl-chart-tooltip-dot shape-circle"
    :style="{ backgroundColor: color }"
    aria-hidden="true"
  />
</template>

<style scoped>
.vl-chart-tooltip-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  flex-shrink: 0;
}
</style>
