<script setup lang="ts">
withDefaults(
  defineProps<{
    date: string
    count: number
    isFirst?: boolean
    isLast?: boolean
    accentColor?: string
  }>(),
  {
    isFirst: false,
    isLast: false,
    accentColor: undefined,
  },
)
</script>

<template>
  <div class="vl-tl-date-row">
    <div class="vl-tl-rail" aria-hidden="true">
      <span class="vl-tl-rail-seg" :class="{ hidden: isFirst }" />
      <span
        class="vl-tl-date-mark shape-rect"
        :style="accentColor ? { backgroundColor: accentColor } : undefined"
      />
      <span class="vl-tl-rail-seg" :class="{ hidden: isLast }" />
    </div>
    <div class="vl-tl-date-body" :class="{ first: isFirst }">
      <span class="vl-tl-date-text">{{ date }}</span>
      <span class="vl-tl-date-count">{{ count }}</span>
    </div>
  </div>
</template>

<style scoped>
.vl-tl-date-row {
  display: flex;
  align-items: stretch;
  gap: 14px;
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

.vl-tl-date-mark {
  width: 8px;
  height: 8px;
  background-color: var(--accent-primary);
  flex-shrink: 0;
}

.vl-tl-date-body {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 10px 6px 0;
}

.vl-tl-date-body.first {
  padding-top: 2px;
}

.vl-tl-date-text {
  font-size: var(--ui-font-sm);
  font-weight: 800;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.vl-tl-date-count {
  font-size: var(--ui-font-xs);
  font-weight: 700;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
</style>
