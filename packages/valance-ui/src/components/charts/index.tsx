import { defineVlComponent, VlProp } from '../../kernel/component'
import { signal } from '../../kernel/signal'
import { cx, domRef, rawEvent, vl, type VlStyle } from '../../kernel/vnode'
import {
  accentSchemeSignal,
  resolvedThemeSignal,
  surfaceModeSignal,
} from '../../stores/themeStore'
import { hexToRgb } from '../../styles/colorEngine'
import { VlSegmentedControl, type SegmentOption } from '../forms'
import { VlDropdown, VlTooltip, type DropdownItem } from '../overlays'
import { VlIconButton } from '../primitives'
import {
  createVlChartStageMetrics,
  VL_CHART_FONT_FAMILY,
  vlChartXToTimeH,
  vlComputeWheelZoomRange,
  vlResolveCssVar,
  vlSetupHiDpiCanvas,
  type VlChartStageMetrics,
} from './vlChartCanvasUtils'
import {
  computeVlQuadrantMetrics,
  quadrantDistance,
  vlQuadrantColor,
  type VlQuadrantLabels,
  type VlQuadrantMetrics,
  type VlQuadrantPalette,
  type VlQuadrantPoint,
  type VlQuadrantStroke,
  type VlQuadrantTrajectoryNode,
} from './vlQuadrantMath'

export * from './vlChartMath'
export * from './vlChartCanvasUtils'
export * from './vlQuadrantMath'

export interface VlChartHoverDot {
  y: number
  color: string
  label?: string
}

// ─── VlChartCompactHeader ────────────────────────────────────────────
export interface VlChartCompactHeaderProps {
  compactTitle?: string
  title?: string
  showReset?: boolean
  resetTooltip?: string
  resetTone?: 'neutral' | 'primary' | 'secondary' | 'danger'
  onReset?: () => void
  trailing?: any
  className?: string
}

export const VlChartCompactHeader = defineVlComponent<VlChartCompactHeaderProps>({
  name: 'VlChartCompactHeader',
  props: {
    compactTitle: VlProp.optional<string>(),
    title: VlProp.optional<string>(),
    showReset: false,
    resetTooltip: '',
    resetTone: VlProp.def<'neutral' | 'primary' | 'secondary' | 'danger'>('primary'),
    className: '',
  },
  emits: ['reset'],
  slots: ['trailing'],
  setup(ctx) {
    return () => {
      const resolvedTitle = ctx.props.compactTitle ?? ctx.props.title
      return (
        <div class={cx('vl-chart-compact-header', ctx.props.className)}>
          <div class="vl-chart-compact-row">
            {resolvedTitle ? (
              <span class="vl-chart-compact-title">{resolvedTitle}</span>
            ) : (
              <span class="vl-chart-compact-spacer" />
            )}
            {ctx.slot('trailing')}
            {ctx.props.showReset ? (
              <VlIconButton
                icon="reset"
                size="sm"
                tone={ctx.props.resetTone ?? 'primary'}
                morphOnHover
                label={ctx.props.resetTooltip || 'Reset'}
                onClick={() => ctx.emit('reset')}
              />
            ) : null}
          </div>
          <div class="vl-chart-compact-divider" />
        </div>
      )
    }
  },
})

// ─── VlChartToolbarBar ───────────────────────────────────────────────
export interface VlChartToolbarBarProps<T extends string = string> {
  modelValue?: T
  value?: T
  onChange?: (value: T) => void
  options?: SegmentOption<T>[]
  actionTone?: 'neutral' | 'primary' | 'secondary' | 'danger'
  isZoomed?: boolean
  hasSeries?: boolean
  resetTooltip?: string
  refreshTooltip?: string
  exportTooltip?: string
  exportItems?: DropdownItem[]
  onReset?: () => void
  onRefresh?: () => void
  onExport?: (formatId: string) => void
  /** React freeform slots fallback */
  left?: any
  right?: any
  className?: string
}

export const VlChartToolbarBar = defineVlComponent<VlChartToolbarBarProps>({
  name: 'VlChartToolbarBar',
  props: {
    modelValue: VlProp.optional<string>(),
    value: VlProp.optional<string>(),
    options: VlProp.def<SegmentOption<string>[]>(() => []),
    actionTone: VlProp.def<'neutral' | 'primary' | 'secondary' | 'danger'>('primary'),
    isZoomed: false,
    hasSeries: true,
    resetTooltip: '',
    refreshTooltip: '',
    exportTooltip: '',
    exportItems: VlProp.def<DropdownItem[]>(() => []),
    className: '',
  },
  emits: ['update:modelValue', 'reset', 'refresh', 'export'],
  slots: ['left', 'right'],
  setup(ctx) {
    const valModel = ctx.model<string>({
      prop: 'modelValue',
      aliases: ['value'],
      defaultValue: '',
      vueEvent: 'update:modelValue',
      reactEvent: 'onChange',
    })

    return () => {
      const options = ctx.props.options ?? []
      if (options.length === 0 && (ctx.hasSlot('left') || ctx.hasSlot('right'))) {
        return (
          <div class={cx('vl-chart-toolbar', ctx.props.className)}>
            <div class="vl-chart-toolbar-row">
              <div class="vl-chart-toolbar-actions">{ctx.slot('left')}</div>
              <div class="vl-chart-toolbar-actions">{ctx.slot('right')}</div>
            </div>
            <div class="vl-chart-toolbar-divider" />
          </div>
        )
      }

      const exportItems = ctx.props.exportItems ?? []
      const hasSeries = ctx.props.hasSeries ?? true
      const actionTone = ctx.props.actionTone ?? 'primary'

      return (
        <div class={cx('vl-chart-toolbar', ctx.props.className)}>
          <div class="vl-chart-toolbar-row">
            <VlSegmentedControl
              modelValue={valModel.value}
              value={valModel.value}
              surface="activity"
              options={options}
              onChange={(next: string) => valModel.set(next)}
            />

            <div class="vl-chart-toolbar-actions">
              {ctx.props.isZoomed ? (
                <VlIconButton
                  icon="reset"
                  size="sm"
                  tone={actionTone}
                  morphOnHover
                  label={ctx.props.resetTooltip || 'Reset'}
                  onClick={() => ctx.emit('reset')}
                />
              ) : null}

              <VlIconButton
                icon="refresh"
                size="sm"
                tone={actionTone}
                morphOnHover
                label={ctx.props.refreshTooltip || 'Refresh'}
                onClick={() => ctx.emit('refresh')}
              />

              {exportItems.length > 0 ? (
                <VlDropdown
                  align="right"
                  items={exportItems}
                  onSelect={(arg: any, maybeItem?: DropdownItem) => {
                    if (!hasSeries) return
                    const itemId =
                      typeof arg === 'string'
                        ? arg
                        : (arg?.id ?? maybeItem?.id ?? '')
                    if (itemId) ctx.emit('export', itemId)
                  }}
                >
                  <VlTooltip text={ctx.props.exportTooltip}>
                    <VlIconButton
                      icon="download"
                      size="sm"
                      tone="secondary"
                      disabled={!hasSeries}
                      label={ctx.props.exportTooltip || 'Export'}
                    />
                  </VlTooltip>
                </VlDropdown>
              ) : null}
            </div>
          </div>
          <div class="vl-chart-toolbar-divider" />
        </div>
      )
    }
  },
})

