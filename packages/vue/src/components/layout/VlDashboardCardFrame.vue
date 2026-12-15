<script setup lang="ts">
import VlSectionHeader from './VlSectionHeader.vue'

withDefaults(
  defineProps<{
    editing?: boolean
    title: string
    meta?: string
  }>(),
  {
    editing: false,
    meta: undefined,
  },
)
</script>

<template>
  <slot v-if="editing" />
  <div v-else class="vl-dash-card-frame">
    <VlSectionHeader :title="title" :meta="meta">
      <template v-if="$slots.action" #action>
        <slot name="action" />
      </template>
    </VlSectionHeader>
    <slot />
  </div>
</template>

<style scoped>
.vl-dash-card-frame {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
</style>
