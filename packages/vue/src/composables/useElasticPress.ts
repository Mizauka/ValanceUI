import { computed, onBeforeUnmount, ref, toValue, type CSSProperties, type MaybeRefOrGetter, type Ref } from 'vue'
import { prefersReducedMotion } from '../styles/motion'
import {
  VlSpring,
  cancelSpringBatch,
  scheduleSpringBatch,
  vlRubberBand,
  type VlSpringSpec,
} from '../styles/vlSpring'

export interface VlElasticMotion {
  offsetX: number
  offsetY: number
  scale: number
  pressed: boolean
}

export interface UseElasticPressOptions {
  enabled?: MaybeRefOrGetter<boolean>
  maxSwell?: MaybeRefOrGetter<number | undefined>
  maxPull?: MaybeRefOrGetter<number>
  applyTransform?: MaybeRefOrGetter<boolean>
  transformAlignment?: MaybeRefOrGetter<string>
  elevateWhileActive?: MaybeRefOrGetter<boolean>
  captureDrag?: MaybeRefOrGetter<boolean>
  onPressedChanged?: (pressed: boolean) => void
  onMotionChanged?: (motion: VlElasticMotion) => void
  promoteZ?: () => number
}

const PRESS_SPRING: VlSpringSpec = { duration: 280, bounce: 0.22 }
const TRACK_SPRING: VlSpringSpec = { duration: 90, bounce: 0.0 }
const RELEASE_SPRING: VlSpringSpec = { duration: 380, bounce: 0.28 }

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

/**
 * Tactile 2D elastic press & out-of-bounds magnetic drag engine mirroring
 * Flutter's `VlElasticPress` (press 280ms/0.22, track 90ms/0, release 380ms/0.28,
 * axis-aligned 2D rubber-band resistance with zero tilt/shear, scroll isolation,
 * Reduced Motion fallback, and scoped z-index promotion).
 *
 * Drives `el.style.transform` directly inside the shared VSync batch flush so
 * 60/120/240Hz dragging produces ZERO Vue VDOM re-renders per frame.
 */