// ─── VlChartTooltipDot & VlChartTooltipShell ─────────────────────────
export const VlChartTooltipDot = defineVlComponent<{
  color: string
  size?: number
  className?: string
}>({
  name: 'VlChartTooltipDot',
  props: {
    color: 'var(--accent-primary)',
    size: 8,
    className: '',
  },
  setup(ctx) {
    return () => {
      const s = ctx.props.size ?? 8
      return (
        <span
          class={cx('vl-chart-tooltip-dot shape-circle', ctx.props.className)}
          style={{
            backgroundColor: ctx.props.color,
            width: `${s}px`,
            height: `${s}px`,
          }}
          aria-hidden="true"
        />
      )
    }
  },
})

export interface VlChartTooltipShellProps {
  hoverX?: number
  chartWidth?: number
  padLeft?: number
  padTop?: number
  isMobile?: boolean
  timeLabel?: string
  title?: string
  children?: any
  style?: VlStyle
  className?: string
}

export const VlChartTooltipShell = defineVlComponent<VlChartTooltipShellProps>({
  name: 'VlChartTooltipShell',
  props: {
    hoverX: VlProp.optional<number>(),
    chartWidth: VlProp.optional<number>(),
    padLeft: 46,
    padTop: 12,
    isMobile: false,
    timeLabel: VlProp.optional<string>(),
    title: VlProp.optional<string>(),
    style: VlProp.optional<VlStyle>(),
    className: '',
  },
  setup(ctx) {
    return () => {
      const hoverX = ctx.props.hoverX
      const chartWidth = ctx.props.chartWidth
      const padLeft = ctx.props.padLeft ?? 46
      const padTop = ctx.props.padTop ?? 12
      const placementStyle: VlStyle = (() => {
        if (hoverX === undefined || chartWidth === undefined) return {}
        const edgeMargin = 8
        const cursorGap = 10
        const minLeft = padLeft + 4
        const availRight = chartWidth - (hoverX + cursorGap) - edgeMargin
        const availLeft = hoverX - cursorGap - minLeft
        const placeLeft = availLeft > availRight
        const sideAvail = placeLeft ? availLeft : availRight
        const totalAvail = Math.max(108, chartWidth - minLeft - edgeMargin)
        const maxW = Math.min(
          ctx.props.isMobile ? 196 : 224,
          Math.min(totalAvail, Math.max(128, sideAvail)),
        )
        const s: VlStyle = {
          top: `${padTop + 4}px`,
          maxWidth: `${Math.round(maxW)}px`,
        }
        if (placeLeft) {
          const rightPos = Math.min(
            Math.max(edgeMargin, chartWidth - hoverX + cursorGap),
            Math.max(edgeMargin, chartWidth - minLeft - maxW),
          )
          s.right = `${Math.round(rightPos)}px`
        } else {
          const leftPos = Math.min(
            Math.max(minLeft, hoverX + cursorGap),
            Math.max(minLeft, chartWidth - maxW - edgeMargin),
          )
          s.left = `${Math.round(leftPos)}px`
        }
        return s
      })()

      const headerText = ctx.props.timeLabel ?? ctx.props.title

      return (
        <div
          class={cx('vl-chart-tooltip shape-rect', ctx.props.className)}
          style={{ ...placementStyle, ...(ctx.props.style ?? {}) }}
        >
          {headerText ? <div class="vl-chart-tooltip-time">{headerText}</div> : null}
          <div class="vl-chart-tooltip-rows">{ctx.slot('default')}</div>
        </div>
      )
    }
  },
})

// ─── VlChartHoverCrosshair ───────────────────────────────────────────
export interface VlChartHoverCrosshairProps {
  hoverX?: number
  x?: number
  padTop?: number
  top?: number
  baseY?: number
  height?: number
  dots?: readonly VlChartHoverDot[]
  /** Set `svgWrap={false}` when embedding directly inside an existing `<svg>` */
  svgWrap?: boolean
}

export const VlChartHoverCrosshair = defineVlComponent<VlChartHoverCrosshairProps>({
  name: 'VlChartHoverCrosshair',
  props: {
    hoverX: VlProp.optional<number>(),
    x: VlProp.optional<number>(),
    padTop: VlProp.optional<number>(),
    top: VlProp.optional<number>(),
    baseY: VlProp.optional<number>(),
    height: VlProp.optional<number>(),
    dots: VlProp.def<readonly VlChartHoverDot[]>(() => []),
    svgWrap: VlProp.bool(),
  },
  setup(ctx) {
    return () => {
      const cxVal = ctx.props.hoverX ?? ctx.props.x ?? 0
      const y1 = ctx.props.padTop ?? ctx.props.top ?? 0
      const y2 =
        ctx.props.baseY !== undefined ? ctx.props.baseY : y1 + (ctx.props.height ?? 180)
      const dots = ctx.props.dots ?? []
      const shouldWrapSvg =
        ctx.rawProps.svgWrap !== undefined
          ? Boolean(ctx.props.svgWrap)
          : ctx.rawProps.hoverX !== undefined || ctx.framework === 'vue'

      const inner = (
        <g pointerEvents="none">
          <line class="vl-crosshair-line" x1={cxVal} y1={y1} x2={cxVal} y2={y2} />
          {dots.map((dot, i) => (
            <circle
              key={i}
              class="vl-crosshair-dot"
              cx={cxVal}
              cy={dot.y}
              r={4.5}
              fill={dot.color}
            />
          ))}
        </g>
      )

      if (!shouldWrapSvg) return inner
      return (
        <svg class="vl-chart-crosshair-svg" aria-hidden="true">
          {inner}
        </svg>
      )
    }
  },
})

// ─── VlChartInteractiveStage ─────────────────────────────────────────
export interface VlChartInteractiveStageProps {
  stageHeight?: number
  height?: number
  minPlotHeight?: number
  padLeft?: number
  padRight?: number
  padTop?: number
  padBottom?: number
  isMobile?: boolean
  viewRange?: readonly [number, number]
  maxZoomSpanHours?: number
  paint?: (ctx: CanvasRenderingContext2D, metrics: VlChartStageMetrics) => void
  paintVersion?: number | string
  onRangeChange?: (next: [number, number]) => void
  onResetZoom?: () => void
  onHoverChange?: (timeH: number | null) => void
  onHover?: (ratioX: number | null) => void
  overlay?: any
  children?: any
  className?: string
}

