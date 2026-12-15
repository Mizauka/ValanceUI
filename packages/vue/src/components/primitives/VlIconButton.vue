<script setup lang="ts">
import { computed, ref, type CSSProperties } from 'vue'
import VlIcon from '../icons/VlIcon.vue'
import type { IconName } from '../icons/iconRegistry'
import { useElasticPress } from '../../composables/useElasticPress'
import { useMotionOverlay } from '../../composables/useMotionOverlay'

export interface VlHitPadding {
  top?: number
  right?: number
  bottom?: number
  left?: number
}

const props = withDefaults(
  defineProps<{
    icon?: IconName
    size?: 'xs' | 'sm' | 'md' | 'lg'
    tone?: 'primary' | 'secondary' | 'danger' | 'neutral'
    active?: boolean
    morphOnHover?: boolean
    circular?: boolean
    surface?: 'chip' | 'transparent'
    disabled?: boolean
    iconTurns?: number
    hitPadding?: number | VlHitPadding
    elastic?: boolean
    title?: string
    ariaLabel?: string
    type?: 'button' | 'submit' | 'reset'
  }>(),
  {
    size: 'md',
    tone: 'primary',
    active: false,
    morphOnHover: false,
    circular: false,
    surface: 'chip',
    disabled: false,
    iconTurns: 0,
    hitPadding: undefined,
    elastic: true,
    type: 'button',
  },
)

const iconSizeMap = {
  xs: 10,
  sm: 13,
  md: 15,
  lg: 18,
} as const

const boxPxMap = {
  xs: 20,
  sm: 28,
  md: 32,
  lg: 36,
} as const

const resolvedPad = computed(() => {
  const raw = props.hitPadding
  if (raw === undefined || raw === 0) return { top: 0, right: 0, bottom: 0, left: 0 }
  if (typeof raw === 'number') return { top: raw, right: raw, bottom: raw, left: raw }
  return {
    top: raw.top ?? 0,
    right: raw.right ?? 0,
    bottom: raw.bottom ?? 0,
    left: raw.left ?? 0,
  }
})

const hasHitPadding = computed(() => {
  const p = resolvedPad.value
  return p.top > 0 || p.right > 0 || p.bottom > 0 || p.left > 0
})

const transformOriginStr = computed(() => {
  if (!hasHitPadding.value) return 'center center'
  const p = resolvedPad.value
  const s = boxPxMap[props.size]
  const totalW = s + p.left + p.right
  const totalH = s + p.top + p.bottom
  const cx = ((p.left + s / 2) / totalW) * 100
  const cy = ((p.top + s / 2) / totalH) * 100
  return `${cx.toFixed(2)}% ${cy.toFixed(2)}%`
})

const lockedMaxSwell = computed(() => {
  if (!hasHitPadding.value) return undefined
  const s = boxPxMap[props.size]
  return Math.max(0.03, Math.min(0.18, 7.5 / Math.max(38, s)))
})

const btnRef = ref<HTMLButtonElement | null>(null)
const overlay = useMotionOverlay()

const { pressed, elasticStyle, onPointerDown } = useElasticPress(btnRef, {
  enabled: () => props.elastic && !props.disabled,
  maxSwell: lockedMaxSwell,
  transformAlignment: transformOriginStr,
  promoteZ: overlay.promote,
})

const hostStyle = computed<CSSProperties>(() => {
  const base: CSSProperties = { ...elasticStyle.value }
  if (hasHitPadding.value) {
    const p = resolvedPad.value
    base.padding = `${p.top}px ${p.right}px ${p.bottom}px ${p.left}px`
  }
  return base
})
</script>

<template>
  <button
    ref="btnRef"
    :type="type"
    class="vl-icon-btn"
    :class="[
      `sz-${size}`,
      `t-${tone}`,
      `surf-${surface}`,
      {
        'is-active': active,
        'morph-hover': morphOnHover,
        'is-circular': circular,
        'is-pressed': pressed && !disabled,
        'has-hit-padding': hasHitPadding,
      },
    ]"
    :style="hostStyle"
    :disabled="disabled"
    :title="title"
    :aria-label="ariaLabel ?? title"
    :data-no-drawer-gesture="elastic && !disabled ? '' : undefined"
    :data-no-header-drag="elastic && !disabled ? '' : undefined"
    @pointerdown="onPointerDown"
  >
    <span class="vl-icon-btn-visual">
      <span
        class="vl-icon-btn-rot"
        :style="iconTurns ? { transform: `rotate(${iconTurns}turn)` } : undefined"
      >
        <slot>
          <VlIcon v-if="icon" :name="icon" :size="iconSizeMap[size]" />
        </slot>
      </span>
    </span>
  </button>
</template>

