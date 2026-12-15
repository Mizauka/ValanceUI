<script lang="ts">
import type { IconName } from '../icons/iconRegistry'

export interface VlDayTimelineEntry<T = unknown> {
  key?: string | number
  item: T
  timeText: string
  dotColor: string
  title: string
  subtitle?: string
  isActive?: boolean
  removing?: boolean
  actionIcon?: IconName
  actionTooltip?: string
}
</script>

<script setup lang="ts" generic="T = unknown">
import { computed, getCurrentInstance, ref } from 'vue'
import VlIcon from '../icons/VlIcon.vue'
import VlIconButton from '../primitives/VlIconButton.vue'
import VlAnimatedRowRemoval from './VlAnimatedRowRemoval.vue'

const props = withDefaults(
  defineProps<{
    dateLabel: string
    entries: VlDayTimelineEntry<T>[]
    entryActionIcon?: IconName
    entryActionTooltip?: string
    showEntryAction?: boolean
    isFirstGroup?: boolean
    isLastGroup?: boolean
    active?: boolean
    surfaceColor?: string
  }>(),
  {
    entryActionIcon: 'edit',
    entryActionTooltip: undefined,
    showEntryAction: undefined,
    isFirstGroup: true,
    isLastGroup: true,
    active: false,
    surfaceColor: undefined,
  },
)

const emit = defineEmits<{
  (e: 'tap-group'): void
  (e: 'tap-group-rect', rect: DOMRect): void
  (e: 'entry-action', item: T): void
  (e: 'entry-removed', item: T): void
}>()

const instance = getCurrentInstance()
const dateTitleRef = ref<HTMLElement | null>(null)

const hasEntryActionListener = computed(() => {
  if (props.showEntryAction !== undefined) return props.showEntryAction
  const vnodeProps = instance?.vnode.props
  return Boolean(vnodeProps && ('onEntryAction' in vnodeProps || 'onEntry-action' in vnodeProps))
})

function handleTapGroup() {
  if (dateTitleRef.value && typeof dateTitleRef.value.getBoundingClientRect === 'function') {
    emit('tap-group-rect', dateTitleRef.value.getBoundingClientRect())
  }
  emit('tap-group')
}
</script>

<template>
  <section
    class="vl-day-tl-group"
    :class="{ 'is-active': active }"
    :style="surfaceColor ? { '--vl-day-tl-surface': surfaceColor } : undefined"
  >
    <div
      class="vl-day-tl-row vl-day-tl-header"
      role="button"
      tabindex="0"
      @click="handleTapGroup"
      @keydown.enter.prevent="handleTapGroup"
      @keydown.space.prevent="handleTapGroup"
    >
      <span class="vl-day-tl-rail" aria-hidden="true">
        <span class="vl-day-tl-line" :class="{ hidden: isFirstGroup }" />
        <span class="vl-day-tl-date-dot shape-rect" />
        <span class="vl-day-tl-line" :class="{ hidden: entries.length === 0 && isLastGroup }" />
      </span>

      <span class="vl-day-tl-header-body">
        <span ref="dateTitleRef" class="vl-day-tl-date-label">{{ dateLabel }}</span>
        <span class="vl-day-tl-count">{{ entries.length }}</span>
        <VlIcon name="chevron-right" :size="12" class="vl-day-tl-chevron" />
      </span>
    </div>

    <VlAnimatedRowRemoval
      v-for="(entry, idx) in entries"
      :key="entry.key ?? idx"
      :removing="Boolean(entry.removing)"
      @removed="emit('entry-removed', entry.item)"
    >
      <div
        class="vl-day-tl-row vl-day-tl-entry"
        :class="{
          'is-entry-active': entry.isActive,
          'is-last-entry': idx === entries.length - 1,
        }"
        role="button"
        tabindex="0"
        @click="handleTapGroup"
        @keydown.enter.prevent="handleTapGroup"
        @keydown.space.prevent="handleTapGroup"
      >
        <span class="vl-day-tl-rail" aria-hidden="true">
          <span class="vl-day-tl-line" />
          <span
            class="vl-day-tl-entry-dot shape-circle"
            :class="{ 'is-large': entry.isActive }"
            :style="{ backgroundColor: entry.dotColor }"
          />
          <span
            class="vl-day-tl-line"
            :class="{ hidden: idx === entries.length - 1 && isLastGroup }"
          />
        </span>

        <span class="vl-day-tl-entry-body">
          <span class="vl-day-tl-time">{{ entry.timeText }}</span>
          <span class="vl-day-tl-text">
            <strong class="vl-day-tl-title">{{ entry.title }}</strong>
            <small v-if="entry.subtitle" class="vl-day-tl-subtitle">{{ entry.subtitle }}</small>
          </span>
          <span v-if="hasEntryActionListener" class="vl-day-tl-action" @click.stop>
            <VlIconButton
              :icon="entry.actionIcon ?? entryActionIcon"
              size="md"
              :tone="entry.isActive ? 'primary' : 'neutral'"
              morph-on-hover
              :title="entry.actionTooltip ?? entryActionTooltip"
              :aria-label="entry.actionTooltip ?? entryActionTooltip ?? entry.title"
              @click="emit('entry-action', entry.item)"
            />
          </span>
        </span>
      </div>
    </VlAnimatedRowRemoval>
  </section>
