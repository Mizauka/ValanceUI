<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import VlIconButton from '../primitives/VlIconButton.vue'
import VlMotionOverlay from '../primitives/VlMotionOverlay.vue'
import VlScrollArea from '../layout/VlScrollArea.vue'
import { useBackHandler } from '../../composables/useBackNavigation'
import { useLocale } from '../../composables/useLocale'
import { vlRubberBand } from '../../styles/vlSpring'
import { useFocusMemory, prefersReducedMotion } from '../../styles/motion'

const { messages } = useLocale()

const isClient = typeof window !== 'undefined'

const props = withDefaults(
  defineProps<{
    open: boolean
    title?: string
    placement?: 'bottom' | 'left' | 'right'
    maxHeight?: string
    maxWidth?: string
    width?: string
    expandable?: boolean
    detent?: 'half' | 'full'
    halfRatio?: number
    fullRatio?: number
    contained?: boolean
    closeOnBackdrop?: boolean
    accentTone?: 'primary' | 'secondary'
    /** Predictive back gesture progress [0, 1] when nested in a back-swipe host. */
    backProgress?: number
  }>(),
  {
    title: '',
    placement: 'bottom',
    maxHeight: '88dvh',
    maxWidth: '640px',
    width: '360px',
    expandable: false,
    detent: 'half',
    halfRatio: 0.56,
    fullRatio: 0.9,
    contained: false,
    closeOnBackdrop: true,
    accentTone: 'primary',
    backProgress: 0,
  },
)

const emit = defineEmits<{
  (e: 'update:open', open: boolean): void
  (e: 'update:detent', detent: 'half' | 'full'): void
  (e: 'close'): void
  (e: 'closed'): void
}>()

const sheetRef = ref<HTMLElement | null>(null)
const scrollAreaRef = ref<InstanceType<typeof VlScrollArea> | null>(null)
const focusMem = useFocusMemory()
const isDragging = ref(false)
const dismissing = ref(false)
const dragOffsetX = ref(0)
const dragOffsetY = ref(0)
const internalDetent = ref<'half' | 'full'>(props.detent)
const dragY = ref<number | null>(null)
const settledHalfSpacer = ref(props.expandable && props.detent === 'half')
const hostViewportHeight = ref(typeof window !== 'undefined' ? window.innerHeight || 800 : 800)

let dragStartX = 0
let dragStartY = 0
let dragLastX = 0
let dragLastY = 0
let dragLastTime = 0
let dragVelocityX = 0
let dragVelocityY = 0
let dragStartYOffset = 0
let dragStartDetent: 'half' | 'full' = 'half'
let bodyStartX = 0
let bodyStartY = 0
let bodyStartTime = 0
let bodyPullActive = false
let bodyLockedAsInnerScroll = false
let dismissFromOffset: { axis: 'X' | 'Y'; px: number } | null = null
let activeAnimCleanup: (() => void) | null = null
let settleRafId: number | null = null
let moveRafId: number | null = null
let lastMoveApplyMs = 0
let pendingClientX = 0
let pendingClientY = 0
let spacerTimer: number | null = null

function cancelMoveRaf() {
  if (moveRafId !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(moveRafId)
    moveRafId = null
  }
}

const isExpandableBottom = computed(() => props.expandable && props.placement === 'bottom')
const halfPx = computed(() => Math.round(hostViewportHeight.value * props.halfRatio))
const fullPx = computed(() =>
  Math.max(halfPx.value + 80, Math.round(hostViewportHeight.value * props.fullRatio)),
)
const halfOffsetY = computed(() => Math.max(0, fullPx.value - halfPx.value))

function detentOffsetY(detent: 'half' | 'full'): number {
  return detent === 'full' ? 0 : halfOffsetY.value
}

function restingTransform(): string {
  if (isExpandableBottom.value) {
    return `translate3d(0, ${detentOffsetY(internalDetent.value)}px, 0)`
  }
  return 'translate3d(0, 0, 0)'
}

function offscreenTransform(): string {
  if (props.placement === 'left') return 'translate3d(-100%, 0, 0)'
  if (props.placement === 'right') return 'translate3d(100%, 0, 0)'
  if (isExpandableBottom.value) return `translate3d(0, ${fullPx.value}px, 0)`
  return 'translate3d(0, 100%, 0)'
}

