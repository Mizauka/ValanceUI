<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch, type CSSProperties } from 'vue'
import VlIconButton from '../primitives/VlIconButton.vue'
import VlMotionOverlay from '../primitives/VlMotionOverlay.vue'
import VlCollapsibleMobileBar from '../navigation/VlCollapsibleMobileBar.vue'
import VlScrollArea from '../layout/VlScrollArea.vue'
import { useExpandableHeader } from '../../composables/useExpandableHeader'
import { useBackHandler } from '../../composables/useBackNavigation'
import { useLocale } from '../../composables/useLocale'
import { prefersReducedMotion, useFocusMemory } from '../../styles/motion'
import { VL_SPRINGS, VlSpring } from '../../styles/vlSpring'

const { messages } = useLocale()

export interface VlSourceRect {
  left: number
  top: number
  width: number
  height: number
}

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    subtitle?: string
    showScrollDivider?: boolean
    scrollable?: boolean
    contained?: boolean
    backLabel?: string
    sourceRect?: VlSourceRect | null
    sharedTitle?: boolean
    edgeSwipeBack?: boolean
    backgroundColor?: string
  }>(),
  {
    subtitle: undefined,
    showScrollDivider: true,
    scrollable: true,
    contained: false,
    backLabel: undefined,
    sourceRect: null,
    sharedTitle: false,
    edgeSwipeBack: true,
    backgroundColor: undefined,
  },
)

const emit = defineEmits<{
  (e: 'update:open', open: boolean): void
  (e: 'close'): void
  (e: 'back-progress', progress: number): void
}>()

const isClient = typeof window !== 'undefined'
const headerCtrl = useExpandableHeader()
const focusMem = useFocusMemory()

const pageRef = ref<HTMLElement | null>(null)
const swipeOffset = ref(0)
const swiping = ref(false)
const backProgress = ref(0)

const swipeSpring = new VlSpring(0, { rest: 0.5 })
swipeSpring.subscribe((val) => {
  swipeOffset.value = val
  const w = pageRef.value?.clientWidth || (isClient ? window.innerWidth : 390)
  const p = Math.max(0, Math.min(1, val / Math.max(1, w)))
  backProgress.value = p
  emit('back-progress', p)
})

let edgeStartX = 0
let edgeStartY = 0
let edgeStartTime = 0
let edgeLocked = false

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
  220,
)

watch(
  () => props.open,
  (isOpen, prev) => {
    if (isOpen && !prev) {
      focusMem.capture()
      swipeSpring.jumpTo(0)
      headerCtrl.setExpanded(false)
    } else if (!isOpen && prev) {
      focusMem.restore()
    }
  },
)

function onPagePointerDown(e: PointerEvent) {
  headerCtrl.onPointerDown(e)
  if (!props.edgeSwipeBack || !props.open || e.button !== 0) return
  const rect = pageRef.value?.getBoundingClientRect()
  const localX = rect ? e.clientX - rect.left : e.clientX
  if (localX > 28) return
  const target = e.target as HTMLElement | null
  if (target?.closest('[data-no-drawer-gesture]')) return

  swiping.value = true
  edgeLocked = false
  edgeStartX = e.clientX
  edgeStartY = e.clientY
  edgeStartTime = Date.now()

  if (isClient) {
    window.addEventListener('pointermove', onEdgeMove, { passive: true })
    window.addEventListener('pointerup', onEdgeUp)
    window.addEventListener('pointercancel', onEdgeUp)
  }
}

function onEdgeMove(e: PointerEvent) {
  if (!swiping.value) return
  const dx = e.clientX - edgeStartX
  const dy = e.clientY - edgeStartY
  if (!edgeLocked) {
    if (Math.hypot(dx, dy) < 8) return
    if (Math.abs(dy) > Math.abs(dx) || dx < 0) {
      cleanupEdge()
      swiping.value = false
      return
    }
    edgeLocked = true
  }
  swipeSpring.jumpTo(Math.max(0, dx))
}

function cleanupEdge() {
  if (!isClient) return
  window.removeEventListener('pointermove', onEdgeMove)
  window.removeEventListener('pointerup', onEdgeUp)
  window.removeEventListener('pointercancel', onEdgeUp)
}

function onEdgeUp(e: PointerEvent) {
  cleanupEdge()
  if (!swiping.value) return
  swiping.value = false
  if (!edgeLocked) return
  const dx = Math.max(0, e.clientX - edgeStartX)
  const dt = Math.max(0.016, (Date.now() - edgeStartTime) / 1000)
  const vx = dx / dt
  const w = pageRef.value?.clientWidth || (isClient ? window.innerWidth : 390)

  if (dx > w * 0.34 || vx > 480) {
    close()
    swipeSpring.jumpTo(0)
  } else {
    swipeSpring.springTo(0, VL_SPRINGS.sheet)
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) close()
}

