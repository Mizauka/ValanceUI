<script setup lang="ts">
import VlIcon from '../icons/VlIcon.vue'
import type { IconName } from '../icons/iconRegistry'
import VlPillBadge from './VlPillBadge.vue'

withDefaults(
  defineProps<{
    label: string
    expanded: boolean
    count?: number
    meta?: string
    closedIcon?: IconName
    openIcon?: IconName
    height?: number
    horizontalPadding?: number
  }>(),
  {
    count: undefined,
    meta: undefined,
    closedIcon: 'folder',
    openIcon: 'folder-open',
    height: undefined,
    horizontalPadding: 8,
  },
)

const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void
}>()
</script>

<template>
  <button
    type="button"
    class="vl-folder-row shape-rect"
    :class="{ expanded }"
    :style="{
      height: height ? `${height}px` : undefined,
      paddingLeft: `${horizontalPadding}px`,
      paddingRight: `${horizontalPadding}px`,
    }"
    :aria-expanded="expanded"
    @click="emit('click', $event)"
  >
    <span class="vl-fr-chevron" :class="{ rotated: expanded }">
      <VlIcon name="chevron-right" :size="13" />
    </span>
    <VlIcon :name="expanded ? openIcon : closedIcon" :size="14" class="vl-fr-icon" />
    <span class="vl-fr-label">{{ label }}</span>
    <span v-if="meta" class="vl-fr-meta">{{ meta }}</span>
    <VlPillBadge v-if="count !== undefined" :label="String(count)" tone="secondary" />
  </button>
</template>

<style scoped>
.vl-folder-row {
  width: 100%;
  height: var(--ui-row-height);
  display: flex;
  align-items: center;
  gap: 7px;
  text-align: left;
  background-color: color-mix(in srgb, var(--bg-hover) 0%, transparent);
  cursor: pointer;
  user-select: none;
  transition: background-color 0.14s var(--ease-decel);
}

@media (hover: hover) and (pointer: fine) {
  .vl-folder-row:hover {
    background-color: color-mix(in srgb, var(--bg-hover) 42%, transparent);
  }
}

.vl-fr-chevron {
  width: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  transition: transform 0.22s var(--ease-decel), color 0.18s var(--ease-decel);
}

.vl-fr-chevron.rotated {
  transform: rotate(90deg);
  color: var(--accent-primary-text);
}

.vl-fr-icon {
  color: var(--accent-primary);
  flex-shrink: 0;
}

.vl-fr-label {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vl-fr-meta {
  font-size: var(--ui-font-sm);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}
</style>