function syncViewportHeight() {
  if (props.contained) {
    const hostEl = sheetRef.value?.parentElement
    if (hostEl && hostEl.clientHeight > 0) {
      hostViewportHeight.value = hostEl.clientHeight
      return
    }
  }
  if (typeof window !== 'undefined' && window.innerHeight > 0) {
    hostViewportHeight.value = window.innerHeight
  }
}

function cancelSpacerTimer() {
  if (spacerTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(spacerTimer)
    spacerTimer = null
  }
}

function commitSpacerAfterSettle(next: 'half' | 'full') {
  cancelSpacerTimer()
  if (!isExpandableBottom.value) return
  if (typeof window !== 'undefined') {
    spacerTimer = window.setTimeout(() => {
      spacerTimer = null
      settledHalfSpacer.value = internalDetent.value === 'half'
    }, 390)
  } else {
    settledHalfSpacer.value = next === 'half'
  }
}

function setDetent(next: 'half' | 'full') {
  if (internalDetent.value !== next) {
    internalDetent.value = next
    emit('update:detent', next)
  }
  if (isExpandableBottom.value) {
    commitSpacerAfterSettle(next)
  }
}

function toggleDetent() {
  cancelSettleRaf()
  dragY.value = null
  dragOffsetY.value = 0
  setDetent(internalDetent.value === 'full' ? 'half' : 'full')
}

watch(
  () => props.detent,
  (next) => {
    const prev = internalDetent.value
    internalDetent.value = next
    if (prev !== next && props.open && isExpandableBottom.value) {
      commitSpacerAfterSettle(next)
    } else if (!props.open) {
      settledHalfSpacer.value = props.expandable && next === 'half'
    }
  },
)

function cancelSettleRaf() {
  if (settleRafId !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(settleRafId)
    settleRafId = null
  }
}

function clearActiveAnim() {
  activeAnimCleanup?.()
  activeAnimCleanup = null
}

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
  250,
)

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      focusMem.capture()
      syncViewportHeight()
      cancelSettleRaf()
      cancelSpacerTimer()
      internalDetent.value = props.detent
      settledHalfSpacer.value = props.expandable && props.detent === 'half'
      dragY.value = null
      dismissing.value = false
      dismissFromOffset = null
      isDragging.value = false
      dragOffsetX.value = 0
      dragOffsetY.value = 0
      void nextTick(() => {
        sheetRef.value?.focus({ preventScroll: true })
      })
    } else {
      focusMem.restore()
    }
  },
)

const currentExpandableY = computed(() => {
  if (!isExpandableBottom.value) return 0
  if (dragY.value !== null && (isDragging.value || dismissing.value || settleRafId !== null)) {
    return dragY.value
  }
  return detentOffsetY(internalDetent.value)
})

const clampedBack = computed(() => Math.max(0, Math.min(1, props.backProgress ?? 0)))

const sheetDynamicStyle = computed(() => {
  const base: Record<string, string> = {}
  const bp = clampedBack.value
  const reduced = prefersReducedMotion()
  if (props.placement === 'bottom') {
    const bpY = !reduced && bp > 0 ? Math.round(bp * 28) : 0
    const bpScale = !reduced && bp > 0 ? 1 - bp * 0.04 : 1
    if (props.expandable) {
      base.height = `${fullPx.value}px`
      base.maxHeight = `${fullPx.value}px`
      const y = Math.round(currentExpandableY.value) + bpY
      base.transform =
        bpScale < 1
          ? `translate3d(0, ${y}px, 0) scale(${bpScale.toFixed(4)})`
          : `translate3d(0, ${y}px, 0)`
      if (isDragging.value || bp > 0) base.transition = 'none'
    } else {
      base.maxHeight = props.maxHeight
      if (dragOffsetY.value > 0 && (isDragging.value || dismissing.value || settleRafId !== null)) {
        base.transform = `translate3d(0, ${dragOffsetY.value}px, 0)`
        if (isDragging.value) base.transition = 'none'
      } else if (bp > 0 && !reduced) {
        base.transform = `translate3d(0, ${bpY}px, 0) scale(${bpScale.toFixed(4)})`
        base.transition = 'none'
      }
    }
    base['--vl-sheet-max-w'] = props.maxWidth
  } else {
    base.width = props.width
    const sign = props.placement === 'left' ? -1 : 1
    if (dragOffsetX.value !== 0 && (isDragging.value || dismissing.value || settleRafId !== null)) {
      base.transform = `translate3d(${dragOffsetX.value}px, 0, 0)`
      if (isDragging.value) base.transition = 'none'
    } else if (bp > 0 && !reduced) {
      base.transform = `translate3d(${Math.round(sign * bp * 32)}px, 0, 0) scale(${(1 - bp * 0.03).toFixed(4)})`
      base.transition = 'none'
    }
  }
  return base
})

