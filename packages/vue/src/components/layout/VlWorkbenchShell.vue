<script setup lang="ts">
import { computed, type CSSProperties } from 'vue'
import VlSplitPane from './VlSplitPane.vue'
import VlPushDrawer from './VlPushDrawer.vue'
import VlMotionOverlay from '../primitives/VlMotionOverlay.vue'
import { prefersReducedMotion } from '../../styles/motion'

const props = withDefaults(
  defineProps<{
    isMobile?: boolean
    mobileDrawerOpen?: boolean
    mobileDrawerFullScreen?: boolean
    mobileDrawerDisabled?: boolean
    mobileDrawerCornerRadius?: number
    mobileDockProgress?: number
    mobileOverlayProgress?: number
    mobileBackProgress?: number
    dualMode?: boolean
    leftVisible?: boolean
    rightVisible?: boolean
    leftWidth?: number
    rightWidth?: number
    dualSideRatio?: number
    hasLeft?: boolean
    hasRight?: boolean
  }>(),
  {
    isMobile: false,
    mobileDrawerOpen: false,
    mobileDrawerFullScreen: false,
    mobileDrawerDisabled: false,
    mobileDrawerCornerRadius: 0,
    mobileDockProgress: 0,
    mobileOverlayProgress: 0,
    mobileBackProgress: 0,
    dualMode: false,
    leftVisible: true,
    rightVisible: false,
    leftWidth: 288,
    rightWidth: 288,
    dualSideRatio: 0.4,
    hasLeft: true,
    hasRight: true,
  },
)

const emit = defineEmits<{
  (e: 'update:mobileDrawerOpen', open: boolean): void
  (e: 'update:leftWidth', w: number): void
  (e: 'update:rightWidth', w: number): void
  (e: 'update:dualSideRatio', ratio: number): void
}>()

const mobileRecessStyle = computed<CSSProperties>(() => {
  const p = Math.max(0, Math.min(1, props.mobileDockProgress))
  if (p <= 0.001 || prefersReducedMotion()) return {}
  const scale = 1 - 0.06 * p
  const radius = 16 * p
  return {
    transform: `scale(${scale.toFixed(4)})`,
    borderRadius: `${radius.toFixed(1)}px`,
    boxShadow: `0 12px 32px rgba(0, 0, 0, ${(0.18 * p).toFixed(3)})`,
  }
})
</script>

<template>
  <!-- Mobile Push-Drawer Shell -->
  <VlPushDrawer
    v-if="isMobile"
    :open="mobileDrawerOpen"
    :full-screen="mobileDrawerFullScreen"
    :disabled="mobileDrawerDisabled"
    :content-corner-radius="mobileDrawerCornerRadius"
    :overlay-parallax-progress="mobileOverlayProgress"
    :back-progress="mobileBackProgress"
    @update:open="emit('update:mobileDrawerOpen', $event)"
  >
    <template v-if="$slots['mobile-drawer-backdrop']" #drawer-backdrop>
      <slot name="mobile-drawer-backdrop" />
    </template>

    <template #drawer>
      <slot name="mobile-drawer" />
    </template>

    <div class="vl-wb-mobile-stage-outer" :class="{ recessed: mobileDockProgress > 0.001 }">
      <div class="vl-wb-mobile-recess vl-motion-shadow" :style="mobileRecessStyle">
        <slot name="titlebar" />
        <div class="vl-wb-mobile-host shape-rect">
          <slot name="center" />
        </div>
      </div>
      <slot name="mobile-dock" />
    </div>

    <template #overlay>
      <slot name="mobile-overlay" />
    </template>
  </VlPushDrawer>

  <!-- Desktop / Tablet Multi-Pane Workbench Shell -->
  <VlMotionOverlay v-else class="vl-wb-shell shape-rect">
    <slot name="titlebar" />

    <VlSplitPane
      :left-visible="leftVisible"
      :right-visible="rightVisible"
      :left-width="leftWidth"
      :right-width="rightWidth"
      :dual-mode="dualMode"
      :dual-side-ratio="dualSideRatio"
      :has-left="hasLeft"
      :has-right="hasRight"
      @update:left-width="emit('update:leftWidth', $event)"
      @update:right-width="emit('update:rightWidth', $event)"
      @update:dual-side-ratio="emit('update:dualSideRatio', $event)"
    >
      <template #activity>
        <slot name="activity" />
      </template>
      <template #left>
        <slot name="left" />
      </template>
      <template #center>
        <slot name="center" />
      </template>
      <template #right>
        <slot name="right" />
      </template>
    </VlSplitPane>

    <slot name="statusbar" />
  </VlMotionOverlay>
</template>

<style scoped>
.vl-wb-shell {
  width: 100vw;
  height: 100vh;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: var(--bg-base);
}

.vl-wb-mobile-stage-outer {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: var(--bg-base);
}

.vl-wb-mobile-stage-outer.recessed {
  background-color: #000000;
}

.vl-wb-mobile-recess {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: var(--bg-base);
  transform-origin: center top;
  will-change: transform;
}

.vl-wb-mobile-host {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
</style>
