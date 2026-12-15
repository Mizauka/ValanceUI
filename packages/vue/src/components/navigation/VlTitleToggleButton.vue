<script setup lang="ts">
import VlIconButton from '../primitives/VlIconButton.vue'
import type { IconName } from '../icons/iconRegistry'

withDefaults(
  defineProps<{
    icon?: IconName
    active?: boolean
    circular?: boolean
    tone?: 'primary' | 'secondary' | 'neutral'
    size?: 'sm' | 'md' | 'lg'
    title?: string
  }>(),
  {
    icon: 'panel-left',
    active: false,
    circular: true,
    tone: 'primary',
    size: 'md',
    title: undefined,
  },
)

const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void
}>()
</script>

<template>
  <VlIconButton
    :icon="icon"
    :active="active"
    :circular="circular"
    :tone="tone"
    :size="size"
    :title="title"
    :aria-label="title"
    @click="emit('click', $event)"
  />
</template>