</template>

<style scoped>
.vl-day-tl-group {
  display: flex;
  flex-direction: column;
}

.vl-day-tl-row {
  display: flex;
  align-items: stretch;
  gap: 12px;
  padding: 0 6px;
  background-color: var(--vl-day-tl-surface, transparent);
  cursor: pointer;
  transition: background-color 0.16s var(--ease-standard);
}

.vl-day-tl-row:focus-visible {
  outline: 2px solid var(--accent-primary);
  outline-offset: -2px;
}

@media (hover: hover) and (pointer: fine) {
  .vl-day-tl-row:hover {
    background-color: color-mix(in srgb, var(--bg-hover) 46%, transparent);
  }
  .vl-day-tl-header:hover .vl-day-tl-chevron {
    color: var(--accent-primary-text);
  }
}

.vl-day-tl-group.is-active .vl-day-tl-header {
  background-color: color-mix(in srgb, var(--accent-primary-soft) 42%, transparent);
}

.vl-day-tl-group.is-active .vl-day-tl-entry {
  background-color: color-mix(in srgb, var(--accent-primary-soft) 30%, transparent);
}

.vl-day-tl-entry.is-entry-active {
  background-color: var(--accent-primary-soft);
}

.vl-day-tl-rail {
  width: 16px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.vl-day-tl-line {
  width: 2px;
  flex: 1;
  background-color: var(--divider-strong);
}

.vl-day-tl-line.hidden {
  background-color: transparent;
}

.vl-day-tl-date-dot {
  width: 8px;
  height: 8px;
  flex-shrink: 0;
  background-color: var(--accent-primary);
}

.vl-day-tl-entry-dot {
  width: 8px;
  height: 8px;
  flex-shrink: 0;
}

.vl-day-tl-entry-dot.is-large {
  width: 10px;
  height: 10px;
}

.vl-day-tl-header-body {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 4px 8px 0;
}

.vl-day-tl-date-label {
  flex: 1;
  min-width: 0;
  font-size: var(--ui-font-sm);
  font-weight: 800;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vl-day-tl-count {
  font-size: var(--ui-font-xs);
  font-weight: 700;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.vl-day-tl-chevron {
  color: var(--text-muted);
  flex-shrink: 0;
  transition: color 0.16s var(--ease-standard);
}

.vl-day-tl-group.is-active .vl-day-tl-chevron {
  color: var(--accent-primary-text);
}

.vl-day-tl-entry-body {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 2px 7px 0;
}

.vl-day-tl-entry.is-last-entry .vl-day-tl-entry-body {
  padding-bottom: 9px;
}

.vl-day-tl-time {
  width: 48px;
  flex-shrink: 0;
  font-size: var(--ui-font-sm);
  font-weight: 700;
  color: var(--accent-secondary-text);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

@media (max-width: 640px) {
  .vl-day-tl-time {
    width: 56px;
  }
}

.vl-day-tl-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.vl-day-tl-title {
  font-size: var(--ui-font-md);
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vl-day-tl-subtitle {
  font-size: var(--ui-font-xs);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vl-day-tl-action {
  flex-shrink: 0;
}
</style>
