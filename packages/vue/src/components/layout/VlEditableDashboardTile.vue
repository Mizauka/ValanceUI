<script setup lang="ts" generic="T extends string | number = string">
import { ref } from 'vue'
import VlIcon from '../icons/VlIcon.vue'
import VlIconButton from '../primitives/VlIconButton.vue'
import VlElasticPress from '../primitives/VlElasticPress.vue'

const props = withDefaults(
  defineProps<{
    id: T
    title: string
    subtitle?: string
    editing?: boolean
    isMultiCol?: boolean
    canMovePrev?: boolean
    canMoveNext?: boolean
    canResize?: boolean
    canHide?: boolean
    spanLabel?: string
  }>(),
  {
    subtitle: undefined,
    editing: false,
    isMultiCol: true,
    canMovePrev: true,
    canMoveNext: true,
    canResize: true,
    canHide: true,
    spanLabel: '1/2',
  },
)

const emit = defineEmits<{
  (e: 'move-prev'): void
  (e: 'move-next'): void
  (e: 'cycle-span'): void
  (e: 'hide'): void
  (e: 'drop-reorder', draggedId: T): void
}>()

const dragOver = ref(false)
const dragging = ref(false)

function onDragStart(e: DragEvent) {
  dragging.value = true
  e.dataTransfer?.setData('text/vl-dashboard-tile', String(props.id))
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
}

function onDragEnd() {
  dragging.value = false
  dragOver.value = false
}

function onDragOver(e: DragEvent) {
  if (!props.editing) return
  e.preventDefault()
  dragOver.value = true
}

function onDragLeave() {
  dragOver.value = false
}

function onDrop(e: DragEvent) {
  e.preventDefault()
  dragOver.value = false
  const raw = e.dataTransfer?.getData('text/vl-dashboard-tile')
  if (!raw || raw === String(props.id)) return
  const coerced = (typeof props.id === 'number' ? Number(raw) : raw) as T
  emit('drop-reorder', coerced)
}
</script>

<template>
  <slot v-if="!editing" />
  <div
    v-else
    class="vl-edit-tile shape-rect"
    :class="{ 'is-hovered': dragOver, 'is-dragging': dragging }"
    draggable="true"
    @dragstart="onDragStart"
    @dragend="onDragEnd"
    @dragover="onDragOver"
    @dragleave="onDragLeave"
    @drop="onDrop"
  >
    <div class="vl-edit-tile-head">
      <VlIcon name="tiles" :size="13" class="vl-et-icon" />
      <span class="vl-et-title">
        {{ subtitle ? `${title} · ${subtitle}` : title }}
      </span>
      <VlIconButton
        :icon="isMultiCol ? 'arrow-left' : 'arrow-up'"
        size="sm"
        tone="neutral"
        :disabled="!canMovePrev"
        @click="emit('move-prev')"
      />
      <VlIconButton
        :icon="isMultiCol ? 'arrow-right' : 'arrow-down'"
        size="sm"
        tone="neutral"
        :disabled="!canMoveNext"
        @click="emit('move-next')"
      />
      <VlElasticPress v-if="canResize">
        <button type="button" class="vl-et-span shape-pill" @click="emit('cycle-span')">
          {{ spanLabel }}
        </button>
      </VlElasticPress>
      <VlIconButton
        v-if="canHide"
        icon="close"
        size="sm"
        tone="neutral"
        @click="emit('hide')"
      />
    </div>
    <div class="vl-edit-tile-body">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.vl-edit-tile {
  background-color: var(--bg-base);
  border: 1.25px solid color-mix(in srgb, var(--accent-primary) 42%, transparent);
  display: flex;
  flex-direction: column;
  transition:
    border-color 0.14s var(--ease-standard),
    background-color 0.14s var(--ease-standard),
    opacity 0.14s ease;
}

.vl-edit-tile.is-hovered {
  border: 2px solid var(--accent-primary);
  background-color: color-mix(in srgb, var(--bg-base) 78%, var(--accent-primary-soft));
}

.vl-edit-tile.is-dragging {
  opacity: 0.35;
}

.vl-edit-tile-head {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 8px;
  background-color: color-mix(in srgb, var(--bg-base) 28%, var(--accent-primary-soft));
  border-bottom: 1px solid color-mix(in srgb, var(--accent-primary) 28%, transparent);
  cursor: grab;
}

.vl-et-icon {
  color: var(--accent-primary-text);
  flex-shrink: 0;
}

.vl-et-title {
  flex: 1;
  min-width: 0;
  font-size: var(--ui-font-xs);
  font-weight: 700;
  color: var(--accent-primary-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vl-et-span {
  padding: 3px 7px;
  background-color: var(--bg-surface);
  border: 1px solid color-mix(in srgb, var(--accent-primary) 45%, transparent);
  color: var(--accent-primary-text);
  font-size: 10.5px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
}

.vl-edit-tile-body {
  pointer-events: none;
  opacity: 0.9;
}
</style>