export function useElasticPress(
  elRef: Ref<HTMLElement | null>,
  options: UseElasticPressOptions = {},
) {
  const pressed = ref(false)
  const scale = ref(1)
  const offsetX = ref(0)
  const offsetY = ref(0)
  const hasActiveMotion = ref(false)

  let activePointerId: number | null = null
  let pointerType = 'mouse'
  let pressDownX = 0
  let pressDownY = 0
  let measuredW = 40
  let measuredH = 40
  let dragAccepted = false
  let holdReady = false
  let holdTimer: ReturnType<typeof setTimeout> | null = null
  let currentZ: number | null = null
  let domApplied = false

  const getEnabled = () => toValue(options.enabled) ?? true
  const getMaxPull = () => toValue(options.maxPull) ?? 12
  const getApplyTransform = () => toValue(options.applyTransform) ?? true
  const getTransformAlignment = () => toValue(options.transformAlignment) ?? 'center center'
  const getElevateWhileActive = () => toValue(options.elevateWhileActive) ?? true
  const getCaptureDrag = () => toValue(options.captureDrag) ?? true

  function resolvedMaxSwell(): number {
    const explicit = toValue(options.maxSwell)
    if (explicit !== undefined) return explicit
    return clamp(7.5 / Math.max(38, measuredW), 0.03, 0.18)
  }

  function resolvedMaxPull(): number {
    const shortest = Math.min(measuredW, measuredH)
    return clamp(getMaxPull(), 4, Math.max(8, shortest * 0.42))
  }

  function clearDomTransform(): void {
    const el = elRef.value
    if (!el || !domApplied) return
    el.style.transform = ''
    el.style.willChange = ''
    if (getElevateWhileActive()) {
      el.style.zIndex = ''
      el.style.position = ''
    }
    domApplied = false
  }

  function flushMotionFrame(): void {
    const s = swellSpring.value
    const tx = followXSpring.value
    const ty = followYSpring.value
    const nextScale = clamp(1 + resolvedMaxSwell() * s, 0.92, 1.32)
    const active =
      activePointerId !== null ||
      Math.abs(s) >= 1e-4 ||
      Math.abs(tx) >= 0.05 ||
      Math.abs(ty) >= 0.05

    const el = elRef.value
    if (el && getEnabled() && getApplyTransform() && !prefersReducedMotion()) {
      if (active) {
        el.style.transformOrigin = getTransformAlignment()
        el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${nextScale.toFixed(4)})`
        if (!domApplied) {
          el.style.willChange = 'transform'
          if (getElevateWhileActive() && currentZ !== null) {
            el.style.position = 'relative'
            el.style.zIndex = String(currentZ)
          }
          domApplied = true
        } else if (getElevateWhileActive() && currentZ !== null) {
          el.style.zIndex = String(currentZ)
        }
      } else {
        currentZ = null
        clearDomTransform()
      }
    } else if (!active) {
      currentZ = null
      clearDomTransform()
    }

    if (hasActiveMotion.value !== active) {
      hasActiveMotion.value = active
    }

    if (options.onMotionChanged) {
      scale.value = nextScale
      offsetX.value = tx
      offsetY.value = ty
      options.onMotionChanged({
        offsetX: tx,
        offsetY: ty,
        scale: nextScale,
        pressed: activePointerId !== null,
      })
    } else if (!active) {
      scale.value = 1
      offsetX.value = 0
      offsetY.value = 0
    }
  }

  function requestFrameFlush(): void {
    scheduleSpringBatch(flushMotionFrame)
  }

  const swellSpring = new VlSpring(0, { rest: 1e-3 })
  const followXSpring = new VlSpring(0, { rest: 0.12 })
  const followYSpring = new VlSpring(0, { rest: 0.12 })
  swellSpring.subscribe(requestFrameFlush)
  followXSpring.subscribe(requestFrameFlush)
  followYSpring.subscribe(requestFrameFlush)

  function clearHoldTimer(): void {
    if (holdTimer !== null) {
      clearTimeout(holdTimer)
      holdTimer = null
    }
  }

  function detachWindowListeners(): void {
    if (typeof window === 'undefined') return
    window.removeEventListener('pointermove', onWindowPointerMove)
    window.removeEventListener('pointerup', onWindowPointerUp)
    window.removeEventListener('pointercancel', onWindowPointerCancel)
    window.removeEventListener('scroll', onWindowScroll, true)
  }

  function releasePointer(animate: boolean): void {
    if (activePointerId === null) return
    activePointerId = null
    dragAccepted = false
    holdReady = false
    clearHoldTimer()
    detachWindowListeners()
    pressed.value = false
    options.onPressedChanged?.(false)

    if (!animate || prefersReducedMotion()) {
      swellSpring.jumpTo(0)
      followXSpring.jumpTo(0)
      followYSpring.jumpTo(0)
      flushMotionFrame()
      return
    }
    swellSpring.springTo(0, RELEASE_SPRING)
    followXSpring.springTo(0, RELEASE_SPRING)
    followYSpring.springTo(0, RELEASE_SPRING)
    requestFrameFlush()
  }

  function onWindowScroll(): void {
    if (!dragAccepted && activePointerId !== null && pointerType !== 'mouse') {
      releasePointer(true)
    }
  }

  function onWindowPointerMove(e: PointerEvent): void {
    if (e.pointerId !== activePointerId) return
    if (!getEnabled() || prefersReducedMotion()) return
    const dx = e.clientX - pressDownX
    const dy = e.clientY - pressDownY
    const dist = Math.hypot(dx, dy)

    if (getCaptureDrag() && !dragAccepted) {
      if (pointerType === 'mouse' || pointerType === 'pen') {
        if (dist >= 2) {
          dragAccepted = true
          window.getSelection?.()?.removeAllRanges()
        }
      } else if (holdReady && dist >= 4) {
        dragAccepted = true
      }
    }

    const limit = resolvedMaxPull()
    const targetX = vlRubberBand(dx * 0.36, limit, 0.55)
    const targetY = vlRubberBand(dy * 0.36, limit, 0.55)
    followXSpring.springTo(targetX, TRACK_SPRING)
    followYSpring.springTo(targetY, TRACK_SPRING)
  }

  function onWindowPointerUp(e: PointerEvent): void {
    if (e.pointerId !== activePointerId) return
    releasePointer(true)
  }

  function onWindowPointerCancel(e: PointerEvent): void {
    if (e.pointerId !== activePointerId) return
    releasePointer(true)
  }

  function onPointerDown(e: PointerEvent): void {
    if (!getEnabled() || activePointerId !== null) return
    if (e.pointerType === 'mouse' && e.button !== 0) return

    const el = elRef.value
    if (el) {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        measuredW = rect.width
        measuredH = rect.height
      }
    }

    activePointerId = e.pointerId
    pointerType = e.pointerType || 'mouse'
    pressDownX = e.clientX
    pressDownY = e.clientY
    dragAccepted = false
    holdReady = false
    pressed.value = true
    options.onPressedChanged?.(true)

    if (typeof window !== 'undefined') {
      window.addEventListener('pointermove', onWindowPointerMove, { passive: true })
      window.addEventListener('pointerup', onWindowPointerUp, { passive: true })
      window.addEventListener('pointercancel', onWindowPointerCancel, { passive: true })
      window.addEventListener('scroll', onWindowScroll, true)
    }

    if (prefersReducedMotion()) {
      flushMotionFrame()
      return
    }

    if (getCaptureDrag() && pointerType !== 'mouse' && pointerType !== 'pen') {
      holdTimer = setTimeout(() => {
        holdTimer = null
        if (activePointerId !== null) holdReady = true
      }, 120)
    }

    if (getElevateWhileActive() && options.promoteZ) {
      currentZ = options.promoteZ()
    }

    swellSpring.springTo(1, PRESS_SPRING)
    flushMotionFrame()
  }

  // Only bind static transformOrigin via Vue `:style` so imperative GPU
  // `el.style.transform` writes are NEVER clobbered or VDOM-diffed at 120fps.
  const elasticStyle = computed<CSSProperties>(() => {
    if (!getEnabled() || !getApplyTransform() || prefersReducedMotion()) {
      return {}
    }
    return {
      transformOrigin: getTransformAlignment(),
    }
  })

  onBeforeUnmount(() => {
    clearHoldTimer()
    detachWindowListeners()
    cancelSpringBatch(flushMotionFrame)
    clearDomTransform()
    swellSpring.dispose()
    followXSpring.dispose()
    followYSpring.dispose()
  })

  return {
    pressed,
    scale,
    offsetX,
    offsetY,
    hasActiveMotion,
    elasticStyle,
    onPointerDown,
    release: () => releasePointer(true),
  }
}
