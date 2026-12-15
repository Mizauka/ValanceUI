<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    count?: number
  }>(),
  {
    count: undefined,
  },
)
</script>

<template>
  <div class="vl-group-section-bar shape-rect">
    <span class="vl-gsb-bar" aria-hidden="true" />
    <span class="vl-gsb-title">{{ title }}</span>
    <span v-if="count !== undefined" class="vl-gsb-count shape-pill">{{ count }}</span>
  </div>
</template>

<style scoped>
.vl-group-section-bar {
  padding: 4px 8px;
  background-color: var(--bg-activity);
  display: flex;
  align-items: center;
  gap: 7px;
}

.vl-gsb-bar {
  width: 3px;
  height: 12px;
  background-color: var(--accent-primary);
  flex-shrink: 0;
}

.vl-gsb-title {
  flex: 1;
  min-width: 0;
  font-size: var(--ui-font-sm);
  font-weight: 800;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.vl-gsb-count {
  padding: 1px 7px;
  background-color: var(--accent-primary-soft);
  color: var(--accent-primary-text);
  font-size: var(--ui-font-xs);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
</style>