const sheetBodyStyle = computed(() => {
  if (isExpandableBottom.value && settledHalfSpacer.value) {
    return {
      paddingBottom: `${24 + halfOffsetY.value}px`,
    }
  }
  return undefined
})

const footerDynamicStyle = computed(() => {
  if (!isExpandableBottom.value) return undefined
  return {
    transform: `translate3d(0, ${Math.round(-currentExpandableY.value)}px, 0)`,
    ...(isDragging.value ? { transition: 'none' } : {}),
  }
})

const backdropDragStyle = computed(() => {
  const bp = clampedBack.value
  if (!isDragging.value) {
    if (bp > 0) {
      return { opacity: Math.max(0.05, 1 - bp * 0.65), transition: 'none' }
    }
    return undefined
  }
  if (isExpandableBottom.value) {
    const downPastHalf = Math.max(0, currentExpandableY.value - halfOffsetY.value)
    if (downPastHalf <= 0) return undefined
    const ratio = Math.max(0.05, 1 - downPastHalf / Math.max(1, halfPx.value))
    return { opacity: ratio, transition: 'none' }
  }
  const dim =
    props.placement === 'bottom'
      ? sheetRef.value?.offsetHeight || 420
      : sheetRef.value?.offsetWidth || 360
  const offset = props.placement === 'bottom' ? dragOffsetY.value : Math.abs(dragOffsetX.value)
  if (offset <= 0) return undefined
  const ratio = Math.max(0.05, 1 - offset / Math.max(1, dim))
  return {
    opacity: ratio,
    transition: 'none',
  }
})

function onBeforeEnter(el: Element) {
  clearActiveAnim()
  const htmlEl = el as HTMLElement
  htmlEl.style.transition = 'none'
  htmlEl.style.transform = offscreenTransform()
}

function onEnter(el: Element, done: () => void) {
  const htmlEl = el as HTMLElement
  syncViewportHeight()
  const targetTf = restingTransform()
  const totalDim =
    props.placement === 'bottom'
      ? isExpandableBottom.value
        ? fullPx.value - detentOffsetY(internalDetent.value)
        : htmlEl.offsetHeight || 420
      : htmlEl.offsetWidth || 360
  const durMs = Math.round(Math.min(460, Math.max(360, 310 + totalDim * 0.16)))
  void htmlEl.offsetHeight

  let settled = false
  let enterRaf: number | null = null
  const finish = () => {
    if (settled) return
    settled = true
    clearActiveAnim()
    done()
  }
  const onEnd = (e: TransitionEvent) => {
    if (e.target === htmlEl && e.propertyName === 'transform') finish()
  }
  const timer = window.setTimeout(finish, durMs + 100)
  htmlEl.addEventListener('transitionend', onEnd)
  activeAnimCleanup = () => {
    if (enterRaf !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(enterRaf)
      enterRaf = null
    }
    window.clearTimeout(timer)
    htmlEl.removeEventListener('transitionend', onEnd)
  }

  const startTransition = () => {
    enterRaf = null
    if (settled) return
    htmlEl.style.transition = `transform ${durMs}ms cubic-bezier(0.26, 0.68, 0.28, 1)`
    htmlEl.style.transform = targetTf
  }

  // Defer one animation frame so heavy sheet children never coalesce away the initial offscreen paint
  if (typeof requestAnimationFrame === 'function') {
    enterRaf = requestAnimationFrame(() => {
      void htmlEl.offsetHeight
      startTransition()
    })
  } else {
    startTransition()
  }
}

