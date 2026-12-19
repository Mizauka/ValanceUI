import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { VL_SPRINGS, VlSpring, vlSaturate, type VlSpringSpec } from '../styles/vlSpring'

export interface VlElasticMotion {
  scale: number
  tx: number
  ty: number
  pressed: boolean
}

export interface UseElasticPressOptions {
  disabled?: boolean
  pressScale?: number
  maxOffset?: number
  spring?: VlSpringSpec
}

export function useElasticPress(options?: UseElasticPressOptions) {
  const disabled = options?.disabled ?? false
  const pressScale = options?.pressScale ?? 0.96
  const maxOffset = options?.maxOffset ?? 4
  const springSpec = options?.spring ?? VL_SPRINGS.press

  const [motion, setMotion] = useState<VlElasticMotion>({
    scale: 1,
    tx: 0,
    ty: 0,
    pressed: false,
  })

  const scaleSpringRef = useRef<VlSpring | null>(null)
  const txSpringRef = useRef<VlSpring | null>(null)
  const tySpringRef = useRef<VlSpring | null>(null)
  const originRef = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const s = new VlSpring(1)
    const x = new VlSpring(0)
    const y = new VlSpring(0)
    scaleSpringRef.current = s
    txSpringRef.current = x
    tySpringRef.current = y

    const sync = () => {
      setMotion((prev) => ({
        ...prev,
        scale: s.value,
        tx: x.value,
        ty: y.value,
      }))
    }
    const u1 = s.subscribe(sync)
    const u2 = x.subscribe(sync)
    const u3 = y.subscribe(sync)
    return () => {
      u1()
      u2()
      u3()
      s.stop()
      x.stop()
      y.stop()
    }
  }, [])

  const release = useCallback(() => {
    originRef.current = null
    setMotion((prev) => (prev.pressed ? { ...prev, pressed: false } : prev))
    scaleSpringRef.current?.springTo(1, springSpec)
    txSpringRef.current?.springTo(0, springSpec)
    tySpringRef.current?.springTo(0, springSpec)
  }, [springSpec])

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (disabled) return
      originRef.current = { x: e.clientX, y: e.clientY }
      setMotion((prev) => ({ ...prev, pressed: true }))
      scaleSpringRef.current?.springTo(pressScale, springSpec)
    },
    [disabled, pressScale, springSpec],
  )

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (disabled || !originRef.current) return
      const dx = maxOffset * vlSaturate((e.clientX - originRef.current.x) / 28)
      const dy = maxOffset * vlSaturate((e.clientY - originRef.current.y) / 28)
      txSpringRef.current?.springTo(dx, VL_SPRINGS.follow)
      tySpringRef.current?.springTo(dy, VL_SPRINGS.follow)
    },
    [disabled, maxOffset],
  )

  return {
    motion,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: release,
      onPointerCancel: release,
      onPointerLeave: release,
    },
    style: {
      transform: `translate3d(${motion.tx.toFixed(2)}px, ${motion.ty.toFixed(2)}px, 0) scale(${motion.scale.toFixed(4)})`,
    },
  }
}
