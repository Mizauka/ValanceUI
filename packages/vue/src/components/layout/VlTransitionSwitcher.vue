<script setup lang="ts">
import { computed, ref } from 'vue'
import { prefersReducedMotion } from '../../styles/motion'

export type VlTransitionVariant =
  | 'fade-through'
  | 'fadeThrough'
  | 'panel-fade'
  | 'panelFade'
  | 'slide-fade-v'
  | 'slideFadeV'
  | 'slide-fade-h'
  | 'slideFadeH'

const props = withDefaults(
  defineProps<{
    variant?: VlTransitionVariant
    direction?: 1 | -1
    mode?: 'out-in' | 'in-out' | 'default'
  }>(),
  {
    variant: 'fade-through',
    direction: 1,
    mode: 'out-in',
  },
)

const animating = ref(false)

const transitionName = computed(() => {
  if (prefersReducedMotion()) return 'vl-ts-reduced'
  switch (props.variant) {
    case 'panel-fade':
    case 'panelFade':
      return 'vl-ts-panel'
    case 'slide-fade-v':
    case 'slideFadeV':
      return props.direction >= 0 ? 'vl-ts-slide-v-next' : 'vl-ts-slide-v-prev'
    case 'slide-fade-h':
    case 'slideFadeH':
      return props.direction >= 0 ? 'vl-ts-slide-h-next' : 'vl-ts-slide-h-prev'
    default:
      return 'vl-ts-fade-through'
  }
})
</script>

<template>
  <div class="vl-transition-switcher" :class="{ 'is-animating': animating }">
    <Transition
      :name="transitionName"
      :mode="mode === 'default' ? undefined : mode"
      @before-leave="animating = true"
      @before-enter="animating = true"
      @after-enter="animating = false"
      @after-leave="animating = false"
    >
      <slot />
    </Transition>
  </div>
</template>

<style scoped>
.vl-transition-switcher {
  position: relative;
  overflow: visible;
}

.vl-transition-switcher.is-animating {
  overflow: hidden;
}

/* Fade-through */
.vl-ts-fade-through-enter-active,
.vl-ts-fade-through-leave-active {
  transition: opacity 220ms var(--ease-decel), transform 220ms var(--ease-decel);
}
.vl-ts-fade-through-enter-from {
  opacity: 0;
  transform: scale(0.985);
}
.vl-ts-fade-through-leave-to {
  opacity: 0;
  transform: scale(0.992);
}

/* Panel fade */
.vl-ts-panel-enter-active,
.vl-ts-panel-leave-active {
  transition: opacity 200ms var(--ease-decel), transform 200ms var(--ease-decel);
}
.vl-ts-panel-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.vl-ts-panel-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

/* Slide fade vertical */
.vl-ts-slide-v-next-enter-active,
.vl-ts-slide-v-next-leave-active,
.vl-ts-slide-v-prev-enter-active,
.vl-ts-slide-v-prev-leave-active {
  transition: opacity 220ms var(--ease-decel), transform 220ms var(--ease-decel);
}
.vl-ts-slide-v-next-enter-from {
  opacity: 0;
  transform: translateY(14px);
}
.vl-ts-slide-v-next-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
.vl-ts-slide-v-prev-enter-from {
  opacity: 0;
  transform: translateY(-14px);
}
.vl-ts-slide-v-prev-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

/* Slide fade horizontal */
.vl-ts-slide-h-next-enter-active,
.vl-ts-slide-h-next-leave-active,
.vl-ts-slide-h-prev-enter-active,
.vl-ts-slide-h-prev-leave-active {
  transition: opacity 220ms var(--ease-decel), transform 220ms var(--ease-decel);
}
.vl-ts-slide-h-next-enter-from {
  opacity: 0;
  transform: translateX(18px);
}
.vl-ts-slide-h-next-leave-to {
  opacity: 0;
  transform: translateX(-14px);
}
.vl-ts-slide-h-prev-enter-from {
  opacity: 0;
  transform: translateX(-18px);
}
.vl-ts-slide-h-prev-leave-to {
  opacity: 0;
  transform: translateX(14px);
}

/* Reduced motion: uniform 150ms fade */
.vl-ts-reduced-enter-active,
.vl-ts-reduced-leave-active {
  transition: opacity 150ms ease;
}
.vl-ts-reduced-enter-from,
.vl-ts-reduced-leave-to {
  opacity: 0;
}
</style>
