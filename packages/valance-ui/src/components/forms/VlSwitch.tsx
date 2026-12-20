import { MOTION_OVERLAY_CONTEXT } from '../../controllers/motionOverlayController'
import { defineVlComponent, VlProp } from '../../kernel/component'
import { computed, signal } from '../../kernel/signal'
import { cx, domRef, rawEvent, vl } from '../../kernel/vnode'
import {
  accentSchemeSignal,
  effectiveMonetSeedSignal,
  monetHarmonySignal,
  paletteIdSignal,
  resolvedThemeSignal,
  surfaceModeSignal,
} from '../../stores/themeStore'
import { createViewportTierSignals } from '../../stores/viewportStore'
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

export interface VlSwitchProps {
  modelValue?: boolean
  checked?: boolean
  value?: boolean
  defaultChecked?: boolean
  onChange?: (checked: boolean) => void
  label?: string
  description?: string
  tone?: 'primary' | 'secondary'
  size?: 'sm' | 'md'
  disabled?: boolean
  className?: string
  style?: Record<string, string | number | undefined>
}

const LIFT_PRESS_SPRING: VlSpringSpec = { duration: 250, bounce: 0.16 }
const THUMB_SETTLE_SPRING: VlSpringSpec = { duration: 300, bounce: 0.18 }
const SVG_OVERFLOW_PAD = 36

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

