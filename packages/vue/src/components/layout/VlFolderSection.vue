<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { IconName } from '../icons/iconRegistry'
import VlFolderRow from './VlFolderRow.vue'
import VlCollapse from './VlCollapse.vue'

const props = withDefaults(
  defineProps<{
    label: string
    expanded?: boolean
    defaultOpen?: boolean
    count?: number
    meta?: string
    closedIcon?: IconName
    openIcon?: IconName
    headerHeight?: number
    headerHorizontalPadding?: number
    showDivider?: boolean
    topPadding?: number
  }>(),
  {
    expanded: undefined,
    defaultOpen: false,
    count: undefined,
    meta: undefined,
    closedIcon: 'folder',
    openIcon: 'folder-open',
    headerHeight: undefined,
    headerHorizontalPadding: 8,
    showDivider: false,
    topPadding: 0,
  },
)

const emit = defineEmits<{
  (e: 'update:expanded', open: boolean): void
}>()

const internalOpen = ref(props.expanded ?? props.defaultOpen)
watch(
  () => props.expanded,
  (val) => {
    if (typeof val === 'boolean') internalOpen.value = val
  },
)

const isOpen = computed(() => props.expanded ?? internalOpen.value)

function toggle() {
  const next = !isOpen.value
  if (props.expanded === undefined) internalOpen.value = next
  emit('update:expanded', next)
}
</script>

<template>
  <div class="vl-folder-section" :style="topPadding ? { paddingTop: `${topPadding}px` } : undefined">
    <VlFolderRow
      :label="label"
      :expanded="isOpen"
      :count="count"
      :meta="meta"
      :closed-icon="closedIcon"
      :open-icon="openIcon"
      :height="headerHeight"
      :horizontal-padding="headerHorizontalPadding"
      @click="toggle"
    />
    <VlCollapse :open="isOpen">
      <div class="vl-folder-section-body">
        <slot />
      </div>
    </VlCollapse>
    <div v-if="showDivider" class="vl-folder-section-divider" />
  </div>
</template>

<style scoped>
.vl-folder-section {
  display: flex;
  flex-direction: column;
}

.vl-folder-section-body {
  padding-top: 2px;
  padding-bottom: 6px;
}

.vl-folder-section-divider {
  height: 1px;
  background-color: var(--divider-hairline);
}
</style>
