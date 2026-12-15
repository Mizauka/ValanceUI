<script setup lang="ts">
withDefaults(
  defineProps<{
    dots: number
    color: string
    label: string
    overflowDots?: number
    trailingText?: string
  }>(),
  {
    overflowDots: 0,
    trailingText: undefined,
  },
)
</script>

<template>
  <div class="vl-severity-dots">
    <div class="vl-sd-left">
      <span
        v-for="i in dots"
        :key="i"
        class="vl-sd-dot shape-circle"
        :style="{ backgroundColor: color }"
        aria-hidden="true"
      />
      <span v-if="overflowDots > 0" class="vl-sd-overflow" :style="{ color }">
        +{{ overflowDots }}
      </span>
      <span class="vl-sd-label" :style="{ color }">{{ label }}</span>
    </div>
    <span v-if="trailingText" class="vl-sd-trailing">{{ trailingText }}</span>
  </div>
</template>

<style scoped>
.vl-severity-dots {
  padding-top: 3px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.vl-sd-left {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}

.vl-sd-dot {
  width: 7px;
  height: 7px;
  flex-shrink: 0;
}

.vl-sd-overflow {
  font-size: var(--ui-font-xs);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.vl-sd-label {
  margin-left: 2px;
  font-size: var(--ui-font-xs);
  font-weight: 600;
}

.vl-sd-trailing {
  font-size: var(--ui-font-xs);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
</style>
