<script setup lang="ts">
withDefaults(
  defineProps<{
    active?: boolean
  }>(),
  {
    active: true,
  },
)
</script>

<template>
  <div class="vl-gesture-ignore-zone" :data-no-drawer-gesture="active ? '' : undefined">
    <slot />
  </div>
</template>

<style scoped>
.vl-gesture-ignore-zone {
  display: contents;
}
</style>
