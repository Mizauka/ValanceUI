<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    badge?: string
    meta?: string
    padding?: string
  }>(),
  {
    badge: undefined,
    meta: undefined,
    padding: undefined,
  },
)
</script>

<template>
  <div class="vl-panel-header-bar" :style="padding ? { padding } : undefined">
    <h2 class="vl-ph-title">{{ title }}</h2>
    <span v-if="meta" class="vl-ph-meta">{{ meta }}</span>
    <span v-if="badge" class="vl-ph-badge shape-pill">{{ badge }}</span>
    <div v-if="$slots.action" class="vl-ph-action">
      <slot name="action" />
    </div>
  </div>
</template>

<style scoped>
.vl-panel-header-bar {
  min-height: 44px;
  padding: var(--pane-pad);
  display: flex;
  align-items: center;
  gap: 8px;
}

.vl-ph-title {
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

.vl-ph-meta {
  font-size: var(--ui-font-sm);
  font-weight: 600;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.vl-ph-badge {
  padding: 2px 8px;
  background-color: var(--accent-secondary-soft);
  color: var(--accent-secondary-text);
  font-size: var(--ui-font-xs);
  font-weight: 800;
  flex-shrink: 0;
}

.vl-ph-action {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}
</style>