export interface VlChartInteractiveStageHandle {
  readonly metrics: VlChartStageMetrics
  repaint: () => void
}

export const VlChartInteractiveStage = defineVlComponent<
  VlChartInteractiveStageProps,
  VlChartInteractiveStageHandle
>({
  name: 'VlChartInteractiveStage',
  props: {
    stageHeight: VlProp.optional<number>(),
    height: VlProp.optional<number>(),
    minPlotHeight: 120,
    padLeft: 56,
    padRight: 16,
    padTop: 22,
    padBottom: 28,
    isMobile: false,
    viewRange: VlProp.def<readonly [number, number]>(() => [0, 24]),
    maxZoomSpanHours: 24 * 365,
    paint: VlProp.optional<
      (ctx: CanvasRenderingContext2D, metrics: VlChartStageMetrics) => void
    >(),
    paintVersion: VlProp.def<number | string>(0),
    className: '',
  },
  emits: ['range-change', 'reset-zoom', 'hover-change', 'hover'],
  slots: ['overlay'],
  setup(ctx) {
    const containerEl = domRef<HTMLDivElement>()
    const canvasEl = domRef<HTMLCanvasElement>()
    const chartW = signal(720)
    const hoverTimeH = signal<number | null>(null)
    const isPanning = signal(false)

    let panStartX = 0
    let panStartRange: readonly [number, number] = [0, 1]
    const activePointers = new Map<number, { x: number; y: number }>()
    let pinchStartDist = 0
    let pinchStartSpan = 1
    let pinchStartRange: readonly [number, number] = [0, 1]
    let lastTapMs = 0

    function getMetrics(): VlChartStageMetrics {
      const stageH = ctx.props.stageHeight ?? ctx.props.height ?? 240
      const w = chartW.value
      const isNarrowChart = Boolean(ctx.props.isMobile) || w < 460
      const effPadLeft = isNarrowChart ? 46 : (ctx.props.padLeft ?? 56)
      const effPadRight = isNarrowChart ? 10 : (ctx.props.padRight ?? 16)
      const padTop = ctx.props.padTop ?? 22
      const padBottom = ctx.props.padBottom ?? 28
      const plotW = Math.max(120, w - effPadLeft - effPadRight)
      const plotH = Math.max(ctx.props.minPlotHeight ?? 120, stageH - padTop - padBottom)
      return createVlChartStageMetrics({
        chartW: w,
        stageH,
        padLeft: effPadLeft,
        padRight: effPadRight,
        padTop,
        padBottom,
        plotW,
        plotH,
        isNarrowChart,
        viewRange: ctx.props.viewRange ?? [0, 24],
      })
    }

    function setHover(t: number | null, ratioX: number | null) {
      if (hoverTimeH.peek() !== t) {
        hoverTimeH.value = t
        ctx.emit('hover-change', t)
      }
      ctx.emit('hover', ratioX)
    }

    function updateHoverFromClientX(clientX: number) {
      const rect = containerEl.current?.getBoundingClientRect()
      if (!rect) return
      const localX = clientX - rect.left
      const m = getMetrics()
      const ratio = rect.width > 0 ? Math.max(0, Math.min(1, localX / rect.width)) : 0
      setHover(vlChartXToTimeH(localX, m.padLeft, m.plotW, m.viewRange), ratio)
    }

    function repaint() {
      const paintFn = ctx.rawProps.paint
      if (!canvasEl.current || typeof paintFn !== 'function') return
      const m = getMetrics()
      const c2d = vlSetupHiDpiCanvas(canvasEl.current, m.chartW, m.stageH)
      if (!c2d) return
      c2d.clearRect(0, 0, m.chartW, m.stageH)
      paintFn(c2d, m)
    }

    ctx.watch(
      () => {
        const vr = ctx.props.viewRange ?? [0, 24]
        return `${chartW.value}|${ctx.props.stageHeight ?? ctx.props.height ?? 240}|${vr[0]}|${vr[1]}|${ctx.props.paintVersion}`
      },
      () => {
        Promise.resolve().then(repaint)
      },
    )

    ctx.onMount(() => {
      let ro: ResizeObserver | null = null
      if (containerEl.current) {
        if (containerEl.current.clientWidth > 0) {
          chartW.value = containerEl.current.clientWidth
        }
        if (typeof ResizeObserver !== 'undefined') {
          ro = new ResizeObserver((entries) => {
            const entry = entries[0]
            if (entry && entry.contentRect.width > 0) {
              chartW.value = entry.contentRect.width
            }
          })
          ro.observe(containerEl.current)
        }
      }
      repaint()
      return () => {
        ro?.disconnect()
        activePointers.clear()
      }
    })

    ctx.expose({
      get metrics() {
        return getMetrics()
      },
      repaint,
    })

    return () => {
      const m = getMetrics()
      const vr = m.viewRange
      const curHover = hoverTimeH.value
      const hoverVisible = curHover !== null && curHover >= vr[0] && curHover <= vr[1]
      const hoverX = curHover !== null ? m.mapX(curHover) : null

      return (
        <div
          ref={containerEl}
          class={cx('vl-chart-stage', isPanning.value && 'is-panning', ctx.props.className)}
          style={{ height: `${m.stageH}px` }}
          data-chart-interactive=""
          data-no-drawer-gesture="true"
          data-no-header-drag="true"
          data-no-sheet-drag="true"
          onWheel={(ev: WheelEvent) => {
            const e = rawEvent<WheelEvent>(ev)
            const rect = containerEl.current?.getBoundingClientRect()
            if (!rect) return
            e.preventDefault()
            const localX = e.clientX - rect.left
            const curM = getMetrics()
            const next = vlComputeWheelZoomRange({
              deltaY: e.deltaY,
              localX,
              padLeft: curM.padLeft,
              plotW: curM.plotW,
              viewRange: curM.viewRange,
              maxSpanHours: ctx.props.maxZoomSpanHours ?? 24 * 365,
            })
            ctx.emit('range-change', next)
          }}
          onPointerDown={(ev: PointerEvent) => {
            const e = rawEvent<PointerEvent>(ev)
            const el = containerEl.current
            if (!el) return
            if (e.pointerType === 'mouse' && e.button !== 0) return
            el.setPointerCapture?.(e.pointerId)
            activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
            const curVr = ctx.props.viewRange ?? [0, 24]

            if (activePointers.size >= 2) {
              const pts = Array.from(activePointers.values())
              pinchStartDist = Math.max(1, Math.abs(pts[0]!.x - pts[1]!.x))
              pinchStartRange = [curVr[0], curVr[1]]
              pinchStartSpan = pinchStartRange[1] - pinchStartRange[0]
              isPanning.value = false
              return
            }

            if (e.pointerType !== 'mouse' || ctx.props.isMobile) {
              const now = Date.now()
              if (now - lastTapMs < 300) {
                lastTapMs = 0
                ctx.emit('reset-zoom')
                return
              }
              lastTapMs = now
              updateHoverFromClientX(e.clientX)
            } else {
              isPanning.value = true
              panStartX = e.clientX
              panStartRange = [curVr[0], curVr[1]]
            }
          }}
          onPointerMove={(ev: PointerEvent) => {
            const e = rawEvent<PointerEvent>(ev)
            if (activePointers.has(e.pointerId)) {
              activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
            }

            if (activePointers.size >= 2) {
              const pts = Array.from(activePointers.values())
              const dist = Math.max(1, Math.abs(pts[0]!.x - pts[1]!.x))
              const scaleVal = Math.max(0.2, dist / Math.max(1, pinchStartDist))
              const nextSpan = Math.max(
                2,
                Math.min(ctx.props.maxZoomSpanHours ?? 24 * 365, pinchStartSpan / scaleVal),
              )
              const mid = (pinchStartRange[0] + pinchStartRange[1]) / 2
              ctx.emit('range-change', [mid - nextSpan / 2, mid + nextSpan / 2])
              return
            }

            if (isPanning.peek()) {
              const dx = e.clientX - panStartX
              const span = panStartRange[1] - panStartRange[0]
              const shiftH = -(dx / Math.max(1, getMetrics().plotW)) * span
              ctx.emit('range-change', [panStartRange[0] + shiftH, panStartRange[1] + shiftH])
              return
            }

            if (e.pointerType === 'mouse' || activePointers.has(e.pointerId)) {
              updateHoverFromClientX(e.clientX)
            }
          }}
          onPointerUp={(ev: PointerEvent) => {
            const e = rawEvent<PointerEvent>(ev)
            activePointers.delete(e.pointerId)
            if (isPanning.peek() && activePointers.size === 0) isPanning.value = false
            if (e.pointerType !== 'mouse' && activePointers.size === 0) setHover(null, null)
          }}
          onPointerCancel={(ev: PointerEvent) => {
            const e = rawEvent<PointerEvent>(ev)
            activePointers.delete(e.pointerId)
            if (isPanning.peek() && activePointers.size === 0) isPanning.value = false
            if (e.pointerType !== 'mouse' && activePointers.size === 0) setHover(null, null)
          }}
          onPointerLeave={(ev: PointerEvent) => {
            const e = rawEvent<PointerEvent>(ev)
            if (e.pointerType === 'mouse' && !isPanning.peek()) setHover(null, null)
          }}
          onDblclick={() => ctx.emit('reset-zoom')}
        >
          {typeof ctx.rawProps.paint === 'function' ? (
            <canvas
              ref={canvasEl}
              class="vl-chart-stage-canvas"
              style={{ width: `${m.chartW}px`, height: `${m.stageH}px` }}
            />
          ) : null}
          {ctx.slot('default', { metrics: m })}
          {hoverVisible && curHover !== null && hoverX !== null
            ? ctx.slot('overlay', {
                metrics: m,
                hoverTimeH: curHover,
                'hover-time-h': curHover,
                hoverX,
                'hover-x': hoverX,
              })
            : null}
        </div>
      )
    }
  },
})

