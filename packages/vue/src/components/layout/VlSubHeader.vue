<script setup lang="ts">
defineProps<{
  title: string
}>()
</script>

<template>
  <div class="vl-sub-header">
    <h4 class="vl-sub-title">{{ title }}</h4>
    <div v-if="$slots.trailing" class="vl-sub-trailing">
      <slot name="trailing" />
    </div>
  </div>
</template>

<style scoped>
.vl-sub-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.vl-sub-title {
  margin: 0;
  flex: 1;
  min-width: 0;
  font-size: var(--ui-font-md);
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vl-sub-trailing {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}
</style>
