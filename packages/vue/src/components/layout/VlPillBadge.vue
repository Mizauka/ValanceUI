<script setup lang="ts">
withDefaults(
  defineProps<{
    label?: string
    tone?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
    backgroundColor?: string
    textColor?: string
    fontSize?: string
  }>(),
  {
    label: undefined,
    tone: 'neutral',
    backgroundColor: undefined,
    textColor: undefined,
    fontSize: undefined,
  },
)
</script>

<template>
  <span
    class="vl-pill-badge shape-pill"
    :class="`t-${tone}`"
    :style="{
      backgroundColor: backgroundColor || undefined,
      color: textColor || undefined,
      fontSize: fontSize || undefined,
    }"
  >
    <slot>{{ label }}</slot>
  </span>
</template>

<style scoped>
.vl-pill-badge {
  display: inline-flex;
  align-items: center;
  padding: 1px 7px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.45;
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  font-variant-numeric: tabular-nums;
}

.vl-pill-badge.t-primary {
  background-color: var(--accent-primary-soft);
  color: var(--accent-primary-text);
}

.vl-pill-badge.t-secondary {
  background-color: var(--accent-secondary-soft);
  color: var(--accent-secondary-text);
}

.vl-pill-badge.t-success {
  background-color: var(--accent-success-soft);
  color: var(--accent-success-text);
}

.vl-pill-badge.t-warning {
  background-color: var(--accent-warning-soft);
  color: var(--accent-warning-text);
}

.vl-pill-badge.t-danger {
  background-color: var(--accent-danger-soft);
  color: var(--accent-danger-text);
}

.vl-pill-badge.t-info {
  background-color: var(--accent-info-soft);
  color: var(--accent-info-text);
}

.vl-pill-badge.t-neutral {
  background-color: var(--bg-chip);
  color: var(--text-secondary);
}
</style>