// ─── VlChartOverviewScrubber ─────────────────────────────────────────
export interface VlChartOverviewScrubberProps {
  fullExtent?: readonly [number, number]
  viewRange?: readonly [number, number]
  previewTimes?: readonly number[]
  previewValues?: readonly number[]
  yMax?: number
  tone?: 'primary' | 'secondary'
  onRangeChange?: (next: [number, number]) => void
  start?: number
  end?: number
  onChange?: (range: [number, number]) => void
  className?: string
}

export const VlChartOverviewScrubber = defineVlComponent<VlChartOverviewScrubberProps>({
  name: 'VlChartOverviewScrubber',
  props: {
    fullExtent: VlProp.optional<readonly [number, number]>(),
    viewRange: VlProp.optional<readonly [number, number]>(),
    previewTimes: VlProp.def<readonly number[]>(() => []),
    previewValues: VlProp.def<readonly number[]>(() => []),
    yMax: 1,
    tone: VlProp.def<'primary' | 'secondary'>('primary'),
    start: VlProp.optional<number>(),
    end: VlProp.optional<number>(),
    className: '',
  },
  emits: ['range-change', 'change'],
  setup(ctx) {
    const hostEl = domRef<HTMLDivElement>()
    const canvasEl = domRef<HTMLCanvasElement>()
    const width = signal(280)
    const mode = signal<'none' | 'pan' | 'left' | 'right'>('none')
    let startX = 0
    let startRange: readonly [number, number] = [0, 1]

    const getExtent = (): readonly [number, number] => ctx.props.fullExtent ?? [0, 1]
    const getRange = (): readonly [number, number] =>
      ctx.props.viewRange ?? [ctx.props.start ?? 0, ctx.props.end ?? 1]

    function emitRange(next: [number, number]) {
      ctx.emit('range-change', next)
      ctx.emit('change', next)
    }

    function repaintPreview() {
      const canvas = canvasEl.current
      if (!canvas) return
      const cw = Math.max(16, width.value)
      const ch = 20
      const c2d = vlSetupHiDpiCanvas(canvas, cw, ch)
      if (!c2d) return
      c2d.clearRect(0, 0, cw, ch)

      const previewTimes = ctx.props.previewTimes ?? []
      const previewValues = ctx.props.previewValues ?? []
      const n = Math.min(previewTimes.length, previewValues.length)
      if (n < 2) return
      const [minH, maxH] = getExtent()
      const span = Math.max(1e-6, maxH - minH)
      let startIdx = 0
      while (startIdx < n - 1 && previewTimes[startIdx + 1]! < minH) startIdx++
      let endIdx = n - 1
      while (endIdx > startIdx && previewTimes[endIdx - 1]! > maxH) endIdx--
      if (endIdx <= startIdx) return

      const stride = Math.max(1, Math.floor((endIdx - startIdx + 1) / 180))
      const denom = Math.max(1e-9, ctx.props.yMax ?? 1)
      const strokeColor = vlResolveCssVar('--text-muted', '#78716c', hostEl.current)

      c2d.save()
      c2d.beginPath()
      let started = false
      const addPoint = (idx: number) => {
        const x = ((previewTimes[idx]! - minH) / span) * cw
        const normY = Math.max(0, Math.min(1, previewValues[idx]! / denom))
        const y = ch - 2 - normY * (ch - 4)
        if (!started) {
          c2d.moveTo(x, y)
          started = true
        } else {
          c2d.lineTo(x, y)
        }
      }
      for (let i = startIdx; i <= endIdx; i += stride) addPoint(i)
      if ((endIdx - startIdx) % stride !== 0) addPoint(endIdx)
      c2d.strokeStyle = strokeColor
      c2d.globalAlpha = 0.45
      c2d.lineWidth = 1.25
      c2d.stroke()
      c2d.restore()
    }

    ctx.watch(
      () => {
        const ext = getExtent()
        return `${width.value}|${ext[0]}|${ext[1]}|${(ctx.props.previewTimes ?? []).length}|${ctx.props.yMax ?? 1}|${resolvedThemeSignal.value}`
      },
      () => {
        Promise.resolve().then(repaintPreview)
      },
    )

    ctx.onMount(() => {
      const el = hostEl.current
      let ro: ResizeObserver | null = null
      if (el) {
        if (el.clientWidth > 0) width.value = el.clientWidth
        if (typeof ResizeObserver !== 'undefined') {
          ro = new ResizeObserver((entries) => {
            const nextW = entries[0]?.contentRect.width
            if (nextW && nextW > 0) width.value = nextW
          })
          ro.observe(el)
        }
      }
      repaintPreview()
      return () => ro?.disconnect()
    })

    return () => {
      const extent = getExtent()
      const currentRange = getRange()
      const fullSpan = Math.max(1e-6, extent[1] - extent[0])
      const leftRatio = Math.max(0, Math.min(1, (currentRange[0] - extent[0]) / fullSpan))
      const rightRatio = Math.max(0, Math.min(1, (currentRange[1] - extent[0]) / fullSpan))
      const w = Math.max(16, width.value)
      const boxL = leftRatio * w
      const boxR = Math.max(16, Math.min(w, Math.max(boxL + 16, rightRatio * w)))
      const boxW = Math.max(16, boxR - boxL)
      const minSpan = ctx.props.fullExtent ? Math.min(2, fullSpan * 0.1) : 0.08
      const tone = ctx.props.tone ?? 'primary'

      return (
        <div
          ref={hostEl}
          class={cx(
            'vl-chart-scrubber shape-rect',
            `t-${tone}`,
            mode.value !== 'none' && 'is-active',
            ctx.props.className,
          )}
          data-no-drawer-gesture="true"
          data-no-header-drag="true"
          data-no-sheet-drag="true"
          onPointerDown={(ev: PointerEvent) => {
            const e = rawEvent<PointerEvent>(ev)
            if (e.pointerType === 'mouse' && e.button !== 0) return
            const rect = hostEl.current?.getBoundingClientRect()
            if (!rect) return
            hostEl.current?.setPointerCapture?.(e.pointerId)
            const lx = e.clientX - rect.left
            mode.value =
              Math.abs(lx - boxL) <= 10 ? 'left' : Math.abs(lx - boxR) <= 10 ? 'right' : 'pan'
            startX = lx
            startRange = [currentRange[0], currentRange[1]]
          }}
          onPointerMove={(ev: PointerEvent) => {
            const curMode = mode.peek()
            if (curMode === 'none') return
            const e = rawEvent<PointerEvent>(ev)
            const rect = hostEl.current?.getBoundingClientRect()
            if (!rect) return
            const lx = e.clientX - rect.left
            const delta = ((lx - startX) / Math.max(1, width.peek())) * fullSpan
            const [sMin, sMax] = startRange
            const [fMin, fMax] = extent
            if (curMode === 'pan') {
              const widthH = sMax - sMin
              const nextMin = Math.max(
                fMin,
                Math.min(Math.max(fMin, fMax - widthH), sMin + delta),
              )
              emitRange([nextMin, nextMin + widthH])
            } else if (curMode === 'left') {
              const nextMin = Math.max(
                fMin,
                Math.min(Math.max(fMin, sMax - minSpan), sMin + delta),
              )
              emitRange([nextMin, sMax])
            } else {
              const nextMax = Math.max(
                Math.min(fMax, sMin + minSpan),
                Math.min(fMax, sMax + delta),
              )
              emitRange([sMin, nextMax])
            }
          }}
          onPointerUp={() => {
            mode.value = 'none'
          }}
          onPointerCancel={() => {
            mode.value = 'none'
          }}
        >
          <canvas
            ref={canvasEl}
            class="vl-scrubber-canvas"
            style={{ width: `${w}px`, height: '20px' }}
          />
          <div
            class="vl-scrubber-window shape-rect"
            style={{ left: `${boxL}px`, width: `${boxW}px` }}
          >
            <span class="vl-scrubber-handle left shape-rect" aria-hidden="true" />
            <span class="vl-scrubber-handle right shape-rect" aria-hidden="true" />
          </div>
        </div>
      )
    }
  },
})

