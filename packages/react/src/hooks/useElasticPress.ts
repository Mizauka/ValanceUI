import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react'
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
  tx: number
  ty: number
  pressed: boolean
}

export interface UseElasticPressOptions {
  enabled?: boolean
  disabled?: boolean
  maxSwell?: number
  maxPull?: number
  pressScale?: number
  maxOffset?: number
  spring?: VlSpringSpec
  applyTransform?: boolean
  transformAlignment?: string
  elevateWhileActive?: boolean
  captureDrag?: boolean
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
 * 1:1 React port of Valance's tactile 2D elastic press & out-of-bounds magnetic drag engine.
 * Drives `el.style.transform` imperatively inside the shared VSync batch flush so 120/240Hz
 * pointer motion triggers ZERO React re-renders per frame.
 */
export function useElasticPress<T extends HTMLElement = HTMLElement>(
  elRefOrOptions?: RefObject<T | null> | UseElasticPressOptions,
  maybeOptions?: UseElasticPressOptions,
) {
  const isRefArg =
    elRefOrOptions != null && typeof elRefOrOptions === 'object' && 'current' in elRefOrOptions
  const internalRef = useRef<T | null>(null)
  const elRef = (isRefArg ? elRefOrOptions : internalRef) as RefObject<T | null>
  const options: UseElasticPressOptions = (isRefArg ? maybeOptions : elRefOrOptions) ?? {}

  const [pressed, setPressed] = useState(false)
  const [hasActiveMotion, setHasActiveMotion] = useState(false)

  const optRef = useRef(options)
  optRef.current = options

  const activePointerIdRef = useRef<number | null>(null)
  const pointerTypeRef = useRef('mouse')
  const pressDownXRef = useRef(0)
  const pressDownYRef = useRef(0)
  const measuredWRef = useRef(40)
  const measuredHRef = useRef(40)
  const dragAcceptedRef = useRef(false)
  const holdReadyRef = useRef(false)
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const currentZRef = useRef<number | null>(null)
  const domAppliedRef = useRef(false)
  const hasActiveRef = useRef(false)

  const springsRef = useRef<{
    swell: VlSpring
    followX: VlSpring
    followY: VlSpring
  } | null>(null)

  const getEnabled = () => {
    const o = optRef.current
    if (o.disabled !== undefined) return !o.disabled
    return o.enabled ?? true
  }
  const getMaxPull = () => optRef.current.maxPull ?? optRef.current.maxOffset ?? 12
  const getApplyTransform = () => optRef.current.applyTransform ?? true
  const getTransformAlignment = () => optRef.current.transformAlignment ?? 'center center'
  const getElevateWhileActive = () => optRef.current.elevateWhileActive ?? true
  const getCaptureDrag = () => optRef.current.captureDrag ?? true

  const resolvedMaxSwell = () => {
    const o = optRef.current
    if (o.maxSwell !== undefined) return o.maxSwell
    if (o.pressScale !== undefined && o.pressScale !== 1) return o.pressScale - 1
    return clamp(7.5 / Math.max(38, measuredWRef.current), 0.03, 0.18)
  }

  const resolvedMaxPull = () => {
    const shortest = Math.min(measuredWRef.current, measuredHRef.current)
    return clamp(getMaxPull(), 4, Math.max(8, shortest * 0.42))
  }

  const clearDomTransform = useCallback(() => {
    const el = elRef.current
    if (!el || !domAppliedRef.current) return
    el.style.transform = ''
    el.style.willChange = ''
    if (getElevateWhileActive()) {
      el.style.zIndex = ''
      el.style.position = ''
    }
    domAppliedRef.current = false
  }, [elRef])

  const flushMotionFrame = useCallback(() => {
    const sp = springsRef.current
    if (!sp) return
    const s = sp.swell.value
    const tx = sp.followX.value
    const ty = sp.followY.value
    const nextScale = clamp(1 + resolvedMaxSwell() * s, 0.88, 1.32)
    const active =
      activePointerIdRef.current !== null ||
      Math.abs(s) >= 1e-4 ||
      Math.abs(tx) >= 0.05 ||
      Math.abs(ty) >= 0.05

    const el = elRef.current
    if (el && getEnabled() && getApplyTransform() && !prefersReducedMotion()) {
      if (active) {
        el.style.transformOrigin = getTransformAlignment()
        el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${nextScale.toFixed(4)})`
        if (!domAppliedRef.current) {
          el.style.willChange = 'transform'
          if (getElevateWhileActive() && currentZRef.current !== null) {
            el.style.position = 'relative'
            el.style.zIndex = String(currentZRef.current)
          }
          domAppliedRef.current = true
        } else if (getElevateWhileActive() && currentZRef.current !== null) {
          el.style.zIndex = String(currentZRef.current)
        }
      } else {
        currentZRef.current = null
        clearDomTransform()
      }
    } else if (!active) {
      currentZRef.current = null
      clearDomTransform()
    }

    if (hasActiveRef.current !== active) {
      hasActiveRef.current = active
      setHasActiveMotion(active)
    }

    if (optRef.current.onMotionChanged) {
      optRef.current.onMotionChanged({
        offsetX: tx,
        offsetY: ty,
        tx,
        ty,
        scale: nextScale,
        pressed: activePointerIdRef.current !== null,
      })
    }
  }, [clearDomTransform, elRef])

  const windowHandlersRef = useRef<{
    move: (e: PointerEvent) => void
    up: (e: PointerEvent) => void
    cancel: (e: PointerEvent) => void
    scroll: () => void
  } | null>(null)

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
  }

  const detachWindowListeners = useCallback(() => {
    if (typeof window === 'undefined' || !windowHandlersRef.current) return
    window.removeEventListener('pointermove', windowHandlersRef.current.move)
    window.removeEventListener('pointerup', windowHandlersRef.current.up)
    window.removeEventListener('pointercancel', windowHandlersRef.current.cancel)
    window.removeEventListener('scroll', windowHandlersRef.current.scroll, true)
  }, [])

  const releasePointer = useCallback(
    (animate: boolean) => {
      if (activePointerIdRef.current === null) return
      activePointerIdRef.current = null
      dragAcceptedRef.current = false
      holdReadyRef.current = false
      clearHoldTimer()
      detachWindowListeners()
      setPressed(false)
      optRef.current.onPressedChanged?.(false)

      const sp = springsRef.current
      if (!sp) return
      if (!animate || prefersReducedMotion()) {
        sp.swell.jumpTo(0)
        sp.followX.jumpTo(0)
        sp.followY.jumpTo(0)
        flushMotionFrame()
        return
      }
      const relSpec = optRef.current.spring ?? RELEASE_SPRING
      sp.swell.springTo(0, relSpec)
      sp.followX.springTo(0, RELEASE_SPRING)
      sp.followY.springTo(0, RELEASE_SPRING)
      scheduleSpringBatch(flushMotionFrame)
    },
    [detachWindowListeners, flushMotionFrame],
  )

  useEffect(() => {
    const swell = new VlSpring(0, { rest: 1e-3 })
    const followX = new VlSpring(0, { rest: 0.12 })
    const followY = new VlSpring(0, { rest: 0.12 })
    springsRef.current = { swell, followX, followY }

    const req = () => scheduleSpringBatch(flushMotionFrame)
    const u1 = swell.subscribe(req)
    const u2 = followX.subscribe(req)
    const u3 = followY.subscribe(req)

    const onWindowScroll = () => {
      if (!dragAcceptedRef.current && activePointerIdRef.current !== null && pointerTypeRef.current !== 'mouse') {
        releasePointer(true)
      }
    }

    const onWindowPointerMove = (e: PointerEvent) => {
      if (e.pointerId !== activePointerIdRef.current) return
      if (!getEnabled() || prefersReducedMotion()) return
      const dx = e.clientX - pressDownXRef.current
      const dy = e.clientY - pressDownYRef.current
      const dist = Math.hypot(dx, dy)

      if (getCaptureDrag() && !dragAcceptedRef.current) {
        if (pointerTypeRef.current === 'mouse' || pointerTypeRef.current === 'pen') {
          if (dist >= 2) {
            dragAcceptedRef.current = true
            window.getSelection?.()?.removeAllRanges()
          }
        } else if (holdReadyRef.current && dist >= 4) {
          dragAcceptedRef.current = true
        }
      }

      const limit = resolvedMaxPull()
      const targetX = vlRubberBand(dx * 0.36, limit, 0.55)
      const targetY = vlRubberBand(dy * 0.36, limit, 0.55)
      followX.springTo(targetX, TRACK_SPRING)
      followY.springTo(targetY, TRACK_SPRING)
    }

    const onWindowPointerUp = (e: PointerEvent) => {
      if (e.pointerId !== activePointerIdRef.current) return
      releasePointer(true)
    }

    const onWindowPointerCancel = (e: PointerEvent) => {
      if (e.pointerId !== activePointerIdRef.current) return
      releasePointer(true)
    }

    windowHandlersRef.current = {
      move: onWindowPointerMove,
      up: onWindowPointerUp,
      cancel: onWindowPointerCancel,
      scroll: onWindowScroll,
    }

    return () => {
      clearHoldTimer()
      detachWindowListeners()
      cancelSpringBatch(flushMotionFrame)
      clearDomTransform()
      u1()
      u2()
      u3()
      swell.dispose()
      followX.dispose()
      followY.dispose()
      springsRef.current = null
    }
  }, [clearDomTransform, detachWindowListeners, flushMotionFrame, releasePointer])

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (!getEnabled() || activePointerIdRef.current !== null) return
      if (e.pointerType === 'mouse' && e.button !== 0) return

      const el = elRef.current ?? (e.currentTarget as T)
      if (!isRefArg && el) {
        ;(internalRef as { current: T | null }).current = el
      }
      if (el) {
        const rect = el.getBoundingClientRect()
        if (rect.width > 0 && rect.height > 0) {
          measuredWRef.current = rect.width
          measuredHRef.current = rect.height
        }
      }

      activePointerIdRef.current = e.pointerId
      pointerTypeRef.current = e.pointerType || 'mouse'
      pressDownXRef.current = e.clientX
      pressDownYRef.current = e.clientY
      dragAcceptedRef.current = false
      holdReadyRef.current = false
      setPressed(true)
      optRef.current.onPressedChanged?.(true)

      if (typeof window !== 'undefined' && windowHandlersRef.current) {
        window.addEventListener('pointermove', windowHandlersRef.current.move, { passive: true })
        window.addEventListener('pointerup', windowHandlersRef.current.up, { passive: true })
        window.addEventListener('pointercancel', windowHandlersRef.current.cancel, { passive: true })
        window.addEventListener('scroll', windowHandlersRef.current.scroll, true)
      }

      if (prefersReducedMotion()) {
        flushMotionFrame()
        return
      }

      if (getCaptureDrag() && pointerTypeRef.current !== 'mouse' && pointerTypeRef.current !== 'pen') {
        holdTimerRef.current = setTimeout(() => {
          holdTimerRef.current = null
          if (activePointerIdRef.current !== null) holdReadyRef.current = true
        }, 120)
      }

      if (getElevateWhileActive() && optRef.current.promoteZ) {
        currentZRef.current = optRef.current.promoteZ()
      }

      springsRef.current?.swell.springTo(1, optRef.current.spring ?? PRESS_SPRING)
      flushMotionFrame()
    },
    [elRef, flushMotionFrame, isRefArg],
  )

  const elasticStyle: CSSProperties =
    getEnabled() && getApplyTransform() && !prefersReducedMotion()
      ? { transformOrigin: getTransformAlignment() }
      : {}

  return {
    pressed,
    hasActiveMotion,
    elasticStyle,
    style: elasticStyle,
    onPointerDown,
    release: () => releasePointer(true),
    handlers: {
      onPointerDown,
    },
    motion: {
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      tx: 0,
      ty: 0,
      pressed,
    } as VlElasticMotion,
  }
}
