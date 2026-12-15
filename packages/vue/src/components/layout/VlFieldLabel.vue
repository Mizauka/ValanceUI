<script setup lang="ts">
withDefaults(
  defineProps<{
    label?: string
    paddingBottom?: number
  }>(),
  {
    label: undefined,
    paddingBottom: 6,
  },
)
</script>

<template>
  <label class="vl-field-label-block" :style="{ paddingBottom: `${paddingBottom}px` }">
    <slot>{{ label }}</slot>
  </label>
</template>

<style scoped>
.vl-field-label-block {
  display: block;
  font-size: var(--ui-font-md);
  font-weight: 600;
  color: var(--text-secondary);
}

@media (max-width: 767px) {
  .vl-field-label-block {
    font-size: var(--ui-font-base);
  }
}
</style>