// ─── VlQuadrantCanvas ────────────────────────────────────────────────
export interface VlQuadrantCanvasProps {
  points?: readonly VlQuadrantPoint[]
  strokes?: readonly VlQuadrantStroke[]
  overrideCentroid?: VlQuadrantPoint | null
  overrideSpread?: number | null
  trajectoryNodes?: readonly VlQuadrantTrajectoryNode[]
  interactive?: boolean
  labels?: VlQuadrantLabels
  borderRadius?: number
  showBorder?: boolean
  showCentroidReadout?: boolean
  height?: number
  onPointAdded?: (point: VlQuadrantPoint) => void
  onStrokeAdded?: (stroke: VlQuadrantStroke) => void
  onMetricsChange?: (metrics: VlQuadrantMetrics) => void
  className?: string
}

const Q_PAD = 14
const TAP_THRESHOLD_PX = 7

function colorWithAlpha(hexOrCss: string, alpha: number): string {
  const trimmed = hexOrCss.trim()
  if (trimmed.startsWith('#')) {
    const { r, g, b } = hexToRgb(trimmed)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }
  return trimmed
}

function drawDashedArrow(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  color: string,
) {
  const vx = bx - ax
  const vy = by - ay
  const dist = Math.hypot(vx, vy)
  if (dist < 14) return
  const dx = vx / dist
  const dy = vy / dist
  const sx = ax + dx * 8
  const sy = ay + dy * 8
  const ex = bx - dx * 9
  const ey = by - dy * 9

  ctx.save()
  ctx.beginPath()
  ctx.setLineDash([5, 4])
  ctx.strokeStyle = colorWithAlpha(color, 0.78)
  ctx.lineWidth = 1.6
  ctx.lineCap = 'round'
  ctx.moveTo(sx, sy)
  ctx.lineTo(ex, ey)
  ctx.stroke()

  ctx.setLineDash([])
  const px = -dy
  const py = dx
  ctx.beginPath()
  ctx.moveTo(ex, ey)
  ctx.lineTo(ex - dx * 6.5 + px * 3.8, ey - dy * 6.5 + py * 3.8)
  ctx.lineTo(ex - dx * 6.5 - px * 3.8, ey - dy * 6.5 - py * 3.8)
  ctx.closePath()
  ctx.fillStyle = colorWithAlpha(color, 0.9)
  ctx.fill()
  ctx.restore()
}