function onAfterEnter(el: Element) {
  clearActiveAnim()
  const htmlEl = el as HTMLElement
  htmlEl.style.transition = ''
  htmlEl.style.transform = isExpandableBottom.value ? restingTransform() : ''
}

function onBeforeLeave(el: Element) {
  clearActiveAnim()
  const htmlEl = el as HTMLElement
  htmlEl.style.transition = 'none'
  if (dismissFromOffset) {
    htmlEl.style.transform =
      dismissFromOffset.axis === 'Y'
        ? `translate3d(0, ${dismissFromOffset.px}px, 0)`
        : `translate3d(${dismissFromOffset.px}px, 0, 0)`
  } else {
    htmlEl.style.transform = restingTransform()
  }
}

function onLeave(el: Element, done: () => void) {
  const htmlEl = el as HTMLElement
  const totalDim =
    props.placement === 'bottom'
      ? htmlEl.offsetHeight || 420
      : htmlEl.offsetWidth || 360
  const traveled = dismissFromOffset
    ? Math.abs(dismissFromOffset.px)
    : isExpandableBottom.value
      ? detentOffsetY(internalDetent.value)
      : 0
  const remainRatio = Math.max(0.25, Math.min(1, 1 - traveled / Math.max(1, totalDim)))
  const durMs = Math.round(Math.max(260, (310 + totalDim * 0.15) * remainRatio))

  void htmlEl.offsetHeight
  let settled = false
  const finish = () => {
    if (settled) return
    settled = true
    clearActiveAnim()
    done()
  }
  const onEnd = (e: TransitionEvent) => {
    if (e.target === htmlEl && e.propertyName === 'transform') finish()
  }
  const timer = window.setTimeout(finish, durMs + 80)
  htmlEl.addEventListener('transitionend', onEnd)
  activeAnimCleanup = () => {
    window.clearTimeout(timer)
    htmlEl.removeEventListener('transitionend', onEnd)
  }
  htmlEl.style.transition = `transform ${durMs}ms cubic-bezier(0.32, 0.08, 0.24, 1)`
  htmlEl.style.transform = offscreenTransform()
}

function onAfterLeave() {
  clearActiveAnim()
  cancelSettleRaf()
  cancelSpacerTimer()
  dismissing.value = false
  dismissFromOffset = null
  dragOffsetX.value = 0
  dragOffsetY.value = 0
  dragY.value = null
  emit('closed')
}

function onAnimCancel() {
  clearActiveAnim()
}

function applyExpandableVerticalDrag(dy: number) {
  const rawY = dragStartYOffset + dy
  if (rawY < 0) {
    dragY.value = Math.round(vlRubberBand(rawY, 36))
  } else {
    dragY.value = Math.round(rawY)
  }
  dragOffsetY.value = 0
}

function releaseWithSmoothTransition() {
  isDragging.value = false
  cancelSettleRaf()
  if (typeof requestAnimationFrame === 'function') {
    settleRafId = requestAnimationFrame(() => {
      settleRafId = null
      dragY.value = null
      dragOffsetX.value = 0
      dragOffsetY.value = 0
    })
  } else {
    dragY.value = null
    dragOffsetX.value = 0
    dragOffsetY.value = 0
  }
}

function settleExpandableVerticalDrag() {
  const halfOff = halfOffsetY.value
  const halfH = halfPx.value
  const curY = dragY.value ?? dragStartYOffset
  const downPastHalf = Math.max(0, curY - halfOff)

  if (downPastHalf > 0 && (dragVelocityY > 0.42 || downPastHalf > Math.min(140, halfH * 0.24))) {
    dismissFromOffset = { axis: 'Y', px: curY }
    dismissing.value = true
    isDragging.value = false
    dragY.value = null
    close()
    return
  }

  let nextDetent: 'half' | 'full'
  if (dragStartDetent === 'full' && downPastHalf === 0 && dragVelocityY > 0.7 && curY > halfOff - 40) {
    nextDetent = 'half'
  } else if (dragVelocityY < -0.35) {
    nextDetent = 'full'
  } else if (dragVelocityY > 0.35) {
    nextDetent = 'half'
  } else if (dragStartDetent === 'half' && halfOff - curY > Math.min(72, halfOff * 0.28) && dragVelocityY <= 0.1) {
    nextDetent = 'full'
  } else {
    nextDetent = curY <= halfOff / 2 ? 'full' : 'half'
  }

  setDetent(nextDetent)
  // Keep current dragY offset for 1 animation frame after removing .dragging so CSS transform transition catches it cleanly
  releaseWithSmoothTransition()
}

