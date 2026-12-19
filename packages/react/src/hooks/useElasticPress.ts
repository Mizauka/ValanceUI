import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { prefersReducedMotion } from '../styles/motion'
import {
  VL_SPRINGS,
  VlSpring,
  cancelSpringBatch,
  scheduleSpringBatch,
  vlSaturate,
  type VlSpringSpec,
} from '../styles/vlSpring'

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
  promoteZ?: () => number
}

export function useElasticPress(options?: UseElasticPressOptions) {
  const disabled = options?.disabled ?? false
  const pressScale = options?.pressScale ?? 0.965
  const maxOffset = options?.maxOffset ?? 4.5
  const springSpec = options?.spring ?? VL_SPRINGS.press
  const promoteZ = options?.promoteZ

  const [pressed, setPressed] = useState(false)
  const [motion, setMotion] = useState<VlElasticMotion>({
    scale: 1,
    tx: 0,
    ty: 0,
    pressed: false,
  })
  const [activeZ, setActiveZ] = useState<number | undefined>(undefined)

  const scaleSpringRef = useRef<VlSpring | null>(null)
  const txSpringRef = useRef<VlSpring | null>(null)
  const tySpringRef = useRef<VlSpring | null>(null)
  const originRef = useRef<{ x: number; y: number } | null>(null)
  const pressedRef = useRef(false)

  useEffect(() => {
    const s = new VlSpring(1, { rest: 1e-3 })
    const x = new VlSpring(0, { rest: 0.05 })
    const y = new VlSpring(0, { rest: 0.05 })
    scaleSpringRef.current = s
    txSpringRef.current = x
    tySpringRef.current = y

    const flush = () => {
      const sv = s.value
      const xv = x.value
      const yv = y.value
      setMotion({
        scale: sv,
        tx: xv,
        ty: yv,
        pressed: pressedRef.current,
      })
      if (!pressedRef.current && Math.abs(sv - 1) < 0.002 && Math.abs(xv) < 0.08 && Math.abs(yv) < 0.08) {
        setActiveZ(undefined)
      }
    }

    const schedule = () => scheduleSpringBatch(flush)
    const u1 = s.subscribe(schedule)
    const u2 = x.subscribe(schedule)
    const u3 = y.subscribe(schedule)

    return () => {
      u1()
      u2()
      u3()
      cancelSpringBatch(flush)
      s.stop()
      x.stop()
      y.stop()
    }
  }, [])

  const release = useCallback(() => {
    if (!originRef.current && !pressedRef.current) return
    originRef.current = null
    pressedRef.current = false
    setPressed(false)
    if (prefersReducedMotion()) {
      scaleSpringRef.current?.jumpTo(1)
      txSpringRef.current?.jumpTo(0)
      tySpringRef.current?.jumpTo(0)
      setMotion({ scale: 1, tx: 0, ty: 0, pressed: false })
      setActiveZ(undefined)
      return
    }
    scaleSpringRef.current?.springTo(1, springSpec)
    txSpringRef.current?.springTo(0, VL_SPRINGS.edgeReturn)
    tySpringRef.current?.springTo(0, VL_SPRINGS.edgeReturn)
  }, [springSpec])

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (disabled) return
      if (e.pointerType === 'mouse' && e.button !== 0) return
      originRef.current = { x: e.clientX, y: e.clientY }
      pressedRef.current = true
      setPressed(true)
      if (promoteZ) setActiveZ(promoteZ())
      if (!prefersReducedMotion()) {
        scaleSpringRef.current?.springTo(pressScale, springSpec)
      }
    },
    [disabled, pressScale, promoteZ, springSpec],
  )

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (disabled || !originRef.current || prefersReducedMotion()) return
      const dx = maxOffset * vlSaturate((e.clientX - originRef.current.x) / 30)
      const dy = maxOffset * vlSaturate((e.clientY - originRef.current.y) / 30)
      txSpringRef.current?.springTo(dx, VL_SPRINGS.follow)
      tySpringRef.current?.springTo(dy, VL_SPRINGS.follow)
    },
    [disabled, maxOffset],
  )

  const hasTransform =
    Math.abs(motion.scale - 1) > 0.0005 || Math.abs(motion.tx) > 0.02 || Math.abs(motion.ty) > 0.02

  const style: CSSProperties = {
    ...(hasTransform
      ? {
          transform: `translate3d(${motion.tx.toFixed(2)}px, ${motion.ty.toFixed(2)}px, 0) scale(${motion.scale.toFixed(4)})`,
        }
      : undefined),
    ...(activeZ !== undefined ? { position: 'relative', zIndex: activeZ } : undefined),
  }

  return {
    pressed,
    motion,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: release,
      onPointerCancel: release,
      onPointerLeave: release,
    },
    style,
  }
}