const pageDynamicStyle = computed<CSSProperties>(() => {
  const style: CSSProperties = {}
  if (props.backgroundColor) style.backgroundColor = props.backgroundColor
  if (swipeOffset.value > 0.5) {
    style.transform = `translate3d(${swipeOffset.value.toFixed(1)}px, 0, 0)`
    style.boxShadow = `-12px 0 32px rgba(0, 0, 0, ${(0.22 * (1 - backProgress.value)).toFixed(3)})`
  }
  return style
})

const transitionName = computed(() => {
  if (prefersReducedMotion()) return 'vl-push-reduced'
  return props.sourceRect ? 'vl-push-continuity' : 'vl-push-slide'
})

onMounted(() => {
  if (isClient) window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  cleanupEdge()
  swipeSpring.dispose()
  if (isClient) window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body" :disabled="contained || !isClient">
    <Transition :name="transitionName">
      <div
        v-if="open"
        ref="pageRef"
        class="vl-push-page vl-motion-shadow shape-rect"
        :class="{ contained, swiping }"
        :style="pageDynamicStyle"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        @pointerdown="onPagePointerDown"
        @pointermove="headerCtrl.onPointerMove"
        @pointerup="headerCtrl.onPointerUp"
      >
        <VlMotionOverlay class="vl-push-page-inner">
          <VlCollapsibleMobileBar
            :title="title"
            :subtitle="subtitle"
            :controller="headerCtrl"
            :show-scroll-divider="showScrollDivider"
            :background-color="backgroundColor"
          >
            <template #leading>
              <VlIconButton
                icon="arrow-left"
                size="md"
                circular
                tone="neutral"
                :title="backLabel ?? messages.pushPage.backLabel"
                :aria-label="backLabel ?? messages.pushPage.backLabel"
                class="vl-push-back-btn"
                @click="close"
              />
            </template>
            <template v-if="$slots.trailing" #trailing>
              <slot name="trailing" />
            </template>
            <template v-if="$slots['header-bottom']" #bottom>
              <slot name="header-bottom" />
            </template>
          </VlCollapsibleMobileBar>

          <VlScrollArea
            v-if="scrollable"
            class="vl-push-scroll"
            @scroll="headerCtrl.onScroll"
          >
            <div class="vl-push-body">
              <slot />
            </div>
          </VlScrollArea>
          <div v-else class="vl-push-static-body">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="vl-push-footer">
            <slot name="footer" />
          </footer>
        </VlMotionOverlay>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.vl-push-page {
  position: fixed;
  inset: 0;
  z-index: 210;
  display: flex;
  flex-direction: column;
  background-color: var(--bg-base);
  overflow: hidden;
  will-change: transform, opacity;
}

.vl-push-page.contained {
  position: absolute;
  z-index: 70;
}

.vl-push-page-inner {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.vl-push-scroll {
  flex: 1;
  min-height: 0;
}

.vl-push-body {
  padding: var(--pane-pad);
}

.vl-push-static-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.vl-push-footer {
  flex-shrink: 0;
  padding: 10px var(--pane-pad) calc(10px + var(--vl-safe-bottom, env(safe-area-inset-bottom, 0px)));
  border-top: 1px solid var(--divider-hairline);
  background-color: var(--bg-surface);
}

/* Slide transition */
.vl-push-slide-enter-active,
.vl-push-slide-leave-active {
  transition: transform 0.34s var(--ease-emphasized-decel), opacity 0.24s ease;
}

.vl-push-slide-enter-from,
.vl-push-slide-leave-to {
  transform: translate3d(100%, 0, 0);
}

/* Continuity transition (when sourceRect provided) */
.vl-push-continuity-enter-active,
.vl-push-continuity-leave-active {
  transition: transform 0.32s var(--ease-emphasized-decel), opacity 0.22s ease;
}

.vl-push-continuity-enter-from,
.vl-push-continuity-leave-to {
  opacity: 0;
  transform: scale(0.95);
}

/* Reduced motion */
.vl-push-reduced-enter-active,
.vl-push-reduced-leave-active {
  transition: opacity 150ms ease;
}

.vl-push-reduced-enter-from,
.vl-push-reduced-leave-to {
  opacity: 0;
}
</style>
