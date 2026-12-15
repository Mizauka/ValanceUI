<script setup lang="ts">
import VlIcon from '../icons/VlIcon.vue'
import type { IconName } from '../icons/iconRegistry'
import { useLocale } from '../../composables/useLocale'

const { messages } = useLocale()

withDefaults(
  defineProps<{
    title?: string
    hint?: string
    icon?: IconName
  }>(),
  {
    title: undefined,
    hint: undefined,
    icon: 'layout',
  },
)
</script>

<template>
  <div class="vl-empty-card-placeholder shape-rect">
    <VlIcon :name="icon" :size="18" class="vl-ecp-icon" />
    <div class="vl-ecp-title">{{ title ?? messages.dashboard.emptyTitle }}</div>
    <div class="vl-ecp-hint">{{ hint ?? messages.dashboard.emptyHint }}</div>
  </div>
</template>

<style scoped>
.vl-empty-card-placeholder {
  padding: 22px 14px;
  background-color: var(--bg-surface);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  text-align: center;
}

.vl-ecp-icon {
  color: var(--text-muted);
  margin-bottom: 2px;
}

.vl-ecp-title {
  font-size: var(--ui-font-sm);
  font-weight: 700;
  color: var(--text-secondary);
}

.vl-ecp-hint {
  font-size: var(--ui-font-xs);
  color: var(--text-muted);
}
</style>