function onHandlePointerDown(e: PointerEvent) {
  if (e.button !== 0 || typeof window === 'undefined') return
  cancelMoveRaf()
  cancelSettleRaf()
  cancelSpacerTimer()
  syncViewportHeight()
  isDragging.value = true
  lastMoveApplyMs = 0
  dragStartX = e.clientX
  dragStartY = e.clientY
  dragLastX = e.clientX
  dragLastY = e.clientY
  dragLastTime = typeof performance !== 'undefined' ? performance.now() : Date.now()
  dragVelocityX = 0
  dragVelocityY = 0
  dragOffsetX.value = 0
  dragOffsetY.value = 0
  dragStartDetent = internalDetent.value
  dragStartYOffset = detentOffsetY(dragStartDetent)
  if (isExpandableBottom.value) {
    dragY.value = dragStartYOffset
  }

  window.addEventListener('pointermove', onHandlePointerMove, { passive: false })
  window.addEventListener('pointerup', onHandlePointerUp)
  window.addEventListener('pointercancel', onHandlePointerUp)
}

function applyHandleMove(clientX: number, clientY: number) {
  if (props.placement === 'bottom') {
    const rawDy = clientY - dragStartY
    if (isExpandableBottom.value) {
      applyExpandableVerticalDrag(rawDy)
    } else {
      dragOffsetY.value = Math.max(0, rawDy)
    }
  } else if (props.placement === 'left') {
    dragOffsetX.value = Math.min(0, clientX - dragStartX)
  } else {
    dragOffsetX.value = Math.max(0, clientX - dragStartX)
  }
}

function onHandlePointerMove(e: PointerEvent) {
  if (!isDragging.value) return
  if (e.cancelable) e.preventDefault()
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
  const dt = Math.max(1, now - dragLastTime)
  if (props.placement === 'bottom') {
    dragVelocityY = (e.clientY - dragLastY) / dt
  } else {
    dragVelocityX = (e.clientX - dragLastX) / dt
  }
  dragLastX = e.clientX
  dragLastY = e.clientY
  dragLastTime = now

  pendingClientX = e.clientX
  pendingClientY = e.clientY
  if (
    !e.isTrusted ||
    lastMoveApplyMs === 0 ||
    now - lastMoveApplyMs >= 4 ||
    typeof requestAnimationFrame !== 'function'
  ) {
    cancelMoveRaf()
    lastMoveApplyMs = now
    applyHandleMove(pendingClientX, pendingClientY)
  } else if (moveRafId === null) {
    moveRafId = requestAnimationFrame(() => {
      moveRafId = null
      if (!isDragging.value) return
      lastMoveApplyMs = typeof performance !== 'undefined' ? performance.now() : Date.now()
      applyHandleMove(pendingClientX, pendingClientY)
    })
  }
}

function cleanupDrag() {
  if (typeof window === 'undefined') return
  window.removeEventListener('pointermove', onHandlePointerMove)
  window.removeEventListener('pointerup', onHandlePointerUp)
  window.removeEventListener('pointercancel', onHandlePointerUp)
}

function finalizeNonExpandableDrag() {
  const sheetHeight = sheetRef.value?.offsetHeight || 420
  const sheetWidth = sheetRef.value?.offsetWidth || 360
  let shouldDismiss = false
  if (props.placement === 'bottom') {
    shouldDismiss = dragVelocityY > 0.42 || dragOffsetY.value > Math.min(160, sheetHeight * 0.26)
  } else if (props.placement === 'left') {
    shouldDismiss = dragVelocityX < -0.42 || Math.abs(dragOffsetX.value) > Math.min(160, sheetWidth * 0.3)
  } else {
    shouldDismiss = dragVelocityX > 0.42 || dragOffsetX.value > Math.min(160, sheetWidth * 0.3)
  }
  if (shouldDismiss) {
    dismissFromOffset =
      props.placement === 'bottom'
        ? { axis: 'Y', px: dragOffsetY.value }
        : { axis: 'X', px: dragOffsetX.value }
    dismissing.value = true
    isDragging.value = false
    close()
    return
  }
  releaseWithSmoothTransition()
}

