<script setup lang="ts">
import { computed } from 'vue'
import { useToast, type ToastMessage } from '../../composables/useToast'

const props = withDefaults(
  defineProps<{
    toast?: ToastMessage | null
    position?: 'bottom' | 'top'
    contained?: boolean
    bottomOffset?: string
  }>(),
  {
    toast: undefined,
    position: 'bottom',
    contained: false,
    bottomOffset: undefined,
  },
)

const store = useToast()
const activeToast = computed(() =>
  props.toast !== undefined ? props.toast : store.toast.value,
)

const resolvedBottom = computed(() => activeToast.value?.bottomOffset ?? props.bottomOffset)

function handleDismiss() {
  if (props.toast === undefined) {
    store.dismiss()
  }
}

function handleAction() {
  const cb = activeToast.value?.onAction
  handleDismiss()
  cb?.()
}
</script>

<template>
  <Transition name="vl-toast-fade">
    <div
      v-if="activeToast"
      class="vl-toast shape-pill"
      :class="[`t-${activeToast.tone}`, `pos-${position}`, { contained }]"
      :style="position === 'bottom' && resolvedBottom ? { bottom: resolvedBottom } : undefined"
      role="status"
      @click="handleDismiss"
    >
      <span class="vl-toast-dot shape-circle" aria-hidden="true" />
      <span class="vl-toast-text">{{ activeToast.text }}</span>
      <button
        v-if="activeToast.actionLabel"
        type="button"
        class="vl-toast-action shape-pill"
        @click.stop="handleAction"
      >
        {{ activeToast.actionLabel }}
      </button>
    </div>
  </Transition>
</template>

<style scoped>
.vl-toast {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  padding: 0 16px;
  font-size: var(--ui-font-md);
  font-weight: 700;
  max-width: calc(100vw - 28px);
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
}

.vl-toast.contained {
  position: absolute;
  max-width: calc(100% - 24px);
}

.vl-toast.pos-bottom {
  bottom: 38px;
}

.vl-toast.pos-top {
  top: 52px;
}

@media (max-width: 640px) {
  .vl-toast.pos-bottom:not(.contained) {
    bottom: calc(82px + env(safe-area-inset-bottom, 0px));
  }
}

.vl-toast.t-info {
  background-color: var(--accent-primary);
  color: var(--accent-primary-ink);
}

.vl-toast.t-success {
  background-color: var(--accent-secondary);
  color: var(--accent-secondary-ink);
}

.vl-toast.t-warning {
  background-color: var(--accent-warning);
  color: var(--accent-warning-ink);
}

.vl-toast.t-error {
  background-color: var(--accent-danger);
  color: var(--accent-danger-ink);
}

.vl-toast-dot {
  width: 7px;
  height: 7px;
  background-color: currentColor;
  flex-shrink: 0;
}

.vl-toast-text {
  overflow: hidden;
  text-overflow: ellipsis;
}

.vl-toast-action {
  margin-left: 4px;
  padding: 2px 9px;
  background-color: rgba(255, 255, 255, 0.22);
  color: currentColor;
  font-size: var(--ui-font-xs);
  font-weight: 800;
  flex-shrink: 0;
  cursor: pointer;
  transition: background-color 0.14s ease;
}

.vl-toast-action:hover {
  background-color: rgba(255, 255, 255, 0.34);
}

.vl-toast-fade-enter-active,
.vl-toast-fade-leave-active {
  transition: opacity 0.2s var(--ease-standard), transform 0.24s var(--ease-nonlinear);
}

.vl-toast-fade-enter-from,
.vl-toast-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, 8px);
}
</style>
