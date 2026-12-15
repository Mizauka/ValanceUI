<script setup lang="ts">
import { computed } from 'vue'
import VlIcon from '../icons/VlIcon.vue'
import VlCollapse from '../layout/VlCollapse.vue'
import type { IconName } from '../icons/iconRegistry'

const props = withDefaults(
  defineProps<{
    accentColor?: string
    tone?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
    icon?: IconName
    title?: string
    backgroundAlpha?: number
    collapsible?: boolean
    expanded?: boolean
    countLabel?: string
  }>(),
  {
    accentColor: undefined,
    tone: 'info',
    icon: undefined,
    title: undefined,
    backgroundAlpha: 0.08,
    collapsible: false,
    expanded: true,
    countLabel: undefined,
  },
)

const emit = defineEmits<{
  (e: 'update:expanded', val: boolean): void
  (e: 'toggle', val: boolean): void
}>()

const toneColorMap: Record<string, string> = {
  primary: 'var(--accent-primary)',
  secondary: 'var(--accent-secondary)',
  success: 'var(--accent-success)',
  warning: 'var(--accent-warning)',
  danger: 'var(--accent-danger)',
  info: 'var(--accent-info)',
  neutral: 'var(--divider-strong)',
}

const resolvedAccent = computed(() => props.accentColor ?? toneColorMap[props.tone] ?? 'var(--accent-info)')

const bannerStyle = computed(() => {
  const pct = Math.round(Math.max(0, Math.min(1, props.backgroundAlpha)) * 100)
  return {
    '--vl-callout-accent': resolvedAccent.value,
    '--vl-callout-bg-pct': `${pct}%`,
  }
})

function handleHeaderClick() {
  if (!props.collapsible) return
  const next = !props.expanded
  emit('update:expanded', next)
  emit('toggle', next)
}
</script>

<template>
  <div class="vl-callout-banner shape-rect" :style="bannerStyle">
    <div
      v-if="title || icon || $slots.trailing || collapsible"
      class="vl-callout-head"
      :class="{ 'is-clickable': collapsible }"
      :role="collapsible ? 'button' : undefined"
      :tabindex="collapsible ? 0 : undefined"
      :aria-expanded="collapsible ? expanded : undefined"
      @click="handleHeaderClick"
      @keydown.enter.prevent="handleHeaderClick"
      @keydown.space.prevent="handleHeaderClick"
    >
      <VlIcon v-if="icon" :name="icon" :size="13" class="vl-callout-icon" />
      <span v-if="title" class="vl-callout-title">{{ title }}</span>
      <span v-if="countLabel" class="vl-callout-count">{{ countLabel }}</span>
      <slot name="trailing" />
      <VlIcon
        v-if="collapsible"
        name="chevron-down"
        :size="12"
        class="vl-callout-chevron"
        :class="{ rotated: expanded }"
      />
    </div>

    <VlCollapse v-if="collapsible" :open="expanded">
      <div class="vl-callout-body">
        <slot />
      </div>
    </VlCollapse>
    <div v-else class="vl-callout-body">
      <slot />
    </div>

    <template v-if="$slots.footer">
      <div class="vl-callout-divider" />
      <div class="vl-callout-footer">
        <slot name="footer" />
      </div>
    </template>
  </div>
</template>

<style scoped>
.vl-callout-banner {
  display: flex;
  flex-direction: column;
  border-left: 3px solid var(--vl-callout-accent, var(--accent-info));
  background-color: color-mix(
    in srgb,
    var(--vl-callout-accent, var(--accent-info)) var(--vl-callout-bg-pct, 8%),
    transparent
  );
}

.vl-callout-head {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 9px 11px 6px 11px;
}

.vl-callout-head.is-clickable {
  cursor: pointer;
  user-select: none;
}

.vl-callout-head.is-clickable:focus-visible {
  outline: 2px solid var(--vl-callout-accent, var(--accent-primary));
  outline-offset: -2px;
}

.vl-callout-icon {
  color: var(--vl-callout-accent, var(--accent-info));
  flex-shrink: 0;
}

.vl-callout-title {
  flex: 1;
  min-width: 0;
  font-size: var(--ui-font-sm);
  font-weight: 600;
  color: var(--text-primary);
}

.vl-callout-count {
  font-size: var(--ui-font-xs);
  font-weight: 700;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.vl-callout-chevron {
  color: var(--text-muted);
  flex-shrink: 0;
  transition: transform 0.22s var(--ease-standard);
}

.vl-callout-chevron.rotated {
  transform: rotate(180deg);
}

.vl-callout-body {
  display: flex;
  flex-direction: column;
}

.vl-callout-divider {
  height: 1px;
  background-color: color-mix(
    in srgb,
    var(--vl-callout-accent, var(--accent-info)) 16%,
    transparent
  );
}

.vl-callout-footer {
  display: flex;
  align-items: center;
}
</style>
