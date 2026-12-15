<script setup lang="ts" generic="T = string">
import VlIcon from '../icons/VlIcon.vue'
import VlButton from '../primitives/VlButton.vue'
import VlElasticPress from '../primitives/VlElasticPress.vue'
import VlPillBadge from './VlPillBadge.vue'
import { useLocale } from '../../composables/useLocale'

const { messages } = useLocale()

withDefaults(
  defineProps<{
    title?: string
    breakpointLabel: string
    resetLabel?: string
    doneLabel?: string
    addCardsLabel?: string
    hiddenItems?: T[]
    itemTitle?: (item: T) => string
  }>(),
  {
    title: undefined,
    resetLabel: undefined,
    doneLabel: undefined,
    addCardsLabel: undefined,
    hiddenItems: () => [],
    itemTitle: (item: T) => String(item),
  },
)

const emit = defineEmits<{
  (e: 'add-item', item: T): void
  (e: 'reset'): void
  (e: 'done'): void
}>()
</script>

<template>
  <div class="vl-dash-edit-bar shape-rect">
    <div class="vl-deb-top">
      <div class="vl-deb-left">
        <VlIcon name="layout" :size="14" class="vl-deb-icon" />
        <span class="vl-deb-title">{{ title ?? messages.dashboard.editLayoutTitle }}</span>
        <VlPillBadge :label="breakpointLabel" tone="primary" />
      </div>
      <div class="vl-deb-actions">
        <VlButton size="sm" variant="ghost" icon="reset" @click="emit('reset')">
          {{ resetLabel ?? messages.dashboard.reset }}
        </VlButton>
        <VlButton size="sm" variant="primary" shape="pill" icon="check" @click="emit('done')">
          {{ doneLabel ?? messages.dashboard.done }}
        </VlButton>
      </div>
    </div>

    <template v-if="hiddenItems.length > 0">
      <div class="vl-deb-divider" />
      <div class="vl-deb-hidden">
        <span class="vl-deb-add-lbl">{{ addCardsLabel ?? messages.dashboard.addCards }}</span>
        <VlElasticPress v-for="(item, idx) in hiddenItems" :key="idx">
          <button
            type="button"
            class="vl-deb-chip shape-pill"
            @click="emit('add-item', item)"
          >
            <VlIcon name="plus" :size="11" />
            <span>{{ itemTitle(item) }}</span>
          </button>
        </VlElasticPress>
      </div>
    </template>
  </div>
</template>

<style scoped>
.vl-dash-edit-bar {
  padding: 10px 12px;
  background-color: var(--bg-surface);
  border: 1px solid var(--divider-hairline);
  border-left: 3px solid var(--accent-primary);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.vl-deb-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.vl-deb-left,
.vl-deb-actions {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.vl-deb-icon {
  color: var(--accent-primary-text);
}

.vl-deb-title {
  font-size: var(--ui-font-sm);
  font-weight: 700;
  color: var(--text-primary);
}

.vl-deb-divider {
  height: 1px;
  background-color: var(--divider-hairline);
}

.vl-deb-hidden {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.vl-deb-add-lbl {
  font-size: var(--ui-font-xs);
  font-weight: 600;
  color: var(--text-muted);
}

.vl-deb-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  background-color: var(--accent-secondary-soft);
  color: var(--accent-secondary-text);
  font-size: var(--ui-font-xs);
  font-weight: 600;
  cursor: pointer;
}
</style>
