<script setup lang="ts">
import VlIconButton from '../primitives/VlIconButton.vue'

withDefaults(
  defineProps<{
    compactTitle?: string
    showReset?: boolean
    resetTooltip?: string
    resetTone?: 'neutral' | 'primary' | 'secondary' | 'danger'
  }>(),
  {
    compactTitle: undefined,
    showReset: false,
    resetTooltip: '',
    resetTone: 'primary',
  },
)

const emit = defineEmits<{
  (e: 'reset'): void
}>()
</script>

<template>
  <div class="vl-chart-compact-header">
    <div class="vl-chart-compact-row">
      <span v-if="compactTitle" class="vl-chart-compact-title">{{ compactTitle }}</span>
      <span v-else class="vl-chart-compact-spacer" />
      <slot name="trailing" />
      <VlIconButton
        v-if="showReset"
        icon="reset"
        size="sm"
        :tone="resetTone"
        morph-on-hover
        :title="resetTooltip"
        :aria-label="resetTooltip || 'Reset'"
        @click="emit('reset')"
      />
    </div>
    <div class="vl-chart-compact-divider" />
  </div>
</template>

<style scoped>
.vl-chart-compact-header {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.vl-chart-compact-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
}

.vl-chart-compact-title {
  flex: 1;
  min-width: 0;
  font-size: var(--ui-font-sm);
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vl-chart-compact-spacer {
  flex: 1;
}

.vl-chart-compact-divider {
  height: 1px;
  background-color: var(--divider-hairline);
}
</style>
