<script setup lang="ts">
defineProps<{
  label: string
  meta: string
}>()
</script>

<template>
  <div class="vl-context-bar">
    <span class="vl-cb-label">{{ label }}</span>
    <span class="vl-cb-meta">{{ meta }}</span>
  </div>
</template>

<style scoped>
.vl-context-bar {
  height: 30px;
  padding: 0 var(--pane-pad);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.vl-cb-label {
  font-size: var(--ui-font-sm);
  font-weight: 700;
  color: var(--text-secondary);
}

.vl-cb-meta {
  font-size: var(--ui-font-sm);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
</style>
