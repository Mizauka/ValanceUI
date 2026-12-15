<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useLocale } from '../../composables/useLocale'

const { messages } = useLocale()

const props = withDefaults(
  defineProps<{
    modelValue: number
    min?: number
    max?: number
    step?: number
    precision?: number
    label?: string
    hint?: string
    unit?: string
    decrementLabel?: string
    incrementLabel?: string
    showValue?: boolean
    editable?: boolean
    disabled?: boolean
  }>(),
  {
    min: -Infinity,
    max: Infinity,
    step: 1,
    precision: 2,
    unit: '',
    decrementLabel: '-',
    incrementLabel: '+',
    showValue: false,
    editable: false,
    disabled: false,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: number): void
}>()

const draftText = ref(String(props.modelValue))
watch(
  () => props.modelValue,
  (v) => {
    draftText.value = String(v)
  },
)

function commitDraft() {
  const num = Number(draftText.value.trim())
  if (Number.isFinite(num)) {
    const factor = 10 ** props.precision
    const rounded = Math.round(num * factor) / factor
    const clamped = Math.max(props.min, Math.min(props.max, rounded))
    emit('update:modelValue', clamped)
    draftText.value = String(clamped)
  } else {
    draftText.value = String(props.modelValue)
  }
}

const canDec = computed(() => !props.disabled && props.modelValue - props.step >= props.min - 1e-9)
const canInc = computed(() => !props.disabled && props.modelValue + props.step <= props.max + 1e-9)

const formatted = computed(() => {
  const factor = 10 ** props.precision
  const rounded = Math.round(props.modelValue * factor) / factor
  return `${rounded}${props.unit}`
})

function adjust(delta: number) {
  if (props.disabled) return
  const factor = 10 ** props.precision
  const raw = Math.round((props.modelValue + delta) * factor) / factor
  const clamped = Math.max(props.min, Math.min(props.max, raw))
  emit('update:modelValue', clamped)
}
</script>

<template>
  <div class="vl-stepper-wrap" :class="{ 'has-label': Boolean(label) }">
    <div v-if="label || hint" class="vl-stepper-meta">
      <span v-if="label" class="vl-stepper-label">{{ label }}</span>
      <span v-if="hint" class="vl-stepper-hint">{{ hint }}</span>
    </div>

    <div class="vl-stepper-controls">
      <button
        type="button"
        class="vl-step-btn"
        :disabled="!canDec"
        :title="messages.stepper.decTitle(decrementLabel)"
        @click="adjust(-step)"
      >
        {{ decrementLabel }}
      </button>

      <span v-if="editable" class="vl-step-edit-box">
        <input
          v-model="draftText"
          type="text"
          inputmode="decimal"
          class="vl-step-input"
          :disabled="disabled"
          :aria-label="label || 'Value'"
          @blur="commitDraft"
          @keydown.enter.prevent="commitDraft"
        />
        <span v-if="unit" class="vl-step-unit">{{ unit }}</span>
      </span>
      <span v-else-if="showValue" class="vl-step-value">{{ formatted }}</span>

      <button
        type="button"
        class="vl-step-btn"
        :disabled="!canInc"
        :title="messages.stepper.incTitle(incrementLabel)"
        @click="adjust(step)"
      >
        {{ incrementLabel }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.vl-stepper-wrap {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  user-select: none;
}

.vl-stepper-wrap.has-label {
  width: 100%;
}

.vl-stepper-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.vl-stepper-label {
  font-size: var(--ui-font-md);
  font-weight: 700;
  color: var(--text-primary);
}

.vl-stepper-hint {
  font-size: var(--ui-font-sm);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.vl-stepper-controls {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.vl-step-btn {
  width: var(--ui-row-height);
  height: var(--ui-row-height);
  border-radius: 0px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: var(--ui-font-md);
  font-weight: 800;
  background-color: var(--bg-chip);
  color: var(--text-primary);
  transition:
    border-radius 0.22s var(--ease-decel),
    background-color 0.14s var(--ease-decel),
    color 0.14s var(--ease-decel),
    opacity 0.14s ease;
}

.vl-step-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

@media (hover: hover) and (pointer: fine) {
  .vl-step-btn:not(:disabled):hover {
    border-radius: calc(var(--ui-row-height) / 2);
    background-color: var(--accent-primary);
    color: var(--accent-primary-ink);
  }
}

.vl-step-btn:not(:disabled):active {
  border-radius: calc(var(--ui-row-height) / 2);
  background-color: var(--accent-primary);
  color: var(--accent-primary-ink);
}

.vl-step-value {
  min-width: 44px;
  text-align: center;
  font-size: var(--ui-font-md);
  font-weight: 800;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.vl-step-edit-box {
  height: var(--ui-row-height);
  min-width: 68px;
  padding: 0 8px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  background-color: var(--bg-elevated);
  border: 1px solid var(--divider-hairline);
}

.vl-step-edit-box:focus-within {
  border-color: var(--accent-primary);
  background-color: var(--bg-base);
}

.vl-step-input {
  width: 48px;
  height: 100%;
  border: none;
  background: transparent;
  text-align: center;
  font-size: var(--ui-font-md);
  font-weight: 800;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  outline: none;
}

.vl-step-unit {
  font-size: var(--ui-font-xs);
  color: var(--text-muted);
}
</style>