function onHandlePointerUp() {
  if (!isDragging.value) return
  if (moveRafId !== null) {
    cancelMoveRaf()
    applyHandleMove(pendingClientX, pendingClientY)
  }
  cleanupDrag()
  if (isExpandableBottom.value) {
    settleExpandableVerticalDrag()
    return
  }
  finalizeNonExpandableDrag()
}

function onBodyTouchStart(e: TouchEvent) {
  if (props.placement !== 'bottom' || e.touches.length !== 1) return
  const target = e.target as HTMLElement | null
  if (target?.closest('input, textarea, select, [data-no-sheet-drag], .vl-slider, .vl-clock-svg, .vl-calendar')) {
    bodyLockedAsInnerScroll = true
    return
  }
  const t = e.touches[0]!
  bodyStartX = t.clientX
  bodyStartY = t.clientY
  bodyStartTime = typeof performance !== 'undefined' ? performance.now() : Date.now()
  bodyPullActive = false
  bodyLockedAsInnerScroll = false
}

function onBodyTouchMove(e: TouchEvent) {
  if (props.placement !== 'bottom' || e.touches.length !== 1 || bodyLockedAsInnerScroll) return
  const t = e.touches[0]!
  const dx = t.clientX - bodyStartX
  const dy = t.clientY - bodyStartY

  if (!bodyPullActive) {
    if (Math.hypot(dx, dy) < 8) return
    if (Math.abs(dx) > Math.abs(dy)) {
      bodyLockedAsInnerScroll = true
      return
    }
    const vp = scrollAreaRef.value?.getViewport()
    const target = e.target as HTMLElement | null
    const innerVp = target?.closest('.csa-viewport') as HTMLElement | null
    const canScrollInnerUp =
      !!innerVp &&
      innerVp !== vp &&
      innerVp.scrollHeight > innerVp.clientHeight + 2 &&
      innerVp.scrollTop > 1
    const canScrollInnerDown =
      !!innerVp &&
      innerVp !== vp &&
      innerVp.scrollHeight > innerVp.clientHeight + 2 &&
      innerVp.scrollTop + innerVp.clientHeight < innerVp.scrollHeight - 2
    const atTop = (!vp || vp.scrollTop <= 1) && !canScrollInnerUp
    const atBottom =
      (!vp || vp.scrollTop + vp.clientHeight >= vp.scrollHeight - 2) && !canScrollInnerDown

    const canPullDown = dy > 0 && atTop
    const canPullUp = dy < 0 && atBottom && props.expandable && internalDetent.value === 'half'

    if (canPullDown || canPullUp) {
      cancelSettleRaf()
      cancelSpacerTimer()
      syncViewportHeight()
      bodyPullActive = true
      isDragging.value = true
      dragStartY = bodyStartY + Math.sign(dy) * Math.min(8, Math.abs(dy))
      dragLastY = t.clientY
      dragLastTime = bodyStartTime
      dragVelocityY = 0
      dragOffsetY.value = 0
      dragStartDetent = internalDetent.value
      dragStartYOffset = detentOffsetY(dragStartDetent)
      if (isExpandableBottom.value) {
        dragY.value = dragStartYOffset
      }
    } else {
      bodyLockedAsInnerScroll = true
      return
    }
  }

  if (e.cancelable) e.preventDefault()
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
  const dt = Math.max(1, now - dragLastTime)
  dragVelocityY = (t.clientY - dragLastY) / dt
  dragLastY = t.clientY
  dragLastTime = now
  const rawDy = t.clientY - dragStartY
  if (isExpandableBottom.value) {
    applyExpandableVerticalDrag(rawDy)
  } else {
    dragOffsetY.value = Math.max(0, rawDy)
  }
}

