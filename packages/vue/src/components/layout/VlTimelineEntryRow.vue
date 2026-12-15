<script setup lang="ts">
import VlIcon from '../icons/VlIcon.vue'

withDefaults(
  defineProps<{
    timeText: string
    dotColor?: string
    title: string
    subtitle?: string
    active?: boolean
    isLast?: boolean
  }>(),
  {
    dotColor: 'var(--accent-primary)',
    subtitle: undefined,
    active: false,
    isLast: false,
  },
)

const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void
}>()
</script>

<template>
  <div class="vl-tl-entry-row">
    <div class="vl-tl-rail" aria-hidden="true">
      <span class="vl-tl-rail-seg" />
      <span
        class="vl-tl-entry-dot shape-circle"
        :class="{ active }"
        :style="{ backgroundColor: dotColor }"
      />
      <span class="vl-tl-rail-seg" :class="{ hidden: isLast }" />
    </div>

    <button
      type="button"
      class="vl-tl-entry-card shape-rect"
      :class="{ active }"
      @click="emit('click', $event)"
    >
      <span class="vl-tl-entry-time">{{ timeText }}</span>
      <span class="vl-tl-entry-main">
        <span class="vl-tl-entry-head">
          <span class="vl-tl-entry-title">{{ title }}</span>
          <slot name="badge" />
        </span>
        <span v-if="subtitle" class="vl-tl-entry-sub">{{ subtitle }}</span>
      </span>
      <span class="vl-tl-entry-trail">
        <slot name="trailing">
          <VlIcon name="chevron-right" :size="12" />
        </slot>
      </span>
    </button>
  </div>
</template>

<style scoped>
.vl-tl-entry-row {
  display: flex;
  align-items: stretch;
  gap: 4px;
}

.vl-tl-rail {
  width: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
}

.vl-tl-rail-seg {
  flex: 1;
  width: 2px;
  background-color: var(--divider-strong);
}

.vl-tl-rail-seg.hidden {
  background-color: transparent;
}

.vl-tl-entry-dot {
  width: 8px;
  height: 8px;
  flex-shrink: 0;
  transition: width 0.14s var(--ease-standard), height 0.14s var(--ease-standard);
}

.vl-tl-entry-dot.active {
  width: 10px;
  height: 10px;
}

.vl-tl-entry-card {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 10px;
  text-align: left;
  background-color: color-mix(in srgb, var(--bg-hover) 0%, transparent);
  cursor: pointer;
  transition: background-color 0.14s var(--ease-standard);
}

@media (hover: hover) and (pointer: fine) {
  .vl-tl-entry-card:hover {
    background-color: color-mix(in srgb, var(--bg-hover) 42%, transparent);
  }
}

.vl-tl-entry-card.active {
  background-color: var(--accent-primary-soft);
}

.vl-tl-entry-time {
  width: 52px;
  flex-shrink: 0;
  font-size: var(--ui-font-sm);
  font-weight: 700;
  color: var(--accent-secondary-text);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

@media (max-width: 767px) {
  .vl-tl-entry-time {
    width: 60px;
  }
}

.vl-tl-entry-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.vl-tl-entry-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.vl-tl-entry-title {
  font-size: var(--ui-font-md);
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vl-tl-entry-sub {
  font-size: var(--ui-font-xs);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vl-tl-entry-trail {
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}
</style>
