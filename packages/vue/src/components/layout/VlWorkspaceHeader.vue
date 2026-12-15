<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    badge?: string
    secondaryAccent?: boolean
  }>(),
  {
    badge: undefined,
    secondaryAccent: false,
  },
)
</script>

<template>
  <div class="vl-workspace-header">
    <span class="vl-wh-bar shape-rect" :class="{ secondary: secondaryAccent }" aria-hidden="true" />
    <h1 class="vl-wh-title">{{ title }}</h1>
    <span v-if="badge" class="vl-wh-badge shape-pill">{{ badge }}</span>
    <div v-if="$slots.trailing" class="vl-wh-trailing">
      <slot name="trailing" />
    </div>
  </div>
</template>

<style scoped>
.vl-workspace-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 10px;
}

.vl-wh-bar {
  width: 5px;
  height: 18px;
  background-color: var(--accent-primary);
  flex-shrink: 0;
}

.vl-wh-bar.secondary {
  background-color: var(--accent-secondary);
}

.vl-wh-title {
  margin: 0;
  flex: 1;
  min-width: 0;
  font-size: var(--ui-font-lg);
  font-weight: 800;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vl-wh-badge {
  padding: 2px 10px;
  background-color: var(--accent-secondary-soft);
  color: var(--accent-secondary-text);
  font-size: var(--ui-font-xs);
  font-weight: 700;
  flex-shrink: 0;
}

.vl-wh-trailing {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}
</style>