function onBodyTouchEnd() {
  if (!bodyPullActive) {
    bodyLockedAsInnerScroll = false
    return
  }
  bodyPullActive = false
  bodyLockedAsInnerScroll = false
  if (isExpandableBottom.value) {
    settleExpandableVerticalDrag()
  } else {
    finalizeNonExpandableDrag()
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) {
    close()
  }
}

onMounted(() => {
  syncViewportHeight()
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeydown)
    window.addEventListener('resize', syncViewportHeight, { passive: true })
  }
})

onBeforeUnmount(() => {
  clearActiveAnim()
  cancelMoveRaf()
  cancelSettleRaf()
  cancelSpacerTimer()
  cleanupDrag()
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', onKeydown)
    window.removeEventListener('resize', syncViewportHeight)
  }
})
</script>

<template>
  <Teleport to="body" :disabled="contained || !isClient">
    <Transition name="sheet-backdrop">
      <div
        v-if="open"
        class="vl-sheet-backdrop shape-rect"
        :class="{ contained }"
        :style="backdropDragStyle"
        @click="closeOnBackdrop && close()"
      />
    </Transition>

    <Transition
      :css="false"
      @before-enter="onBeforeEnter"
      @enter="onEnter"
      @after-enter="onAfterEnter"
      @enter-cancelled="onAnimCancel"
      @before-leave="onBeforeLeave"
      @leave="onLeave"
      @after-leave="onAfterLeave"
      @leave-cancelled="onAnimCancel"
    >
      <section
        v-if="open"
        ref="sheetRef"
        tabindex="-1"
        class="vl-sheet shape-rect"
        :class="[`place-${placement}`, `t-${accentTone}`, { contained, expandable, dragging: isDragging }]"
        :style="sheetDynamicStyle"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
      >
        <VlMotionOverlay class="vl-sheet-overlay">
        <div
          class="vl-sheet-head shape-rect"
          @pointerdown="onHandlePointerDown"
        >
          <div v-if="placement === 'bottom'" class="vl-sheet-handle-row">
            <span class="vl-sheet-handle shape-pill" :class="{ active: isDragging }" />
          </div>

          <div class="vl-sheet-title-row">
            <div class="vl-sheet-title-left">
              <span class="vl-sheet-accent shape-rect" />
              <h2 class="vl-sheet-title">{{ title }}</h2>
            </div>

            <div class="vl-sheet-title-right">
              <slot name="header-extra" />
              <button
                v-if="expandable && placement === 'bottom'"
                type="button"
                class="vl-sheet-detent-btn shape-pill"
                :class="{ active: internalDetent === 'full' }"
                :aria-label="internalDetent === 'full' ? messages.sheet.toHalfAria : messages.sheet.toFullAria"
                @pointerdown.stop
                @click="toggleDetent"
              >
                {{ internalDetent === 'full' ? messages.sheet.halfLabel : messages.sheet.fullLabel }}
              </button>
              <VlIconButton
                icon="close"
                size="sm"
                morph-on-hover
                :title="messages.common.close"
                :aria-label="messages.common.close"
                class="vl-sheet-close-btn"
                @pointerdown.stop
                @click="close"
              />
            </div>
          </div>
        </div>

        <div
          class="vl-sheet-scroll-wrap"
          @touchstart.passive="onBodyTouchStart"
          @touchmove="onBodyTouchMove"
          @touchend="onBodyTouchEnd"
          @touchcancel="onBodyTouchEnd"
        >
          <VlScrollArea ref="scrollAreaRef" class="vl-sheet-scroll">
            <div class="vl-sheet-body" :style="sheetBodyStyle">
              <slot />
            </div>
          </VlScrollArea>
        </div>

        <footer v-if="$slots.footer" class="vl-sheet-footer shape-rect" :style="footerDynamicStyle">
          <slot name="footer" />
        </footer>
        </VlMotionOverlay>
      </section>
    </Transition>
  </Teleport>
</template>

<style scoped>
.vl-sheet-backdrop {
  position: fixed;
  inset: 0;
  z-index: 235;
  background-color: rgba(24, 21, 18, 0.36);
}

.vl-sheet-backdrop.contained {
  position: absolute;
  z-index: 60;
}

.vl-sheet-overlay {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  width: 100%;
  height: 100%;
}

