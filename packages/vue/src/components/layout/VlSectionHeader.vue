<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    meta?: string
  }>(),
  {
    meta: undefined,
  },
)
</script>

<template>
  <div class="vl-section-header">
    <h3 class="vl-sh-title">{{ title }}</h3>
    <span v-if="meta" class="vl-sh-meta">{{ meta }}</span>
    <div v-if="$slots.action" class="vl-sh-action">
      <slot name="action" />
    </div>
  </div>
</template>

<style scoped>
.vl-section-header {
  min-height: 32px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.vl-sh-title {
  margin: 0;
  flex: 1;
  min-width: 0;
  font-size: var(--ui-font-base);
  font-weight: 800;
  letter-spacing: 0.02em;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vl-sh-meta {
  font-size: var(--ui-font-sm);
  font-weight: 600;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.vl-sh-action {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}
</style>
