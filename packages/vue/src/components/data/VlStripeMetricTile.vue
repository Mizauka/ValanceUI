<script setup lang="ts">
import { computed } from 'vue'
import VlPillBadge from '../layout/VlPillBadge.vue'

const props = withDefaults(
  defineProps<{
    stripeColor: string
    title: string
    badgeLabel?: string
    badgeTone?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
    secondaryBadgeLabel?: string
    secondaryBadgeColor?: string
    valueText: string | number
    subText?: string
  }>(),
  {
    badgeLabel: undefined,
    badgeTone: 'secondary',
    secondaryBadgeLabel: undefined,
    secondaryBadgeColor: '#0284C7',
    subText: '',
  },
)

const subParts = computed(() => {
  if (!props.subText) return []
  return props.subText.split(' · ')
})
</script>

<template>
  <div class="vl-stripe-tile shape-rect">
    <span
      class="vl-stripe-bar shape-rect"
      :style="{ backgroundColor: stripeColor }"
      aria-hidden="true"
    />
    <div class="vl-stripe-body">
      <div class="vl-stripe-left">
        <div class="vl-stripe-title-row">
          <span class="vl-stripe-title">{{ title }}</span>
          <VlPillBadge
            v-if="badgeLabel"
            :label="badgeLabel"
            :tone="badgeTone"
            font-size="var(--ui-font-xs)"
          />
          <VlPillBadge
            v-if="secondaryBadgeLabel"
            :label="secondaryBadgeLabel"
            :background-color="`color-mix(in srgb, ${secondaryBadgeColor} 14%, transparent)`"
            :text-color="secondaryBadgeColor"
            font-size="var(--ui-font-xs)"
          />
        </div>

        <div v-if="subParts.length > 1" class="vl-stripe-sub-wrap">
          <span v-for="(part, i) in subParts" :key="i" class="vl-stripe-sub-item">
            {{ part }}
          </span>
        </div>
        <div v-else-if="subText" class="vl-stripe-sub-single">
          {{ subText }}
        </div>
      </div>

      <div class="vl-stripe-right">
        <div class="vl-stripe-value">{{ valueText }}</div>
        <slot name="trailing-bottom" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.vl-stripe-tile {
  display: flex;
  align-items: stretch;
  background-color: var(--bg-surface);
  min-width: 0;
}

.vl-stripe-bar {
  width: 4px;
  flex-shrink: 0;
}

.vl-stripe-body {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 12px 9px 10px;
}

.vl-stripe-left {
  flex: 11;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.vl-stripe-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 3px 6px;
}

.vl-stripe-title {
  font-size: var(--ui-font-md);
  font-weight: 600;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.vl-stripe-sub-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 1px 8px;
}

.vl-stripe-sub-item,
.vl-stripe-sub-single {
  font-size: var(--ui-font-xs);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.vl-stripe-sub-item {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vl-stripe-sub-single {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.vl-stripe-right {
  flex: 9;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
}

.vl-stripe-value {
  font-size: var(--ui-font-lg);
  font-weight: 500;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
</style>