<style scoped>
.vl-icon-btn {
  --icon-btn-size: var(--ui-row-height);
  --icon-btn-zero-bg: color-mix(in srgb, var(--bg-hover) 0%, transparent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  padding: 0;
  border: none;
  background-color: transparent;
  user-select: none;
  cursor: pointer;
}

.vl-icon-btn:not(.has-hit-padding) {
  width: var(--icon-btn-size);
  height: var(--icon-btn-size);
}

.vl-icon-btn.sz-xs {
  --icon-btn-size: 20px;
}

.vl-icon-btn.sz-sm {
  --icon-btn-size: 28px;
}

.vl-icon-btn.sz-md {
  --icon-btn-size: var(--ui-row-height);
}

.vl-icon-btn.sz-lg {
  --icon-btn-size: 36px;
}

.vl-icon-btn.morph-hover.t-primary {
  --icon-btn-zero-bg: color-mix(in srgb, var(--accent-primary) 0%, transparent);
}

.vl-icon-btn.morph-hover.t-secondary {
  --icon-btn-zero-bg: color-mix(in srgb, var(--accent-secondary) 0%, transparent);
}

.vl-icon-btn.morph-hover.t-danger {
  --icon-btn-zero-bg: color-mix(in srgb, var(--accent-danger) 0%, transparent);
}

.vl-icon-btn-visual {
  width: var(--icon-btn-size);
  height: var(--icon-btn-size);
  border-radius: 0px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  transition:
    border-radius 0.28s var(--ease-standard),
    background-color 0.2s var(--ease-standard),
    color 0.2s var(--ease-standard),
    opacity 0.18s ease;
}

.vl-icon-btn.is-pressed .vl-icon-btn-visual {
  transition-duration: 0.14s, 0.14s, 0.14s, 0.14s;
}

.vl-icon-btn-rot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.28s var(--ease-decel);
}

.vl-icon-btn.surf-chip .vl-icon-btn-visual {
  background-color: var(--bg-chip);
}

.vl-icon-btn.surf-transparent .vl-icon-btn-visual {
  background-color: var(--icon-btn-zero-bg);
}

.vl-icon-btn.is-circular .vl-icon-btn-visual {
  border-radius: calc(var(--icon-btn-size) / 2);
}

.vl-icon-btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

@media (hover: hover) and (pointer: fine) {
  .vl-icon-btn:not(:disabled):hover .vl-icon-btn-visual {
    background-color: var(--bg-hover);
    color: var(--text-primary);
  }

  .vl-icon-btn.morph-hover:not(:disabled):hover .vl-icon-btn-visual {
    border-radius: calc(var(--icon-btn-size) / 2);
  }

  .vl-icon-btn.morph-hover.t-primary:not(:disabled):hover .vl-icon-btn-visual {
    background-color: var(--accent-primary);
    color: var(--accent-primary-ink);
  }

  .vl-icon-btn.morph-hover.t-secondary:not(:disabled):hover .vl-icon-btn-visual {
    background-color: var(--accent-secondary);
    color: var(--accent-secondary-ink);
  }

  .vl-icon-btn.morph-hover.t-danger:not(:disabled):hover .vl-icon-btn-visual {
    background-color: var(--accent-danger);
    color: var(--accent-danger-ink);
  }
}

.vl-icon-btn:not(:disabled):active .vl-icon-btn-visual,
.vl-icon-btn:not(:disabled).is-pressed .vl-icon-btn-visual,
.vl-icon-btn:not(:disabled).is-touch-active .vl-icon-btn-visual {
  border-radius: calc(var(--icon-btn-size) / 2);
  background-color: color-mix(in srgb, var(--bg-hover) 92%, #000000);
  color: var(--text-primary);
}

:global([data-theme='dark']) .vl-icon-btn:not(:disabled):active .vl-icon-btn-visual,
:global([data-theme='dark']) .vl-icon-btn:not(:disabled).is-pressed .vl-icon-btn-visual {
  background-color: color-mix(in srgb, var(--bg-hover) 90%, #ffffff);
}

.vl-icon-btn.morph-hover.t-primary:not(:disabled):active .vl-icon-btn-visual,
.vl-icon-btn.morph-hover.t-primary:not(:disabled).is-pressed .vl-icon-btn-visual {
  background-color: color-mix(in srgb, var(--accent-primary) 80%, #ffffff);
  color: var(--accent-primary-ink);
}

.vl-icon-btn.morph-hover.t-secondary:not(:disabled):active .vl-icon-btn-visual,
.vl-icon-btn.morph-hover.t-secondary:not(:disabled).is-pressed .vl-icon-btn-visual {
  background-color: color-mix(in srgb, var(--accent-secondary) 80%, #ffffff);
  color: var(--accent-secondary-ink);
}

.vl-icon-btn.morph-hover.t-danger:not(:disabled):active .vl-icon-btn-visual,
.vl-icon-btn.morph-hover.t-danger:not(:disabled).is-pressed .vl-icon-btn-visual {
  background-color: color-mix(in srgb, var(--accent-danger) 80%, #ffffff);
  color: var(--accent-danger-ink);
}

.vl-icon-btn.is-active .vl-icon-btn-visual {
  border-radius: calc(var(--icon-btn-size) / 2);
}

.vl-icon-btn.is-active.t-primary .vl-icon-btn-visual {
  background-color: var(--accent-primary);
  color: var(--accent-primary-ink);
}

.vl-icon-btn.is-active.t-secondary .vl-icon-btn-visual {
  background-color: var(--accent-secondary);
  color: var(--accent-secondary-ink);
}

.vl-icon-btn.is-active.t-danger .vl-icon-btn-visual {
  background-color: var(--accent-danger);
  color: var(--accent-danger-ink);
}

.vl-icon-btn.is-active.t-neutral .vl-icon-btn-visual {
  background-color: var(--bg-hover);
  color: var(--text-primary);
}
</style>
