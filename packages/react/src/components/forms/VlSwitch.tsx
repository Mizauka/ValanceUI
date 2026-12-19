import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { useMotionOverlay } from '../../hooks/useMotionOverlay'
import { useThemeMode } from '../../hooks/useThemeMode'
import { useViewportTier } from '../../hooks/useViewportTier'
import { hexToRgb, rgbToHex, vlPressBrighten } from '../../styles/colorEngine'
import { prefersReducedMotion } from '../../styles/motion'
import {
  VL_SPRINGS,
  VlSpring,
  cancelSpringBatch,
  scheduleSpringBatch,
  vlRubberBand,
  type VlSpringSpec,
} from '../../styles/vlSpring'

export interface VlSwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  checked: boolean
  onChange?: (checked: boolean) => void
  label?: string
  description?: string
  tone?: 'primary' | 'secondary'
  size?: 'sm' | 'md'
  disabled?: boolean
}

// Exact Flutter 1:1 spring specs from `lib/src/forms/vl_switch.dart`
const LIFT_PRESS_SPRING: VlSpringSpec = { duration: 250, bounce: 0.16 }
const THUMB_SETTLE_SPRING: VlSpringSpec = { duration: 300, bounce: 0.18 }
const SVG_OVERFLOW_PAD = 36

interface ResolvedSwitchColors {
  isDark: boolean
  bgChip: string
  bgHover: string
  dividerStrong: string
  textMuted: string
  accentBase: string
  accentInk: string
}

function cssColorToHex(raw: string, fallback: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return fallback
  if (trimmed.startsWith('#')) return trimmed
  const m = trimmed.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i)
  if (!m) return fallback
  return rgbToHex({ r: Number(m[1]), g: Number(m[2]), b: Number(m[3]) })
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const c = Math.max(0, Math.min(1, t))
  const a = hexToRgb(hexA)
  const b = hexToRgb(hexB)
  return rgbToHex({
    r: Math.round(a.r + (b.r - a.r) * c),
    g: Math.round(a.g + (b.g - a.g) * c),
    b: Math.round(a.b + (b.b - a.b) * c),
  })
}

function hexWithAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`
}

export const VlSwitch = forwardRef<HTMLButtonElement, VlSwitchProps>(function VlSwitch(
  {
    checked,
    onChange,
    label,
    description,
    tone = 'primary',
    size,
    disabled = false,
    className = '',
    onClick,
    onKeyDown,
    ...rest
  },
  ref,
) {
  const { isPhone } = useViewportTier({ phoneMaxWidth: 768 })
  const { resolvedTheme, accentScheme, paletteId, surfaceMode, effectiveMonetSeed, monetHarmony } =
    useThemeMode()
  const overlay = useMotionOverlay()

  const effectiveSize: 'sm' | 'md' = size ?? (isPhone ? 'md' : 'sm')

  // Exact Flutter metrics:
  // sm: w=40, h=24, thumb=16 (rest 12..16, pressed 29.28), maxTravel=15, maxOverX=10, maxOverY=7
  // md: w=56, h=32, thumb=24 (rest 20..24, pressed 39.04), maxTravel=23, maxOverX=14, maxOverY=10
  const metrics = useMemo(
    () =>
      effectiveSize === 'sm'
        ? { w: 40, h: 24, thumb: 16, maxTravel: 15, maxOverX: 10, maxOverY: 7 }
        : { w: 56, h: 32, thumb: 24, maxTravel: 23, maxOverX: 14, maxOverY: 10 },
    [effectiveSize],
  )

  const svgViewBox = `${-SVG_OVERFLOW_PAD} ${-SVG_OVERFLOW_PAD} ${metrics.w + SVG_OVERFLOW_PAD * 2} ${metrics.h + SVG_OVERFLOW_PAD * 2}`

  const trackRef = useRef<HTMLSpanElement | null>(null)
  const trackBgRef = useRef<HTMLSpanElement | null>(null)
  const thumbCircleRef = useRef<SVGCircleElement | null>(null)

  const [dragging, setDragging] = useState(false)
  const [pressed, setPressed] = useState(false)
  const [displayChecked, setDisplayChecked] = useState(checked)

  // Mutable gesture/theme refs so rAF painting never triggers extra React renders
  const checkedRef = useRef(checked)
  checkedRef.current = checked
  const disabledRef = useRef(disabled)
  disabledRef.current = disabled
  const toneRef = useRef(tone)
  toneRef.current = tone
  const metricsRef = useRef(metrics)
  metricsRef.current = metrics
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const resolvedThemeRef = useRef(resolvedTheme)
  resolvedThemeRef.current = resolvedTheme

  const hoveringRef = useRef(false)
  const activePointerIdRef = useRef<number | null>(null)
  const pressDownXRef = useRef(0)
  const pressDownYRef = useRef(0)
  const dragStartPosRef = useRef(0)
  const isDragActiveRef = useRef(false)
  const activeZRef = useRef<number | null>(null)
  const suppressNextClickRef = useRef(false)
  const suppressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const velocitySamplesRef = useRef<Array<{ t: number; x: number }>>([])
  const displayCheckedRef = useRef(checked)

  const colorsRef = useRef<ResolvedSwitchColors>({
    isDark: false,
    bgChip: '#E5E1D8',
    bgHover: '#DCD7CC',
    dividerStrong: '#C5BFA8',
    textMuted: '#78716C',
    accentBase: '#F9841A',
    accentInk: '#FFFFFF',
  })

  const springsRef = useRef<{
    pos: VlSpring
    lift: VlSpring
    followY: VlSpring
    hover: VlSpring
  } | null>(null)

  const readThemeColors = useCallback(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return
    const el = trackRef.current ?? document.documentElement
    const cs = window.getComputedStyle(el)
    const isSecondary = toneRef.current === 'secondary'
    const isDark =
      resolvedThemeRef.current === 'dark' || document.documentElement.dataset.theme === 'dark'
    colorsRef.current = {
      isDark,
      bgChip: cssColorToHex(cs.getPropertyValue('--bg-chip'), isDark ? '#2B2B2E' : '#E5E1D8'),
      bgHover: cssColorToHex(cs.getPropertyValue('--bg-hover'), isDark ? '#38383C' : '#DCD7CC'),
      dividerStrong: cssColorToHex(
        cs.getPropertyValue('--divider-strong'),
        isDark ? '#4B4B50' : '#C5BFA8',
      ),
      textMuted: cssColorToHex(cs.getPropertyValue('--text-muted'), isDark ? '#9A9893' : '#78716C'),
      accentBase: cssColorToHex(
        cs.getPropertyValue(isSecondary ? '--accent-secondary' : '--accent-primary'),
        '#F9841A',
      ),
      accentInk: cssColorToHex(
        cs.getPropertyValue(isSecondary ? '--accent-secondary-ink' : '--accent-primary-ink'),
        '#FFFFFF',
      ),
    }
  }, [])

  const paintDomFrame = useCallback(() => {
    const sp = springsRef.current
    if (!sp) return
    const m = metricsRef.current
    const reduced = prefersReducedMotion()
    const rawVal = sp.pos.value
    const clampedVal = Math.max(0, Math.min(1, rawVal))
    const lift = reduced ? 0 : Math.max(0, Math.min(1.2, sp.lift.value))
    const lift01 = Math.max(0, Math.min(1, lift))
    const dy = reduced ? 0 : sp.followY.value

    const nextChecked = clampedVal >= 0.5
    if (displayCheckedRef.current !== nextChecked) {
      displayCheckedRef.current = nextChecked
      setDisplayChecked(nextChecked)
    }

    const hasMotion =
      activePointerIdRef.current !== null ||
      lift > 0.002 ||
      Math.abs(dy) > 0.05 ||
      rawVal < -0.005 ||
      rawVal > 1.005

    const trackEl = trackRef.current
    if (trackEl) {
      if (hasMotion && activeZRef.current !== null) {
        trackEl.style.zIndex = String(activeZRef.current)
      } else if (!hasMotion && activeZRef.current !== null) {
        activeZRef.current = null
        trackEl.style.zIndex = ''
      }
    }

    const c = colorsRef.current
    const trackBgEl = trackBgRef.current
    if (trackBgEl) {
      const baseFill = lerpHex(c.bgChip, c.accentBase, clampedVal)
      const fill =
        lift01 > 0.01
          ? vlPressBrighten(baseFill, { isDark: c.isDark, bgHover: c.bgHover, amount: lift01 * 0.65 })
          : baseFill
      const baseBorder = lerpHex(c.dividerStrong, c.accentBase, clampedVal)
      const borderColor =
        lift01 > 0.01
          ? vlPressBrighten(baseBorder, {
              isDark: c.isDark,
              bgHover: c.bgHover,
              amount: lift01 * 0.65,
            })
          : baseBorder
      trackBgEl.style.backgroundColor = fill
      trackBgEl.style.borderColor = borderColor
      trackBgEl.style.borderWidth = `${(1 + 2 * clampedVal).toFixed(2)}px`
    }

    const circle = thumbCircleRef.current
    if (circle) {
      const travelSpan = m.w - 9 - m.thumb
      const draggedDiameter = m.h * 1.22

      const restSize = m.thumb - 4 + 4 * clampedVal
      const hoverT = reduced || disabledRef.current ? 0 : Math.max(0, Math.min(1, sp.hover.value))
      const hoverSize = restSize * (1 + 0.08 * hoverT * Math.max(0, 1 - lift01))
      const targetDiameter = hoverSize + (draggedDiameter - hoverSize) * lift

      const restLeft = 5 + rawVal * travelSpan
      const centerX = restLeft + restSize / 2
      const centerY = m.h / 2 + dy

      const baseThumbColor = lerpHex(c.textMuted, c.accentInk, clampedVal)
      const offPressColor = vlPressBrighten(c.textMuted, { isDark: c.isDark, bgHover: c.bgHover })
      const thumbColor =
        lift01 * (1 - clampedVal) > 0.005
          ? lerpHex(baseThumbColor, offPressColor, lift01 * (1 - clampedVal))
          : baseThumbColor

      const thumbRimAlpha = Math.max(0, Math.min(1, lift01 * clampedVal))
      const radius = targetDiameter / 2

      circle.setAttribute('cx', centerX.toFixed(2))
      circle.setAttribute('cy', centerY.toFixed(2))
      circle.style.fill = thumbColor
      if (thumbRimAlpha > 0.02) {
        const rimColor = vlPressBrighten(c.accentBase, {
          isDark: c.isDark,
          bgHover: c.bgHover,
          amount: lift01 * 0.65,
        })
        const strokeW = 1.5
        circle.setAttribute('r', Math.max(1, radius - strokeW / 2).toFixed(2))
        circle.style.stroke = hexWithAlpha(rimColor, thumbRimAlpha)
        circle.style.strokeWidth = `${strokeW}px`
      } else {
        circle.setAttribute('r', radius.toFixed(2))
        circle.style.stroke = 'none'
        circle.style.strokeWidth = '0px'
      }
    }
  }, [])

  const recordVelocitySample = (clientX: number) => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const samples = velocitySamplesRef.current
    samples.push({ t: now, x: clientX })
    const cutoff = now - 100
    while (samples.length > 2 && samples[0]!.t < cutoff) {
      samples.shift()
    }
  }

  const computeVelocityPxPerSec = () => {
    const samples = velocitySamplesRef.current
    if (samples.length < 2) return 0
    const first = samples[0]!
    const last = samples[samples.length - 1]!
    const dtSec = (last.t - first.t) / 1000
    if (dtSec < 0.004) return 0
    return (last.x - first.x) / dtSec
  }

  const armSuppressClick = () => {
    suppressNextClickRef.current = true
    if (suppressTimerRef.current !== null) clearTimeout(suppressTimerRef.current)
    suppressTimerRef.current = setTimeout(() => {
      suppressNextClickRef.current = false
      suppressTimerRef.current = null
    }, 250)
  }

  const windowHandlersRef = useRef<{
    move: (e: PointerEvent) => void
    up: (e: PointerEvent) => void
    cancel: (e: PointerEvent) => void
  } | null>(null)

  const detachWindowListeners = useCallback(() => {
    if (typeof window === 'undefined' || !windowHandlersRef.current) return
    window.removeEventListener('pointermove', windowHandlersRef.current.move)
    window.removeEventListener('pointerup', windowHandlersRef.current.up)
    window.removeEventListener('pointercancel', windowHandlersRef.current.cancel)
  }, [])

  const finishPointer = useCallback(
    (e: PointerEvent | null, cancelled: boolean) => {
      if (activePointerIdRef.current === null) return
      if (e && e.pointerId !== activePointerIdRef.current) return

      const sp = springsRef.current
      const wasDragging = isDragActiveRef.current
      const vx = computeVelocityPxPerSec()
      activePointerIdRef.current = null
      isDragActiveRef.current = false
      velocitySamplesRef.current = []
      detachWindowListeners()
      setPressed(false)
      setDragging(false)

      if (!sp) return

      if (cancelled) {
        const target = checkedRef.current ? 1 : 0
        if (prefersReducedMotion()) {
          sp.pos.jumpTo(target)
          sp.followY.jumpTo(0)
          sp.lift.jumpTo(0)
        } else {
          sp.pos.springTo(target, VL_SPRINGS.edgeReturn)
          sp.followY.springTo(0, VL_SPRINGS.edgeReturn)
          sp.lift.springTo(0, VL_SPRINGS.lift, { endsOnArrival: true })
        }
        paintDomFrame()
        return
      }

      let shouldCommit = true
      let nextValue: boolean
      const m = metricsRef.current
      if (wasDragging && e) {
        const rawPos = dragStartPosRef.current + (e.clientX - pressDownXRef.current) / m.maxTravel
        if (Math.abs(vx) > 140) {
          nextValue = vx > 0
        } else {
          nextValue = rawPos >= 0.5
        }
      } else {
        if (e && trackRef.current && typeof trackRef.current.getBoundingClientRect === 'function') {
          const rect = trackRef.current.getBoundingClientRect()
          if (rect.width > 0 && rect.height > 0) {
            shouldCommit =
              e.clientX >= rect.left - 20 &&
              e.clientX <= rect.right + 20 &&
              e.clientY >= rect.top - 20 &&
              e.clientY <= rect.bottom + 20
          }
        }
        nextValue = !checkedRef.current
      }

      armSuppressClick()
      const finalBool = shouldCommit ? nextValue : checkedRef.current
      const target = finalBool ? 1 : 0

      if (prefersReducedMotion()) {
        sp.pos.jumpTo(target)
        sp.followY.jumpTo(0)
        sp.lift.jumpTo(0)
      } else {
        const wasOvershot = sp.pos.value < -0.01 || sp.pos.value > 1.01
        sp.pos.springTo(target, wasOvershot ? VL_SPRINGS.edgeReturn : THUMB_SETTLE_SPRING)
        sp.followY.springTo(0, VL_SPRINGS.edgeReturn)
        sp.lift.springTo(0, VL_SPRINGS.lift, { endsOnArrival: true })
      }
      paintDomFrame()

      if (shouldCommit && finalBool !== checkedRef.current) {
        onChangeRef.current?.(finalBool)
      }
    },
    [detachWindowListeners, paintDomFrame],
  )

  useEffect(() => {
    const pos = new VlSpring(checkedRef.current ? 1 : 0, { rest: 1e-3 })
    const lift = new VlSpring(0, { rest: 1e-3 })
    const followY = new VlSpring(0, { rest: 0.08 })
    const hover = new VlSpring(0, { rest: 1e-3 })
    springsRef.current = { pos, lift, followY, hover }

    const schedulePaint = () => scheduleSpringBatch(paintDomFrame)
    const u1 = pos.subscribe(schedulePaint)
    const u2 = lift.subscribe(schedulePaint)
    const u3 = followY.subscribe(schedulePaint)
    const u4 = hover.subscribe(schedulePaint)

    const onWindowMove = (e: PointerEvent) => {
      if (e.pointerId !== activePointerIdRef.current || disabledRef.current) return
      recordVelocitySample(e.clientX)

      const dx = e.clientX - pressDownXRef.current
      const dy = e.clientY - pressDownYRef.current
      if (!isDragActiveRef.current) {
        const slop = e.pointerType === 'mouse' || e.pointerType === 'pen' ? 2 : 5
        if (Math.hypot(dx, dy) < slop) return
        isDragActiveRef.current = true
        setDragging(true)
        window.getSelection?.()?.removeAllRanges()
      }
      if (prefersReducedMotion()) return

      const m = metricsRef.current
      const rawPos = dragStartPosRef.current + dx / m.maxTravel
      const maxOvershootRatio = m.maxOverX / m.maxTravel
      let targetPos: number
      if (rawPos < 0) {
        targetPos = vlRubberBand(rawPos, maxOvershootRatio, 0.55)
      } else if (rawPos > 1) {
        targetPos = 1 + vlRubberBand(rawPos - 1, maxOvershootRatio, 0.55)
      } else {
        targetPos = rawPos
      }
      const targetY = vlRubberBand(dy * 0.34, m.maxOverY, 0.55)

      pos.springTo(targetPos, VL_SPRINGS.follow)
      followY.springTo(targetY, VL_SPRINGS.track)
    }

    const onWindowUp = (e: PointerEvent) => finishPointer(e, false)
    const onWindowCancel = (e: PointerEvent) => finishPointer(e, true)
    windowHandlersRef.current = { move: onWindowMove, up: onWindowUp, cancel: onWindowCancel }

    readThemeColors()
    paintDomFrame()

    return () => {
      if (suppressTimerRef.current !== null) clearTimeout(suppressTimerRef.current)
      detachWindowListeners()
      cancelSpringBatch(paintDomFrame)
      u1()
      u2()
      u3()
      u4()
      pos.dispose()
      lift.dispose()
      followY.dispose()
      hover.dispose()
      springsRef.current = null
    }
  }, [detachWindowListeners, finishPointer, paintDomFrame, readThemeColors])

  useEffect(() => {
    const sp = springsRef.current
    if (!sp || activePointerIdRef.current !== null) return
    const target = checked ? 1 : 0
    if (Math.abs(sp.pos.target - target) < 1e-4) return
    if (prefersReducedMotion()) {
      sp.pos.jumpTo(target)
    } else {
      sp.pos.springTo(target, THUMB_SETTLE_SPRING)
    }
    paintDomFrame()
  }, [checked, paintDomFrame])

  useEffect(() => {
    if (disabled && activePointerIdRef.current !== null) {
      finishPointer(null, true)
    }
  }, [disabled, finishPointer])

  useEffect(() => {
    readThemeColors()
    paintDomFrame()
  }, [
    effectiveSize,
    tone,
    resolvedTheme,
    accentScheme,
    paletteId,
    surfaceMode,
    effectiveMonetSeed,
    monetHarmony,
    readThemeColors,
    paintDomFrame,
  ])

  const onRowPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (disabled || activePointerIdRef.current !== null) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const target = e.target as HTMLElement | null
    if (e.nativeEvent.isTrusted && target?.closest('.vl-switch-text')) return

    const sp = springsRef.current
    if (!sp) return

    readThemeColors()
    activePointerIdRef.current = e.pointerId
    pressDownXRef.current = e.clientX
    pressDownYRef.current = e.clientY
    dragStartPosRef.current = Math.max(0, Math.min(1, sp.pos.value))
    isDragActiveRef.current = false
    velocitySamplesRef.current = []
    recordVelocitySample(e.clientX)

    setPressed(true)
    setDragging(false)
    activeZRef.current = overlay.promote()

    if (typeof window !== 'undefined' && windowHandlersRef.current) {
      window.addEventListener('pointermove', windowHandlersRef.current.move, { passive: true })
      window.addEventListener('pointerup', windowHandlersRef.current.up)
      window.addEventListener('pointercancel', windowHandlersRef.current.cancel)
    }

    if (!prefersReducedMotion()) {
      sp.lift.springTo(1, LIFT_PRESS_SPRING)
      paintDomFrame()
    }
  }

  const onTrackHover = (enter: boolean, e: ReactPointerEvent<HTMLSpanElement>) => {
    if (e.pointerType === 'touch') return
    if (hoveringRef.current === enter) return
    hoveringRef.current = enter
    const sp = springsRef.current
    if (!sp) return
    if (prefersReducedMotion()) {
      sp.hover.jumpTo(enter ? 1 : 0)
      paintDomFrame()
    } else {
      sp.hover.springTo(enter ? 1 : 0, { duration: 150, bounce: 0 })
    }
  }

  const hasText = Boolean(label || description)

  return (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      data-no-drawer-gesture=""
      data-no-header-drag=""
      className={`vl-switch-row shape-rect${disabled ? ' is-disabled' : ''}${dragging ? ' is-dragging' : ''}${hasText ? ' has-text' : ''} ${className}`.trim()}
      onPointerDown={onRowPointerDown}
      onKeyDown={(e) => {
        onKeyDown?.(e)
        if (!e.defaultPrevented && (e.key === ' ' || e.key === 'Enter')) {
          e.preventDefault()
          if (!disabled) onChange?.(!checked)
        }
      }}
      onClick={(e) => {
        onClick?.(e)
        if (disabled) return
        if (suppressNextClickRef.current) {
          suppressNextClickRef.current = false
          return
        }
        onChange?.(!checked)
      }}
      {...rest}
    >
      {hasText && (
        <span className="vl-switch-text">
          {label && <span className="vl-switch-label">{label}</span>}
          {description && <span className="vl-switch-desc">{description}</span>}
        </span>
      )}

      <span
        ref={trackRef}
        className={`vl-switch-track sz-${effectiveSize} t-${tone}${displayChecked ? ' checked' : ''}${dragging ? ' dragging' : ''}${pressed ? ' pressed' : ''}`}
        aria-hidden="true"
        onPointerEnter={(e) => onTrackHover(true, e)}
        onPointerLeave={(e) => onTrackHover(false, e)}
      >
        <span ref={trackBgRef} className="vl-switch-track-bg" />
        <svg
          className="vl-switch-thumb-layer"
          viewBox={svgViewBox}
          width={metrics.w + SVG_OVERFLOW_PAD * 2}
          height={metrics.h + SVG_OVERFLOW_PAD * 2}
          aria-hidden="true"
        >
          <circle
            ref={thumbCircleRef}
            className="vl-switch-thumb"
            cx={checked ? metrics.w - 4 - metrics.thumb / 2 : 5 + (metrics.thumb - 4) / 2}
            cy={metrics.h / 2}
            r={checked ? metrics.thumb / 2 : (metrics.thumb - 4) / 2}
          />
        </svg>
      </span>
    </button>
  )
})