.vl-sheet:focus {
  outline: none;
}

.vl-sheet {
  position: fixed;
  z-index: 240;
  display: flex;
  flex-direction: column;
  background-color: var(--bg-base);
  overflow: hidden;
  contain: layout style;
  will-change: transform;
  transition: transform 0.36s cubic-bezier(0.26, 0.68, 0.28, 1);
}

.vl-sheet.expandable.place-bottom {
  overflow: visible;
}

.vl-sheet.expandable.place-bottom::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 100%;
  height: 44px;
  background-color: var(--bg-base);
  pointer-events: none;
}

.vl-sheet.dragging {
  transition: none;
}

.vl-sheet.contained {
  position: absolute;
  z-index: 65;
}

.vl-sheet.place-bottom {
  left: 0;
  right: 0;
  bottom: 0;
  padding-bottom: env(safe-area-inset-bottom, 0px);
  border-top: 2px solid var(--accent-primary);
}

@media (min-width: 641px) {
  .vl-sheet.place-bottom:not(.contained) {
    width: min(var(--vl-sheet-max-w, 640px), calc(100% - 48px));
    margin-inline: auto;
    border-left: 1px solid var(--divider-strong);
    border-right: 1px solid var(--divider-strong);
  }
}

.vl-sheet.place-bottom.t-secondary {
  border-top-color: var(--accent-secondary);
}

.vl-sheet.place-left {
  top: 0;
  bottom: 0;
  left: 0;
  max-width: 92%;
  border-right: 2px solid var(--accent-primary);
}

.vl-sheet.place-right {
  top: 0;
  bottom: 0;
  right: 0;
  max-width: 92%;
  border-left: 2px solid var(--accent-primary);
}

.vl-sheet.contained.place-bottom {
  padding-bottom: 0;
}

.vl-sheet-head {
  flex-shrink: 0;
  background-color: var(--bg-surface);
  border-bottom: 1px solid var(--divider-hairline);
  padding: 8px 14px 10px 14px;
  user-select: none;
  touch-action: none;
  cursor: grab;
}

.vl-sheet.dragging .vl-sheet-head {
  cursor: grabbing;
}

.vl-sheet-handle-row {
  display: flex;
  justify-content: center;
  margin-bottom: 8px;
}

.vl-sheet-handle {
  width: 44px;
  height: 4px;
  background-color: var(--sash-handle);
  transition:
    width 0.2s var(--ease-decel),
    background-color 0.16s var(--ease-decel);
}

.vl-sheet-handle.active {
  width: 72px;
  background-color: var(--accent-primary);
}

.vl-sheet-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.vl-sheet-title-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.vl-sheet-title-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.vl-sheet-accent {
  width: 5px;
  height: 16px;
  background-color: var(--accent-primary);
  flex-shrink: 0;
}

.vl-sheet.t-secondary .vl-sheet-accent {
  background-color: var(--accent-secondary);
}

.vl-sheet-title {
  margin: 0;
  font-size: var(--ui-font-lg);
  font-weight: 800;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vl-sheet-detent-btn {
  height: 26px;
  padding: 0 11px;
  font-size: var(--ui-font-xs);
  font-weight: 800;
  background-color: var(--bg-chip);
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition:
    background-color 0.16s var(--ease-decel),
    color 0.16s var(--ease-decel);
}

.vl-sheet-detent-btn.active {
  background-color: var(--accent-primary);
  color: var(--accent-primary-ink);
}

.vl-sheet-close-btn {
  flex-shrink: 0;
}

.vl-sheet-scroll-wrap {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  contain: layout style;
}

.vl-sheet-scroll {
  flex: 1;
  min-height: 0;
}

.vl-sheet-scroll :deep(.csa-viewport) {
  overscroll-behavior-y: none;
}

.vl-sheet-body {
  padding: 14px 14px 24px 14px;
}

.vl-sheet-footer {
  flex-shrink: 0;
  padding: 10px 14px;
  border-top: 1px solid var(--divider-hairline);
  background-color: var(--bg-surface);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  will-change: transform;
  transition: transform 0.36s cubic-bezier(0.26, 0.68, 0.28, 1);
}
</style>
