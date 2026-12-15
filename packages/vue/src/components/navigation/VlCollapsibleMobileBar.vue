<script setup lang="ts">
import { computed, useSlots } from 'vue'
import type { ExpandableHeaderController } from '../../composables/useExpandableHeader'

const props = withDefaults(
  defineProps<{
    title: string
    subtitle?: string
    controller?: ExpandableHeaderController
    showScrollDivider?: boolean
    backgroundColor?: string
    collapsedHeight?: number
    expandedHeight?: number
  }>(),
  {
    subtitle: undefined,
    controller: undefined,
    showScrollDivider: true,
    backgroundColor: undefined,
    collapsedHeight: 56,
    expandedHeight: 98,
  },
)

const slots = useSlots()
const hasLeading = computed(() => Boolean(slots.leading))
const progress = computed(() => props.controller?.progress.value ?? 0)
const isScrolled = computed(() => props.controller?.scrolled.value ?? false)

const barHeight = computed(
  () => props.collapsedHeight + (props.expandedHeight - props.collapsedHeight) * progress.value,
)
</script>

<template>
  <header
    class="vl-collapsible-bar shape-rect"
    :class="{
      'show-divider': showScrollDivider && isScrolled && progress < 0.1,
      'no-leading': !hasLeading,
    }"
    :style="{
      backgroundColor: backgroundColor || undefined,
    }"
  >
    <div class="vl-cmb-main" :style="{ height: `${barHeight.toFixed(1)}px` }">
      <div class="vl-cmb-top-row" :style="{ height: `${collapsedHeight}px` }">
        <div v-if="hasLeading" class="vl-cmb-leading">
          <slot name="leading" />
        </div>

        <div
          class="vl-cmb-inline-title-wrap"
          :style="{ opacity: (1 - Math.min(1, progress * 1.4)).toFixed(3) }"
        >
          <span class="vl-cmb-inline-title">{{ title }}</span>
        </div>

        <div v-if="$slots.trailing" class="vl-cmb-trailing">
          <slot name="trailing" />
        </div>
      </div>

      <div
        v-if="progress > 0.02"
        class="vl-cmb-hero"
        :style="{
          opacity: Math.max(0, (progress - 0.15) / 0.85).toFixed(3),
          transform: `translate3d(0, ${((1 - progress) * -10).toFixed(1)}px, 0)`,
        }"
      >
        <div class="vl-cmb-hero-title">{{ title }}</div>
        <div v-if="subtitle" class="vl-cmb-hero-sub">{{ subtitle }}</div>
      </div>
    </div>

    <div v-if="$slots.bottom" class="vl-cmb-bottom">
      <slot name="bottom" />
    </div>
  </header>
</template>

<style scoped>
.vl-collapsible-bar {
  position: relative;
  z-index: 15;
  flex-shrink: 0;
  background-color: var(--bg-base);
  padding-top: var(--vl-safe-top, env(safe-area-inset-top, 0px));
  border-bottom: 1px solid transparent;
  user-select: none;
  transition: border-color 0.18s var(--ease-decel);
}

.vl-collapsible-bar.show-divider {
  border-bottom-color: var(--divider-hairline);
}

.vl-cmb-main {
  position: relative;
  overflow: hidden;
  transition: height 0.24s var(--ease-decel);
}

.vl-cmb-top-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 var(--pane-pad);
}

.vl-cmb-leading,
.vl-cmb-trailing {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.vl-cmb-inline-title-wrap {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  transition: opacity 0.16s ease;
}

.vl-cmb-inline-title {
  font-size: 16px;
  font-weight: 800;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vl-cmb-hero {
  position: absolute;
  left: var(--pane-pad);
  right: var(--pane-pad);
  bottom: 10px;
  pointer-events: none;
}

.vl-cmb-hero-title {
  font-size: 24px;
  font-weight: 800;
  color: var(--text-primary);
  line-height: 1.2;
}

.vl-cmb-hero-sub {
  margin-top: 2px;
  font-size: var(--ui-font-xs);
  color: var(--text-muted);
}

.vl-cmb-bottom {
  padding: 0 var(--pane-pad) 8px var(--pane-pad);
}
</style>
