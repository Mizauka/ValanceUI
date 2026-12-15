<script setup lang="ts">
withDefaults(
  defineProps<{
    top?: number
    bottom?: number
  }>(),
  {
    top: 18,
    bottom: 16,
  },
)
</script>

<template>
  <div
    class="vl-section-divider"
    role="separator"
    :style="{ paddingTop: `${top}px`, paddingBottom: `${bottom}px` }"
  >
    <div class="vl-sd-line" />
  </div>
</template>

<style scoped>
.vl-section-divider {
  width: 100%;
}

.vl-sd-line {
  height: 1px;
  background-color: var(--divider-hairline);
}
</style>
