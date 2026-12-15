<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, watch, type CSSProperties } from 'vue'
import VlIconButton from '../primitives/VlIconButton.vue'
import VlMotionOverlay from '../primitives/VlMotionOverlay.vue'
import { useBackHandler } from '../../composables/useBackNavigation'
import { useLocale } from '../../composables/useLocale'
import { useFocusMemory } from '../../styles/motion'
import type { VlSourceRect } from './VlPushPage.vue'

const { messages } = useLocale()

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    description?: string
    tone?: 'primary' | 'secondary' | 'danger'
    width?: string
    contained?: boolean
    closeOnBackdrop?: boolean
    showCloseButton?: boolean
    sourceRect?: VlSourceRect | null
    backProgress?: number
  }>(),
  {
    tone: 'primary',
    width: '440px',
    contained: false,
    closeOnBackdrop: true,
    showCloseButton: true,
    sourceRect: null,
    backProgress: 0,
  },
)

const emit = defineEmits<{
  (e: 'update:open', open: boolean): void
  (e: 'close'): void
}>()

const isClient = typeof window !== 'undefined'
const focusMem = useFocusMemory()

watch(
  () => props.open,
  (isOpen, prev) => {
    if (isOpen && !prev) focusMem.capture()
    else if (!isOpen && prev) focusMem.restore()
  },
)

const cardStyle = computed<CSSProperties>(() => {
  const style: CSSProperties = {
    width: `min(100%, ${props.width})`,
  }
  if (props.backProgress > 0.001) {
    const p = Math.max(0, Math.min(1, props.backProgress))
    style.transform = `scale(${(1 - 0.08 * p).toFixed(4)})`
    style.opacity = `${(1 - 0.25 * p).toFixed(3)}`
  }
  return style
})

function close() {
  emit('update:open', false)
  emit('close')
}

useBackHandler(
  computed(() => props.open && !props.contained),
  () => {
    close()
    return true
  },
  300,
)

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) close()
}

onMounted(() => {
  if (typeof window !== 'undefined') window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body" :disabled="contained || !isClient">
    <Transition name="sheet-backdrop">
      <div
        v-if="open"
        class="vl-dialog-overlay shape-rect"
        :class="{ contained }"
        @click.self="closeOnBackdrop && close()"
      >
      <section
        class="vl-dialog-card shape-rect"
        :class="[`t-${tone}`, { 'from-source': Boolean(sourceRect) }]"
        :style="cardStyle"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
      >
        <VlMotionOverlay class="vl-dialog-inner">
          <div class="vl-dialog-top-bar shape-rect" />

          <header class="vl-dialog-head">
            <div class="vl-dialog-titles">
              <h3 class="vl-dialog-title">{{ title }}</h3>
              <p v-if="description" class="vl-dialog-desc">{{ description }}</p>
            </div>
            <VlIconButton
              v-if="showCloseButton"
              icon="close"
              size="sm"
              morph-on-hover
              :title="messages.common.close"
              :aria-label="messages.common.close"
              class="vl-dialog-close"
              @click="close"
            />
          </header>

          <div v-if="$slots.default" class="vl-dialog-body">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="vl-dialog-foot">
            <slot name="footer" />
          </footer>
        </VlMotionOverlay>
      </section>
    </div>
  </Transition>
  </Teleport>
</template>

<style scoped>
.vl-dialog-overlay {
  position: fixed;
  inset: 0;
  z-index: 260;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background-color: rgba(24, 21, 18, 0.42);
}

.vl-dialog-overlay.contained {
  position: absolute;
  z-index: 80;
}

.vl-dialog-card {
  position: relative;
  background-color: var(--bg-base);
  border: 1px solid var(--divider-strong);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  animation: vl-dialog-pop 0.28s var(--ease-emphasized-decel);
}

@keyframes vl-dialog-pop {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.vl-dialog-top-bar {
  height: 3px;
  width: 100%;
  background-color: var(--accent-primary);
}

.vl-dialog-card.t-secondary .vl-dialog-top-bar {
  background-color: var(--accent-secondary);
}

.vl-dialog-card.t-danger .vl-dialog-top-bar {
  background-color: var(--accent-danger);
}

.vl-dialog-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px 10px 16px;
  background-color: var(--bg-surface);
  border-bottom: 1px solid var(--divider-hairline);
}

.vl-dialog-titles {
  min-width: 0;
}

.vl-dialog-title {
  margin: 0;
  font-size: var(--ui-font-lg);
  font-weight: 800;
  color: var(--text-primary);
}

.vl-dialog-desc {
  margin: 4px 0 0 0;
  font-size: var(--ui-font-sm);
  color: var(--text-secondary);
  line-height: 1.5;
}

.vl-dialog-inner {
  display: flex;
  flex-direction: column;
}

.vl-dialog-card.from-source {
  animation: vl-dialog-continuity 0.28s var(--ease-emphasized-decel);
}

@keyframes vl-dialog-continuity {
  from {
    opacity: 0;
    transform: scale(0.92);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.vl-dialog-close {
  flex-shrink: 0;
}

.vl-dialog-body {
  padding: 16px;
  font-size: var(--ui-font-md);
  color: var(--text-secondary);
  line-height: 1.65;
}

.vl-dialog-foot {
  padding: 12px 16px;
  border-top: 1px solid var(--divider-hairline);
  background-color: var(--bg-surface);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}
</style>