export const VlSwitch = defineVlComponent<VlSwitchProps>({
  name: 'VlSwitch',
  props: {
    modelValue: VlProp.bool(),
    checked: VlProp.bool(),
    value: VlProp.bool(),
    defaultChecked: false,
    label: VlProp.optional<string>(),
    description: VlProp.optional<string>(),
    tone: VlProp.def<'primary' | 'secondary'>('primary'),
    size: VlProp.optional<'sm' | 'md'>(),
    disabled: false,
  },
  emits: ['update:modelValue', 'change'],
  setup(ctx) {
    const model = ctx.model<boolean>({
      prop: 'modelValue',
      aliases: ['checked', 'value'],
      defaultProp: 'defaultChecked',
      defaultValue: false,
    })

    const vp = createViewportTierSignals({ phoneMaxWidth: 768 })
    const overlay = ctx.inject(MOTION_OVERLAY_CONTEXT)

    const effectiveSize = computed<'sm' | 'md'>(() => {
      if (ctx.props.size) return ctx.props.size
      return vp.isPhone.value ? 'md' : 'sm'
    })

    const metrics = computed(() => {
      if (effectiveSize.value === 'sm') {
        return { w: 40, h: 24, thumb: 16, maxTravel: 15, maxOverX: 10, maxOverY: 7 }
      }
      return { w: 56, h: 32, thumb: 24, maxTravel: 23, maxOverX: 14, maxOverY: 10 }
    })

    const trackRef = domRef<HTMLSpanElement>()
    const trackBgRef = domRef<HTMLSpanElement>()
    const thumbCircleRef = domRef<SVGCircleElement>()

    const dragging = signal(false)
    const pressed = signal(false)
    const displayChecked = signal(Boolean(model.value))

    let hovering = false
    let activePointerId: number | null = null
    let pressDownX = 0
    let pressDownY = 0
    let dragStartPos = 0
    let isDragActive = false
    let activeZ: number | null = null
    let suppressNextClick = false
    let suppressTimer: ReturnType<typeof setTimeout> | null = null
    let velocitySamples: Array<{ t: number; x: number }> = []

    let cachedColors = {
      isDark: false,
      bgChip: '#E5E1D8',
      bgHover: '#DCD7CC',
      dividerStrong: '#C5BFA8',
      textMuted: '#78716C',
      accentBase: '#F9841A',
      accentInk: '#FFFFFF',
    }

    function readThemeColors(): void {
      if (typeof window === 'undefined' || typeof document === 'undefined') return
      const el = trackRef.current ?? document.documentElement
      const cs = window.getComputedStyle(el)
      const isSecondary = ctx.props.tone === 'secondary'
      const isDark =
        resolvedThemeSignal.peek() === 'dark' || document.documentElement.dataset.theme === 'dark'
      cachedColors = {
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
    }

    const posSpring = new VlSpring(model.value ? 1 : 0, { rest: 1e-3 })
    const liftSpring = new VlSpring(0, { rest: 1e-3 })
    const followYSpring = new VlSpring(0, { rest: 0.08 })
    const hoverSpring = new VlSpring(0, { rest: 1e-3 })

    function paintDomFrame(): void {
      const m = metrics.peek()
      const reduced = prefersReducedMotion()
      const rawVal = posSpring.value
      const clampedVal = Math.max(0, Math.min(1, rawVal))
      const lift = reduced ? 0 : Math.max(0, Math.min(1.2, liftSpring.value))
      const lift01 = Math.max(0, Math.min(1, lift))
      const dy = reduced ? 0 : followYSpring.value

      const nextChecked = clampedVal >= 0.5
      if (displayChecked.peek() !== nextChecked) {
        displayChecked.value = nextChecked
      }

      const hasMotion =
        activePointerId !== null ||
        lift > 0.002 ||
        Math.abs(dy) > 0.05 ||
        rawVal < -0.005 ||
        rawVal > 1.005

      const trackEl = trackRef.current
      if (trackEl) {
        if (hasMotion && activeZ !== null) {
          trackEl.style.zIndex = String(activeZ)
        } else if (!hasMotion && activeZ !== null) {
          activeZ = null
          trackEl.style.zIndex = ''
        }
      }

      const c = cachedColors
      const trackBgEl = trackBgRef.current
      if (trackBgEl) {
        const baseFill = lerpHex(c.bgChip, c.accentBase, clampedVal)
        const fill =
          lift01 > 0.01
            ? vlPressBrighten(baseFill, {
                isDark: c.isDark,
                bgHover: c.bgHover,
                amount: lift01 * 0.65,
              })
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
        const hoverT = reduced || ctx.props.disabled ? 0 : Math.max(0, Math.min(1, hoverSpring.value))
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
    }

    function schedulePaint(): void {
      scheduleSpringBatch(paintDomFrame)
    }

    posSpring.subscribe(schedulePaint)
    liftSpring.subscribe(schedulePaint)
    followYSpring.subscribe(schedulePaint)
    hoverSpring.subscribe(schedulePaint)

    function recordVelocitySample(clientX: number): void {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
      velocitySamples.push({ t: now, x: clientX })
      const cutoff = now - 100
      while (velocitySamples.length > 2 && velocitySamples[0]!.t < cutoff) {
        velocitySamples.shift()
      }
    }

    function computeVelocityPxPerSec(): number {
      if (velocitySamples.length < 2) return 0
      const first = velocitySamples[0]!
      const last = velocitySamples[velocitySamples.length - 1]!
      const dtSec = (last.t - first.t) / 1000
      if (dtSec < 0.004) return 0
      return (last.x - first.x) / dtSec
    }

    function detachWindowListeners(): void {
      if (typeof window === 'undefined') return
      window.removeEventListener('pointermove', onWindowMove)
      window.removeEventListener('pointerup', onWindowUp)
      window.removeEventListener('pointercancel', onWindowCancel)
    }

    function armSuppressClick(): void {
      suppressNextClick = true
      if (suppressTimer !== null) clearTimeout(suppressTimer)
      suppressTimer = setTimeout(() => {
        suppressNextClick = false
        suppressTimer = null
      }, 250)
    }

    function commitBool(nextBool: boolean) {
      model.set(nextBool)
    }

    function onRowPointerDown(ev: PointerEvent | unknown): void {
      const e = rawEvent<PointerEvent>(ev)
      if (ctx.props.disabled || activePointerId !== null) return
      if (e.pointerType === 'mouse' && e.button !== 0) return
      const target = e.target as HTMLElement | null
      if (e.isTrusted && target?.closest('.vl-switch-text')) return

      readThemeColors()
      activePointerId = e.pointerId
      pressDownX = e.clientX
      pressDownY = e.clientY
      dragStartPos = Math.max(0, Math.min(1, posSpring.value))
      isDragActive = false
      velocitySamples = []
      recordVelocitySample(e.clientX)

      pressed.value = true
      dragging.value = false
      activeZ = overlay.promote()

      if (typeof window !== 'undefined') {
        window.addEventListener('pointermove', onWindowMove, { passive: true })
        window.addEventListener('pointerup', onWindowUp)
        window.addEventListener('pointercancel', onWindowCancel)
      }

      if (!prefersReducedMotion()) {
        liftSpring.springTo(1, LIFT_PRESS_SPRING)
        paintDomFrame()
      }
    }

    function onWindowMove(e: PointerEvent): void {
      if (e.pointerId !== activePointerId || ctx.props.disabled) return
      recordVelocitySample(e.clientX)

      const dx = e.clientX - pressDownX
      const dy = e.clientY - pressDownY
      if (!isDragActive) {
        const slop = e.pointerType === 'mouse' || e.pointerType === 'pen' ? 2 : 5
        if (Math.hypot(dx, dy) < slop) return
        isDragActive = true
        dragging.value = true
        window.getSelection?.()?.removeAllRanges()
      }
      if (prefersReducedMotion()) return

      const m = metrics.peek()
      const rawPos = dragStartPos + dx / m.maxTravel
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

      posSpring.springTo(targetPos, VL_SPRINGS.follow)
      followYSpring.springTo(targetY, VL_SPRINGS.track)
    }

    function finishPointer(e: PointerEvent | null, cancelled: boolean): void {
      if (activePointerId === null) return
      if (e && e.pointerId !== activePointerId) return

      const wasDragging = isDragActive
      const vx = computeVelocityPxPerSec()
      activePointerId = null
      isDragActive = false
      velocitySamples = []
      detachWindowListeners()
      pressed.value = false
      dragging.value = false

      const curBool = Boolean(model.value)

      if (cancelled) {
        const target = curBool ? 1 : 0
        if (prefersReducedMotion()) {
          posSpring.jumpTo(target)
          followYSpring.jumpTo(0)
          liftSpring.jumpTo(0)
        } else {
          posSpring.springTo(target, VL_SPRINGS.edgeReturn)
          followYSpring.springTo(0, VL_SPRINGS.edgeReturn)
          liftSpring.springTo(0, VL_SPRINGS.lift, { endsOnArrival: true })
        }
        paintDomFrame()
        return
      }

      let shouldCommit = true
      let nextValue: boolean
      const m = metrics.peek()
      if (wasDragging && e) {
        const rawPos = dragStartPos + (e.clientX - pressDownX) / m.maxTravel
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
        nextValue = !curBool
      }

      armSuppressClick()
      const finalBool = shouldCommit ? nextValue : curBool
      const target = finalBool ? 1 : 0

      if (prefersReducedMotion()) {
        posSpring.jumpTo(target)
        followYSpring.jumpTo(0)
        liftSpring.jumpTo(0)
      } else {
        const wasOvershot = posSpring.value < -0.01 || posSpring.value > 1.01
        posSpring.springTo(target, wasOvershot ? VL_SPRINGS.edgeReturn : THUMB_SETTLE_SPRING)
        followYSpring.springTo(0, VL_SPRINGS.edgeReturn)
        liftSpring.springTo(0, VL_SPRINGS.lift, { endsOnArrival: true })
      }
      paintDomFrame()

      if (shouldCommit && finalBool !== curBool) {
        commitBool(finalBool)
      }
    }

    function onWindowUp(e: PointerEvent): void {
      finishPointer(e, false)
    }

    function onWindowCancel(e: PointerEvent): void {
      finishPointer(e, true)
    }

    function onTrackHover(enter: boolean, ev: PointerEvent | unknown): void {
      const e = rawEvent<PointerEvent>(ev)
      if (e.pointerType === 'touch') return
      if (hovering === enter) return
      hovering = enter
      if (prefersReducedMotion()) {
        hoverSpring.jumpTo(enter ? 1 : 0)
        paintDomFrame()
      } else {
        hoverSpring.springTo(enter ? 1 : 0, { duration: 150, bounce: 0 })
      }
    }

    function onRowClick(): void {
      if (ctx.props.disabled) return
      if (suppressNextClick) {
        suppressNextClick = false
        return
      }
      commitBool(!model.value)
    }

    function onRowKeyDown(e: KeyboardEvent): void {
      if (ctx.props.disabled) return
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        armSuppressClick()
        commitBool(!model.value)
      }
    }

    ctx.watch(
      () => Boolean(model.value),
      (val) => {
        if (activePointerId !== null) return
        const target = val ? 1 : 0
        if (Math.abs(posSpring.target - target) < 1e-4) return
        if (prefersReducedMotion()) {
          posSpring.jumpTo(target)
        } else {
          posSpring.springTo(target, THUMB_SETTLE_SPRING)
        }
        paintDomFrame()
      },
    )

    ctx.watch(
      () => Boolean(ctx.props.disabled),
      (isDis) => {
        if (isDis && activePointerId !== null) {
          finishPointer(null, true)
        }
      },
    )

    ctx.watch(
      () =>
        [
          effectiveSize.value,
          ctx.props.tone,
          resolvedThemeSignal.value,
          accentSchemeSignal.value,
          paletteIdSignal.value,
          surfaceModeSignal.value,
          effectiveMonetSeedSignal.value,
          monetHarmonySignal.value,
        ].join('|'),
      () => {
        readThemeColors()
        paintDomFrame()
      },
    )

    ctx.onMount(() => {
      readThemeColors()
      paintDomFrame()
    })

    ctx.onCleanup(() => {
      if (suppressTimer !== null) clearTimeout(suppressTimer)
      detachWindowListeners()
      cancelSpringBatch(paintDomFrame)
      posSpring.dispose()
      liftSpring.dispose()
      followYSpring.dispose()
      hoverSpring.dispose()
    })

    return () => {
      const { label, description, tone = 'primary', disabled } = ctx.props
      const sz = effectiveSize.value
      const m = metrics.value
      const vw = m.w + SVG_OVERFLOW_PAD * 2
      const vh = m.h + SVG_OVERFLOW_PAD * 2
      const svgViewBox = `${-SVG_OVERFLOW_PAD} ${-SVG_OVERFLOW_PAD} ${vw} ${vh}`
      const isChecked = Boolean(model.value)

      return (
        <button
          type="button"
          role="switch"
          aria-checked={isChecked}
          disabled={disabled}
          data-no-drawer-gesture=""
          data-no-header-drag=""
          class={cx(
            'vl-switch-row shape-rect',
            disabled && 'is-disabled',
            dragging.value && 'is-dragging',
            Boolean(label || description) && 'has-text',
          )}
          onPointerDown={onRowPointerDown}
          onClick={onRowClick}
          onKeyDown={onRowKeyDown}
        >
          {(label || description) && (
            <span class="vl-switch-text">
              {label && <span class="vl-switch-label">{label}</span>}
              {description && <span class="vl-switch-desc">{description}</span>}
            </span>
          )}

          <span
            ref={trackRef}
            class={cx(
              'vl-switch-track',
              `sz-${sz}`,
              `t-${tone}`,
              displayChecked.value && 'checked',
              dragging.value && 'dragging',
              pressed.value && 'pressed',
            )}
            aria-hidden="true"
            onPointerEnter={(e) => onTrackHover(true, e)}
            onPointerLeave={(e) => onTrackHover(false, e)}
          >
            <span ref={trackBgRef} class="vl-switch-track-bg" />
            <svg
              class="vl-switch-thumb-layer"
              viewBox={svgViewBox}
              width={vw}
              height={vh}
              aria-hidden="true"
            >
              <circle ref={thumbCircleRef} class="vl-switch-thumb" />
            </svg>
          </span>
        </button>
      )
    }
  },
})
