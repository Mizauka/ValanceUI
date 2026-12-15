<script setup lang="ts">
import { ref } from 'vue'
import VlIcon from '../icons/VlIcon.vue'
import type { IconName } from '../icons/iconRegistry'

withDefaults(
  defineProps<{
    title: string
    subtitle?: string
    icon?: IconName
    iconColor?: string
    active?: boolean
    indent?: number
  }>(),
  {
    subtitle: undefined,
    icon: 'doc',
    iconColor: undefined,
    active: false,
    indent: 22,
  },
)

const emit = defineEmits<{
  (e: 'click', event: MouseEvent, titleRect?: DOMRect): void
}>()

const titleRef = ref<HTMLElement | null>(null)

function onClick(e: MouseEvent) {
  const rect = titleRef.value?.getBoundingClientRect()
  emit('click', e, rect)
}
</script>

<template>
  <button
    type="button"
    class="vl-tree-file-row shape-rect"
    :class="{ active }"
    :style="{ paddingLeft: `${indent}px` }"
    @click="onClick"
  >
    <span class="vl-tfr-bar" :class="{ active }" aria-hidden="true" />
    <VlIcon
      :name="icon"
      :size="13"
      :color="iconColor"
      class="vl-tfr-icon"
    />
    <span ref="titleRef" class="vl-tfr-text">
      <span class="vl-tfr-title">{{ title }}</span>
      <span v-if="subtitle" class="vl-tfr-sub"> · {{ subtitle }}</span>
    </span>
    <span v-if="$slots.trailing" class="vl-tfr-trailing">
      <slot name="trailing" />
    </span>
  </button>
</template>

<style scoped>
.vl-tree-file-row {
  position: relative;
  width: 100%;
  height: var(--ui-row-height);
  padding-right: 8px;
  display: flex;
  align-items: center;
  gap: 7px;
  text-align: left;
  background-color: color-mix(in srgb, var(--bg-hover) 0%, transparent);
  cursor: pointer;
  user-select: none;
  transition: background-color 0.14s var(--ease-standard);
}

@media (hover: hover) and (pointer: fine) {
  .vl-tree-file-row:hover {
    background-color: color-mix(in srgb, var(--bg-hover) 42%, transparent);
  }
}

.vl-tree-file-row.active {
  background-color: var(--accent-primary-soft);
}

.vl-tfr-bar {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background-color: color-mix(in srgb, var(--accent-primary) 0%, transparent);
  transition: background-color 0.14s var(--ease-decel);
}

.vl-tfr-bar.active {
  background-color: var(--accent-primary);
}

.vl-tfr-icon {
  color: var(--accent-secondary-text);
  flex-shrink: 0;
}

.vl-tfr-text {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vl-tfr-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
  transition: color 0.14s ease;
}

.vl-tree-file-row.active .vl-tfr-title,
.vl-tree-file-row:hover .vl-tfr-title {
  color: var(--text-primary);
}

.vl-tfr-sub {
  font-size: 11px;
  color: var(--text-muted);
}

.vl-tfr-trailing {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}
</style>
