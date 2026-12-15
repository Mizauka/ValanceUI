<script setup lang="ts" generic="T extends string = string">
import VlSegmentedControl, { type SegmentOption } from '../forms/VlSegmentedControl.vue'
import VlDropdown, { type DropdownItem } from '../overlays/VlDropdown.vue'
import VlTooltip from '../overlays/VlTooltip.vue'
import VlIconButton from '../primitives/VlIconButton.vue'

withDefaults(
  defineProps<{
    modelValue: T
    options: SegmentOption<T>[]
    actionTone?: 'neutral' | 'primary' | 'secondary' | 'danger'
    isZoomed?: boolean
    hasSeries?: boolean
    resetTooltip?: string
    refreshTooltip?: string
    exportTooltip?: string
    exportItems?: DropdownItem[]
  }>(),
  {
    actionTone: 'primary',
    isZoomed: false,
    hasSeries: true,
    resetTooltip: '',
    refreshTooltip: '',
    exportTooltip: '',
    exportItems: () => [],
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: T): void
  (e: 'reset'): void
  (e: 'refresh'): void
  (e: 'export', formatId: string): void
}>()

function onExportSelect(item: DropdownItem) {
  emit('export', item.id)
}
</script>

<template>
  <div class="vl-chart-toolbar">
    <div class="vl-chart-toolbar-row">
      <VlSegmentedControl
        :model-value="modelValue"
        surface="activity"
        :options="options"
        @update:model-value="emit('update:modelValue', $event as T)"
      />

      <div class="vl-chart-toolbar-actions">
        <VlIconButton
          v-if="isZoomed"
          icon="reset"
          size="sm"
          :tone="actionTone"
          morph-on-hover
          :title="resetTooltip"
          :aria-label="resetTooltip || 'Reset'"
          @click="emit('reset')"
        />

        <VlIconButton
          icon="refresh"
          size="sm"
          :tone="actionTone"
          morph-on-hover
          :title="refreshTooltip"
          :aria-label="refreshTooltip || 'Refresh'"
          @click="emit('refresh')"
        />

        <VlDropdown
          v-if="exportItems.length > 0"
          align="right"
          :items="exportItems"
          @select="(item) => hasSeries && onExportSelect(item)"
        >
          <VlTooltip :text="exportTooltip">
            <VlIconButton
              icon="download"
              size="sm"
              tone="secondary"
              :disabled="!hasSeries"
              :aria-label="exportTooltip || 'Export'"
            />
          </VlTooltip>
        </VlDropdown>
      </div>
    </div>
    <div class="vl-chart-toolbar-divider" />
  </div>
</template>

<style scoped>
.vl-chart-toolbar {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.vl-chart-toolbar-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 5px 12px;
}

.vl-chart-toolbar-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.vl-chart-toolbar-divider {
  height: 1px;
  background-color: var(--divider-hairline);
}
</style>