export const VlQuadrantCanvas = defineVlComponent<VlQuadrantCanvasProps>({
  name: 'VlQuadrantCanvas',
  props: {
    points: VlProp.def<readonly VlQuadrantPoint[]>(() => []),
    strokes: VlProp.def<readonly VlQuadrantStroke[]>(() => []),
    overrideCentroid: VlProp.def<VlQuadrantPoint | null>(null),
    overrideSpread: VlProp.def<number | null>(null),
    trajectoryNodes: VlProp.def<readonly VlQuadrantTrajectoryNode[]>(() => []),
    interactive: true,
    labels: VlProp.def<VlQuadrantLabels>(() => ({})),
    borderRadius: 0,
    showBorder: false,
    showCentroidReadout: false,
    height: 220,
    className: '',
  },
  emits: ['point-added', 'stroke-added', 'metrics-change'],
  setup(ctx) {
    const hostEl = domRef<HTMLDivElement>()
    const canvasEl = domRef<HTMLCanvasElement>()
    const canvasW = signal(320)
    const canvasH = signal(ctx.props.height ?? 220)
    const activeStroke = signal<VlQuadrantPoint[]>([])

    let activePointerId: number | null = null
    let lastLocalPos: { x: number; y: number } | null = null
    let totalPixelTravel = 0

    function getMetrics(): VlQuadrantMetrics {
      const points = ctx.props.points ?? []
      const strokes = ctx.props.strokes ?? []
      const curActive = activeStroke.value
      const allStrokes: VlQuadrantStroke[] =
        curActive.length > 0 ? [...strokes, { points: [...curActive] }] : [...strokes]
      return computeVlQuadrantMetrics({ points, strokes: allStrokes })
    }

    function localToCoord(lx: number, ly: number): VlQuadrantPoint {
      const w = Math.max(1, canvasW.peek() - Q_PAD * 2)
      const h = Math.max(1, canvasH.peek() - Q_PAD * 2)
      return {
        x: Math.max(-1, Math.min(1, ((lx - Q_PAD) / w) * 2 - 1)),
        y: Math.max(-1, Math.min(1, 1 - ((ly - Q_PAD) / h) * 2)),
      }
    }

    function paint() {
      const canvas = canvasEl.current
      if (!canvas) return
      const w = Math.max(1, canvasW.value)
      const h = Math.max(1, canvasH.value)
      const c2d = vlSetupHiDpiCanvas(canvas, w, h)
      if (!c2d) return

      const el = hostEl.current
      const primary = vlResolveCssVar('--accent-primary', '#d9534f', el)
      const success = vlResolveCssVar('--accent-success', '#2f9e66', el)
      const info = vlResolveCssVar('--accent-info', '#0284c7', el)
      const danger = vlResolveCssVar('--accent-danger', '#dc2626', el)
      const textMuted = vlResolveCssVar('--text-muted', '#78716c', el)
      const palette: VlQuadrantPalette = { primary, success, info, danger, textMuted }
      const isDark = resolvedThemeSignal.value === 'dark'
      const bgActivity = vlResolveCssVar('--bg-activity', '#f3f1ec', el)
      const bgSurface = vlResolveCssVar('--bg-surface', '#faf9f5', el)
      const bgElevated = vlResolveCssVar('--bg-elevated', '#ffffff', el)
      const dividerHairline = vlResolveCssVar('--divider-hairline', '#e7e3da', el)
      const dividerStrong = vlResolveCssVar('--divider-strong', '#c8c2b6', el)
      const textPrimary = vlResolveCssVar('--text-primary', '#241f1c', el)
      const successText = vlResolveCssVar('--accent-success-text', success, el)
      const infoText = vlResolveCssVar('--accent-info-text', info, el)
      const dangerText = vlResolveCssVar('--accent-danger-text', danger, el)

      const toOffset = (valence: number, arousal: number): [number, number] => {
        const plotW = Math.max(1, w - Q_PAD * 2)
        const plotH = Math.max(1, h - Q_PAD * 2)
        return [
          Q_PAD + ((Math.max(-1, Math.min(1, valence)) + 1) * 0.5) * plotW,
          Q_PAD + ((1 - Math.max(-1, Math.min(1, arousal))) * 0.5) * plotH,
        ]
      }

      c2d.clearRect(0, 0, w, h)
      c2d.fillStyle = bgActivity
      c2d.fillRect(0, 0, w, h)

      const plotW = Math.max(1, w - Q_PAD * 2)
      const plotH = Math.max(1, h - Q_PAD * 2)
      const midX = Q_PAD + plotW * 0.5
      const midY = Q_PAD + plotH * 0.5
      const halfW = plotW * 0.5
      const halfH = plotH * 0.5

      const washAlpha = isDark ? 0.17 : 0.13
      const washR = Math.max(w, h) * 0.78
      const drawWash = (ox: number, oy: number, color: string) => {
        const grad = c2d.createRadialGradient(ox, oy, 0, ox, oy, washR)
        grad.addColorStop(0, colorWithAlpha(color, washAlpha))
        grad.addColorStop(0.48, colorWithAlpha(color, washAlpha * 0.32))
        grad.addColorStop(1, colorWithAlpha(color, 0))
        c2d.fillStyle = grad
        c2d.fillRect(0, 0, w, h)
      }
      drawWash(w, 0, palette.success)
      drawWash(w, h, palette.info)
      drawWash(0, 0, palette.danger)
      drawWash(0, h, palette.primary)

      c2d.save()
      c2d.strokeStyle = colorWithAlpha(dividerHairline, isDark ? 0.35 : 0.5)
      c2d.lineWidth = 0.75
      for (const frac of [0.5, 1.0]) {
        c2d.beginPath()
        c2d.ellipse(midX, midY, halfW * frac, halfH * frac, 0, 0, Math.PI * 2)
        c2d.stroke()
      }
      c2d.strokeStyle = colorWithAlpha(dividerStrong, isDark ? 0.45 : 0.42)
      c2d.lineWidth = 0.9
      c2d.beginPath()
      c2d.moveTo(Q_PAD, midY)
      c2d.lineTo(Q_PAD + plotW, midY)
      c2d.moveTo(midX, Q_PAD)
      c2d.lineTo(midX, Q_PAD + plotH)
      c2d.stroke()
      c2d.restore()

      const labels = ctx.props.labels ?? {}
      const drawCornerLabel = (
        text: string | undefined,
        x: number,
        y: number,
        align: CanvasTextAlign,
        color: string,
      ) => {
        if (!text) return
        c2d.save()
        c2d.font = `600 10.5px ${VL_CHART_FONT_FAMILY}`
        c2d.fillStyle = color
        c2d.textAlign = align
        c2d.textBaseline = 'top'
        c2d.fillText(text, x, y)
        c2d.restore()
      }
      drawCornerLabel(
        labels.topRight,
        Q_PAD + plotW - 4,
        Q_PAD + 3,
        'right',
        colorWithAlpha(successText, 0.72),
      )
      drawCornerLabel(
        labels.bottomRight,
        Q_PAD + plotW - 4,
        Q_PAD + plotH - 16,
        'right',
        colorWithAlpha(infoText, 0.72),
      )
      drawCornerLabel(
        labels.topLeft,
        Q_PAD + 4,
        Q_PAD + 3,
        'left',
        colorWithAlpha(dangerText, 0.72),
      )
      drawCornerLabel(
        labels.bottomLeft,
        Q_PAD + 4,
        Q_PAD + plotH - 16,
        'left',
        colorWithAlpha(textMuted, 0.82),
      )

      const computedMetrics = getMetrics()
      const overrideCentroid = ctx.props.overrideCentroid ?? null
      const hasOverride = overrideCentroid !== null
      const hasAnyData = !computedMetrics.isEmpty || hasOverride
      const effectiveValence = hasOverride ? overrideCentroid!.x : computedMetrics.valence
      const effectiveArousal = hasOverride ? overrideCentroid!.y : computedMetrics.arousal
      const effectiveSpread = Math.max(
        0,
        Math.min(1, ctx.props.overrideSpread ?? computedMetrics.spread),
      )
      const trajectoryNodes = ctx.props.trajectoryNodes ?? []
      const interactive = ctx.props.interactive ?? true

      if (interactive && !hasAnyData && trajectoryNodes.length === 0 && labels.emptyHint) {
        c2d.save()
        c2d.font = `500 11.5px ${VL_CHART_FONT_FAMILY}`
        c2d.fillStyle = colorWithAlpha(textMuted, 0.85)
        c2d.textAlign = 'center'
        c2d.textBaseline = 'middle'
        c2d.fillText(labels.emptyHint, midX, midY + 20, Math.max(60, w - 40))
        c2d.restore()
      }

      const drawStroke = (pts: readonly VlQuadrantPoint[], isActive = false) => {
        if (pts.length < 2) return
        const mid = pts[Math.floor(pts.length / 2)]!
        const strokeColor = vlQuadrantColor(mid.x, mid.y, palette)
        c2d.save()
        c2d.beginPath()
        const [fx, fy] = toOffset(pts[0]!.x, pts[0]!.y)
        c2d.moveTo(fx, fy)
        for (let i = 1; i < pts.length; i++) {
          const [ox, oy] = toOffset(pts[i]!.x, pts[i]!.y)
          c2d.lineTo(ox, oy)
        }
        c2d.lineCap = 'round'
        c2d.lineJoin = 'round'
        c2d.strokeStyle = colorWithAlpha(strokeColor, isActive ? 0.24 : 0.16)
        c2d.lineWidth = 9
        c2d.stroke()
        c2d.strokeStyle = colorWithAlpha(strokeColor, isActive ? 0.95 : 0.82)
        c2d.lineWidth = 2.4
        c2d.stroke()
        c2d.restore()
      }

      for (const s of ctx.props.strokes ?? []) drawStroke(s.points)
      const curActive = activeStroke.value
      if (curActive.length >= 2) {
        drawStroke(curActive, true)
      } else if (curActive.length === 1) {
        const pt = curActive[0]!
        const [ox, oy] = toOffset(pt.x, pt.y)
        const c = vlQuadrantColor(pt.x, pt.y, palette)
        c2d.beginPath()
        c2d.arc(ox, oy, 7, 0, Math.PI * 2)
        c2d.fillStyle = colorWithAlpha(c, 0.25)
        c2d.fill()
        c2d.beginPath()
        c2d.arc(ox, oy, 3.6, 0, Math.PI * 2)
        c2d.fillStyle = c
        c2d.fill()
      }

      for (const pt of ctx.props.points ?? []) {
        const [ox, oy] = toOffset(pt.x, pt.y)
        const c = vlQuadrantColor(pt.x, pt.y, palette)
        c2d.beginPath()
        c2d.arc(ox, oy, 7.5, 0, Math.PI * 2)
        c2d.fillStyle = colorWithAlpha(c, 0.18)
        c2d.fill()
        c2d.beginPath()
        c2d.arc(ox, oy, 4, 0, Math.PI * 2)
        c2d.fillStyle = c
        c2d.fill()
        c2d.strokeStyle = bgSurface
        c2d.lineWidth = 1.4
        c2d.stroke()
      }

      if (hasAnyData && trajectoryNodes.length === 0) {
        const [mx, my] = toOffset(effectiveValence, effectiveArousal)
        const accent = vlQuadrantColor(effectiveValence, effectiveArousal, palette)

        if (effectiveSpread > 0.02) {
          const rx = Math.max(12, effectiveSpread * halfW)
          const ry = Math.max(12, effectiveSpread * halfH)
          c2d.save()
          c2d.beginPath()
          c2d.ellipse(mx, my, rx, ry, 0, 0, Math.PI * 2)
          c2d.fillStyle = colorWithAlpha(accent, 0.11)
          c2d.fill()
          c2d.setLineDash([5, 4])
          c2d.strokeStyle = colorWithAlpha(accent, 0.65)
          c2d.lineWidth = 1.3
          c2d.stroke()
          c2d.restore()
        }

        const arm = 8
        c2d.save()
        c2d.strokeStyle = accent
        c2d.lineWidth = 1.8
        c2d.lineCap = 'round'
        c2d.beginPath()
        c2d.moveTo(mx - arm, my)
        c2d.lineTo(mx - 3.5, my)
        c2d.moveTo(mx + 3.5, my)
        c2d.lineTo(mx + arm, my)
        c2d.moveTo(mx, my - arm)
        c2d.lineTo(mx, my - 3.5)
        c2d.moveTo(mx, my + 3.5)
        c2d.lineTo(mx, my + arm)
        c2d.stroke()
        c2d.beginPath()
        c2d.arc(mx, my, 4.5, 0, Math.PI * 2)
        c2d.fillStyle = accent
        c2d.fill()
        c2d.strokeStyle = bgSurface
        c2d.lineWidth = 1.6
        c2d.stroke()
        c2d.restore()
      }

      if (trajectoryNodes.length > 0) {
        const offsets = trajectoryNodes.map((n) => toOffset(n.valence, n.arousal))
        for (let i = 0; i < offsets.length - 1; i++) {
          const a = offsets[i]!
          const b = offsets[i + 1]!
          const nodeB = trajectoryNodes[i + 1]!
          const c = nodeB.color ?? vlQuadrantColor(nodeB.valence, nodeB.arousal, palette)
          drawDashedArrow(c2d, a[0], a[1], b[0], b[1], c)
        }
        for (let i = 0; i < trajectoryNodes.length; i++) {
          const node = trajectoryNodes[i]!
          const [ox, oy] = offsets[i]!
          const c = node.color ?? vlQuadrantColor(node.valence, node.arousal, palette)
          const nodeSpread = node.spread ?? 0
          if (nodeSpread > 0.03) {
            const r = Math.max(9, nodeSpread * Math.min(halfW, halfH) * 0.55)
            c2d.beginPath()
            c2d.arc(ox, oy, r, 0, Math.PI * 2)
            c2d.fillStyle = colorWithAlpha(c, 0.14)
            c2d.fill()
          }
          c2d.beginPath()
          c2d.arc(ox, oy, 7, 0, Math.PI * 2)
          c2d.fillStyle = c
          c2d.fill()
          c2d.strokeStyle = bgSurface
          c2d.lineWidth = 1.6
          c2d.stroke()
          c2d.save()
          c2d.font = `700 9px ${VL_CHART_FONT_FAMILY}`
          c2d.fillStyle = bgSurface
          c2d.textAlign = 'center'
          c2d.textBaseline = 'middle'
          c2d.fillText(String(i + 1), ox, oy + 0.5)
          c2d.restore()
          if (node.label) {
            c2d.save()
            c2d.font = `600 10px ${VL_CHART_FONT_FAMILY}`
            const tw = c2d.measureText(node.label).width
            const th = 12
            const lx = Math.max(Q_PAD + 2, Math.min(w - Q_PAD - tw - 2, ox - tw / 2))
            const ly = Math.max(Q_PAD + 2, Math.min(h - Q_PAD - 14, oy - 19))
            c2d.fillStyle = colorWithAlpha(bgElevated, 0.88)
            c2d.fillRect(lx - 4, ly - 1, tw + 8, th + 2)
            c2d.fillStyle = textPrimary
            c2d.textAlign = 'left'
            c2d.textBaseline = 'top'
            c2d.fillText(node.label, lx, ly)
            c2d.restore()
          }
        }
      }
    }

    ctx.watch(
      () => ctx.props.height ?? 220,
      (h) => {
        canvasH.value = h
      },
    )

    ctx.watch(
      () => {
        const m = getMetrics()
        return `${m.valence.toFixed(4)}|${m.arousal.toFixed(4)}|${m.spread.toFixed(4)}|${m.sampleCount}`
      },
      () => {
        ctx.emit('metrics-change', getMetrics())
      },
      { immediate: true },
    )

    ctx.watch(
      () =>
        `${canvasW.value}|${canvasH.value}|${(ctx.props.points ?? []).length}|${(ctx.props.strokes ?? []).length}|${activeStroke.value.length}|${(ctx.props.trajectoryNodes ?? []).length}|${resolvedThemeSignal.value}|${accentSchemeSignal.value}|${surfaceModeSignal.value}`,
      () => {
        Promise.resolve().then(paint)
      },
    )

    ctx.onMount(() => {
      const el = hostEl.current
      let ro: ResizeObserver | null = null
      if (el) {
        if (el.clientWidth > 0) canvasW.value = el.clientWidth
        if (el.clientHeight > 0) canvasH.value = el.clientHeight
        if (typeof ResizeObserver !== 'undefined') {
          ro = new ResizeObserver((entries) => {
            const entry = entries[0]
            if (entry && entry.contentRect.width > 0 && entry.contentRect.height > 0) {
              canvasW.value = entry.contentRect.width
              canvasH.value = entry.contentRect.height
            }
          })
          ro.observe(el)
        }
      }
      paint()
      return () => ro?.disconnect()
    })

    const getLocalPos = (e: PointerEvent) => {
      const rect = hostEl.current?.getBoundingClientRect()
      if (!rect) return null
      return { x: e.clientX - rect.left, y: e.clientY - rect.top }
    }

    return () => {
      const interactive = ctx.props.interactive ?? true
      const height = ctx.props.height ?? 220
      const borderRadius = ctx.props.borderRadius ?? 0

      return (
        <div
          ref={hostEl}
          class={cx(
            'vl-quadrant-canvas',
            interactive && 'is-interactive',
            ctx.props.showBorder && 'has-border',
            ctx.props.className,
          )}
          style={{
            height: `${height}px`,
            borderRadius: borderRadius > 0 ? `${borderRadius}px` : undefined,
          }}
          data-no-drawer-gesture="true"
          data-no-header-drag="true"
          data-no-sheet-drag="true"
          onPointerDown={(ev: PointerEvent) => {
            const e = rawEvent<PointerEvent>(ev)
            if (!interactive || activePointerId !== null) return
            if (e.pointerType === 'mouse' && e.button !== 0) return
            const local = getLocalPos(e)
            if (!local) return
            activePointerId = e.pointerId
            hostEl.current?.setPointerCapture?.(e.pointerId)
            lastLocalPos = local
            totalPixelTravel = 0
            activeStroke.value = [localToCoord(local.x, local.y)]
          }}
          onPointerMove={(ev: PointerEvent) => {
            const e = rawEvent<PointerEvent>(ev)
            if (
              !interactive ||
              e.pointerId !== activePointerId ||
              activeStroke.peek().length === 0
            ) {
              return
            }
            const local = getLocalPos(e)
            if (!local) return
            if (lastLocalPos) {
              const delta = Math.hypot(local.x - lastLocalPos.x, local.y - lastLocalPos.y)
              if (delta < 2.5) return
              totalPixelTravel += delta
            }
            lastLocalPos = local
            activeStroke.value = [...activeStroke.peek(), localToCoord(local.x, local.y)]
          }}
          onPointerUp={(ev: PointerEvent) => {
            const e = rawEvent<PointerEvent>(ev)
            if (!interactive || e.pointerId !== activePointerId) return
            activePointerId = null
            const captured = [...activeStroke.peek()]
            const wasTap = totalPixelTravel < TAP_THRESHOLD_PX || captured.length <= 2
            const local = getLocalPos(e)
            activeStroke.value = []
            lastLocalPos = null
            totalPixelTravel = 0
            if (captured.length === 0) return
            if (wasTap) {
              ctx.emit('point-added', captured[0]!)
            } else {
              if (local) {
                const endPt = localToCoord(local.x, local.y)
                if (quadrantDistance(captured[captured.length - 1]!, endPt) > 0.005) {
                  captured.push(endPt)
                }
              }
              ctx.emit('stroke-added', { points: captured })
            }
          }}
          onPointerCancel={(ev: PointerEvent) => {
            const e = rawEvent<PointerEvent>(ev)
            if (e.pointerId !== activePointerId) return
            activePointerId = null
            activeStroke.value = []
            lastLocalPos = null
            totalPixelTravel = 0
          }}
        >
          <canvas
            ref={canvasEl}
            class="vl-quadrant-canvas-el"
            style={{ width: `${canvasW.value}px`, height: `${canvasH.value}px` }}
          />
        </div>
      )
    }
  },
})
