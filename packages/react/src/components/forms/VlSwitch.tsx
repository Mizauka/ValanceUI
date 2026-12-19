import {
  forwardRef,
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { VL_SPRINGS, VlSpring } from '../../styles/vlSpring'

export interface VlSwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  checked: boolean
  onChange?: (checked: boolean) => void
  label?: string
  disabled?: boolean
}

const TRACK_W = 46
const TRACK_H = 26
const OFF_CX = 13
const ON_CX = 33
const CY = 13

export const VlSwitch = forwardRef<HTMLButtonElement, VlSwitchProps>(function VlSwitch(
  { checked, onChange, label, disabled = false, className = '', onClick, ...rest },
  ref,
) {
  const thumbRef = useRef<SVGCircleElement | null>(null)
  const trackRef = useRef<SVGRectElement | null>(null)
  const posSpringRef = useRef<VlSpring | null>(null)
  const radiusSpringRef = useRef<VlSpring | null>(null)
  const dragRef = useRef<{ startX: number; moved: boolean } | null>(null)

  const paintThumb = (pos: number, radius: number) => {
    const cx = OFF_CX + (ON_CX - OFF_CX) * Math.max(-0.1, Math.min(1.1, pos))
    if (thumbRef.current) {
      thumbRef.current.setAttribute('cx', cx.toFixed(2))
      thumbRef.current.setAttribute('r', Math.max(6, radius).toFixed(2))
    }
    if (trackRef.current) {
      trackRef.current.setAttribute(
        'fill',
        pos >= 0.5 ? 'var(--accent-primary)' : 'var(--divider-strong)',
      )
    }
  }

  useEffect(() => {
    const posSpring = new VlSpring(checked ? 1 : 0)
    const radiusSpring = new VlSpring(checked ? 10 : 8.5)
    posSpringRef.current = posSpring
    radiusSpringRef.current = radiusSpring
    paintThumb(posSpring.value, radiusSpring.value)

    const sync = () => paintThumb(posSpring.value, radiusSpring.value)
    const u1 = posSpring.subscribe(sync)
    const u2 = radiusSpring.subscribe(sync)
    return () => {
      u1()
      u2()
      posSpring.stop()
      radiusSpring.stop()
    }
  }, [])

  useEffect(() => {
    posSpringRef.current?.springTo(checked ? 1 : 0, VL_SPRINGS.travel)
    radiusSpringRef.current?.springTo(checked ? 10 : 8.5, VL_SPRINGS.press)
  }, [checked])

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (disabled) return
    dragRef.current = { startX: e.clientX, moved: false }
    radiusSpringRef.current?.springTo(10.8, VL_SPRINGS.press)
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current
    if (!d || disabled) return
    const dx = e.clientX - d.startX
    if (Math.abs(dx) > 4) d.moved = true
    if (d.moved && posSpringRef.current) {
      const base = checked ? 1 : 0
      const next = Math.max(0, Math.min(1, base + dx / (ON_CX - OFF_CX)))
      posSpringRef.current.jumpTo(next)
      paintThumb(next, radiusSpringRef.current?.value ?? 10.8)
    }
  }

  const handlePointerUp = () => {
    const d = dragRef.current
    dragRef.current = null
    if (!d || disabled) return
    const current = posSpringRef.current?.value ?? (checked ? 1 : 0)
    const next = d.moved ? current >= 0.5 : !checked
    radiusSpringRef.current?.springTo(next ? 10 : 8.5, VL_SPRINGS.press)
    posSpringRef.current?.springTo(next ? 1 : 0, VL_SPRINGS.travel)
    if (next !== checked) {
      onChange?.(next)
    }
  }

  return (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      className={`vl-switch ${className}`.trim()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragRef.current = null
        posSpringRef.current?.springTo(checked ? 1 : 0, VL_SPRINGS.travel)
        radiusSpringRef.current?.springTo(checked ? 10 : 8.5, VL_SPRINGS.press)
      }}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault()
          if (!disabled) onChange?.(!checked)
        }
      }}
      onClick={(e) => {
        onClick?.(e)
      }}
      {...rest}
    >
      <svg width={TRACK_W} height={TRACK_H} viewBox={`0 0 ${TRACK_W} ${TRACK_H}`} aria-hidden="true">
        <rect
          ref={trackRef}
          x={0}
          y={0}
          width={TRACK_W}
          height={TRACK_H}
          rx={TRACK_H / 2}
          fill={checked ? 'var(--accent-primary)' : 'var(--divider-strong)'}
        />
        <circle
          ref={thumbRef}
          cx={checked ? ON_CX : OFF_CX}
          cy={CY}
          r={checked ? 10 : 8.5}
          fill="var(--bg-elevated)"
        />
      </svg>
      {label && <span>{label}</span>}
    </button>
  )
})
