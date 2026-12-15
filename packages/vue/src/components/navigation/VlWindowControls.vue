<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import VlIconButton from '../primitives/VlIconButton.vue'
import { useLocale } from '../../composables/useLocale'

const { messages } = useLocale()

const props = withDefaults(
  defineProps<{
    maximized?: boolean
    size?: 'xs' | 'sm' | 'md' | 'lg'
    spacing?: number
    fillHeight?: boolean
    edgeInsetLeft?: number
    edgeInsetRight?: number
    minimizeTooltip?: string
    maximizeTooltip?: string
    restoreTooltip?: string
    closeTooltip?: string
  }>(),
  {
    maximized: false,
    size: 'sm',
    spacing: 6,
    fillHeight: false,
    edgeInsetLeft: 0,
    edgeInsetRight: 0,
    minimizeTooltip: undefined,
    maximizeTooltip: undefined,
    restoreTooltip: undefined,
    closeTooltip: undefined,
  },
)

const emit = defineEmits<{
  (e: 'minimize'): void
  (e: 'toggle-maximize'): void
  (e: 'close'): void
}>()

const boxPxMap = { xs: 20, sm: 28, md: 32, lg: 36 } as const
const hostRef = ref<HTMLElement | null>(null)
const hostHeight = ref(0)
let resizeObserver: ResizeObserver | null = null

const expandHits = computed(
  () => props.fillHeight || props.edgeInsetLeft > 0 || props.edgeInsetRight > 0,
)

const verticalPad = computed(() => {
  if (!props.fillHeight || hostHeight.value <= 0) return 0
  return Math.max(0, (hostHeight.value - boxPxMap[props.size]) / 2)
})

const halfGap = computed(() => props.spacing / 2)

const minHitPad = computed(() =>
  expandHits.value
    ? { top: verticalPad.value, bottom: verticalPad.value, left: props.edgeInsetLeft, right: halfGap.value }
    : undefined,
)

const maxHitPad = computed(() =>
  expandHits.value
    ? { top: verticalPad.value, bottom: verticalPad.value, left: halfGap.value, right: halfGap.value }
    : undefined,
)

const closeHitPad = computed(() =>
  expandHits.value
    ? { top: verticalPad.value, bottom: verticalPad.value, left: halfGap.value, right: props.edgeInsetRight }
    : undefined,
)

function measureHeight() {
  if (hostRef.value) {
    hostHeight.value = hostRef.value.clientHeight
  }
}

onMounted(() => {
  measureHeight()
  if (typeof ResizeObserver !== 'undefined' && hostRef.value) {
    resizeObserver = new ResizeObserver(measureHeight)
    resizeObserver.observe(hostRef.value)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})
</script>

<template>
  <div
    ref="hostRef"
    class="vl-window-controls"
    :class="{ 'fill-height': fillHeight }"
    :style="!expandHits ? { gap: `${spacing}px` } : undefined"
  >
    <VlIconButton
      icon="window-minimize"
      :size="size"
      tone="primary"
      morph-on-hover
      surface="transparent"
      :hit-padding="minHitPad"
      :title="minimizeTooltip ?? messages.windowControls.minimize"
      :aria-label="minimizeTooltip ?? messages.windowControls.minimize"
      @click="emit('minimize')"
    />
    <VlIconButton
      :icon="maximized ? 'window-restore' : 'window-maximize'"
      :size="size"
      tone="primary"
      morph-on-hover
      surface="transparent"
      :hit-padding="maxHitPad"
      :title="maximized ? (restoreTooltip ?? messages.windowControls.restore) : (maximizeTooltip ?? messages.windowControls.maximize)"
      :aria-label="maximized ? (restoreTooltip ?? messages.windowControls.restore) : (maximizeTooltip ?? messages.windowControls.maximize)"
      @click="emit('toggle-maximize')"
    />
    <VlIconButton
      icon="close"
      :size="size"
      tone="danger"
      morph-on-hover
      surface="transparent"
      :hit-padding="closeHitPad"
      :title="closeTooltip ?? messages.windowControls.close"
      :aria-label="closeTooltip ?? messages.windowControls.close"
      @click="emit('close')"
    />
  </div>
</template>

<style scoped>
.vl-window-controls {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

.vl-window-controls.fill-height {
  height: 100%;
  align-self: stretch;
}
</style>
