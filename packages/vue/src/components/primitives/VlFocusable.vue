<script setup lang="ts">
import { ref } from 'vue'

const props = withDefaults(
  defineProps<{
    enabled?: boolean
    tag?: string
    role?: string
    ariaLabel?: string
  }>(),
  {
    enabled: true,
    tag: 'div',
    role: 'button',
    ariaLabel: undefined,
  },
)

const emit = defineEmits<{
  (e: 'activate'): void
}>()

const focused = ref(false)
let pointerTriggered = false

function onPointerDown(): void {
  pointerTriggered = true
}

function onFocus(): void {
  if (!props.enabled) return
  focused.value = !pointerTriggered
  pointerTriggered = false
}

function onBlur(): void {
  focused.value = false
  pointerTriggered = false
}

function onKeydown(e: KeyboardEvent): void {
  if (!props.enabled) return
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    emit('activate')
  }
}
</script>

<template>
  <component
    :is="tag"
    class="vl-focusable"
    :class="{ 'is-focused': focused, 'is-disabled': !enabled }"
    :role="role"
    :aria-label="ariaLabel"
    :aria-disabled="!enabled || undefined"
    :tabindex="enabled ? 0 : -1"
    @pointerdown="onPointerDown"
    @focus="onFocus"
    @blur="onBlur"
    @keydown="onKeydown"
  >
    <slot :focused="focused" />
  </component>
</template>

<style scoped>
.vl-focusable {
  outline: none;
}

.vl-focusable.is-focused {
  outline: 2px solid var(--accent-primary);
  outline-offset: 2px;
}
</style>
