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
  <div
    class="vl-header-drag-ignore-zone"
    :data-no-header-drag="active ? '' : undefined"
    :data-no-drawer-gesture="active ? '' : undefined"
  >
    <slot />
  </div>
</template>

<style scoped>
.vl-header-drag-ignore-zone {
  display: contents;
}
</style>
