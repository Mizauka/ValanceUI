import { defineVlComponent, VlProp } from '../../kernel/component'
import { signal } from '../../kernel/signal'
import { cx, domRef, rawEvent, vl, VlFragment } from '../../kernel/vnode'
import { getVlMessages } from '../../stores/localeStore'
import { VlIcon } from '../icons/VlIcon'

export interface ChartPoint {
  x: number
  y: number
  ciLow?: number
  ciHigh?: number
  yLow?: number
  yHigh?: number
}

export interface ChartMarkerPoint {
  x: number
  y: number
  label?: string
  color?: string
}

export interface ChartSeriesInput {
  key?: string
  id?: string
  name?: string
  label?: string
  unit?: string
  color?: string
  points: ChartPoint[]
  baselinePoints?: ChartPoint[]
  markers?: ChartMarkerPoint[]
  areaFill?: boolean
  fill?: boolean
  dashed?: boolean
  hidden?: boolean
}

export interface ChartReferenceLine {
  x?: number
  y?: number
  label?: string
  tone?: 'primary' | 'secondary' | 'neutral'
  color?: string
}

export interface VlLineChartProps {
  series: ChartSeriesInput[]
  title?: string
  height?: number
  showScrubber?: boolean
  showLegend?: boolean
  xFormatter?: (x: number) => string
  yFormatter?: (y: number) => string
  referenceLines?: ChartReferenceLine[]
  markers?: ChartMarkerPoint[]
  emptyText?: string
  onHover?: (payload: { x: number | null }) => void
  className?: string
}

const DEFAULT_VARS = [
  'var(--chart-series-1)',
  'var(--chart-series-2)',
  'var(--chart-series-3)',
  'var(--chart-series-4)',
  'var(--chart-series-5)',
  'var(--chart-series-6)',
]

const PAD = { top: 24, right: 16, bottom: 28, left: 46 }

let chartAutoId = 0

function interpolateSeriesAt(pts: ChartPoint[], x: number): ChartPoint | null {
  if (!pts.length) return null
  if (x <= pts[0]!.x) return pts[0]!
  if (x >= pts[pts.length - 1]!.x) return pts[pts.length - 1]!
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!
    const b = pts[i + 1]!
    if (x >= a.x && x <= b.x) {
      const t = (x - a.x) / Math.max(1e-9, b.x - a.x)
      const aLo = a.ciLow ?? a.yLow
      const bLo = b.ciLow ?? b.yLow
      const aHi = a.ciHigh ?? a.yHigh
      const bHi = b.ciHigh ?? b.yHigh
      return {
        x,
        y: a.y + (b.y - a.y) * t,
        ciLow: aLo !== undefined && bLo !== undefined ? aLo + (bLo - aLo) * t : undefined,
        ciHigh: aHi !== undefined && bHi !== undefined ? aHi + (bHi - aHi) * t : undefined,
      }
    }
  }
  return null
}

function computeFullBounds(series: ChartSeriesInput[]): { xMin: number; xMax: number } {
  let xMin = Infinity
  let xMax = -Infinity
  for (const s of series) {
    for (const p of s.points) {
      if (p.x < xMin) xMin = p.x
      if (p.x > xMax) xMax = p.x
    }
  }
  if (!Number.isFinite(xMin) || !Number.isFinite(xMax)) return { xMin: 0, xMax: 24 }
  if (xMin === xMax) return { xMin: xMin - 1, xMax: xMax + 1 }
  return { xMin, xMax }
}

export const VlLineChart = defineVlComponent<VlLineChartProps>({
  name: 'VlLineChart',
  props: {
    series: VlProp.def<ChartSeriesInput[]>(() => []),
    title: VlProp.optional<string>(),
    height: 270,
    showScrubber: true,
    showLegend: true,
    xFormatter: VlProp.optional<(x: number) => string>(),
    yFormatter: VlProp.optional<(y: number) => string>(),
    referenceLines: VlProp.def<ChartReferenceLine[]>(() => []),
    markers: VlProp.def<ChartMarkerPoint[]>(() => []),
    emptyText: VlProp.optional<string>(),
    className: '',
  },
  emits: ['hover'],
  setup(ctx) {
    const clipUid = `vl-chart-${++chartAutoId}`
    const stageEl = domRef<HTMLDivElement>()
    const scrubberEl = domRef<HTMLDivElement>()

    const initBounds = computeFullBounds(ctx.props.series ?? [])
    const widthPx = signal(640)
    const hiddenKeys = signal<string[]>([])
    const hoverDomainX = signal<number | null>(null)
    const isPanning = signal(false)
    const viewMin = signal(initBounds.xMin)
    const viewMax = signal(initBounds.xMax)

    let panStartClientX = 0
    let panStartMin = 0
    let panStartMax = 24
    let scrubMode: 'none' | 'pan' | 'left' | 'right' = 'none'
    let scrubStartX = 0
    let scrubStartMin = 0
    let scrubStartMax = 24

    ctx.watch(
      () => {
        const b = computeFullBounds(ctx.props.series ?? [])
        return `${b.xMin}|${b.xMax}`
      },
      () => {
        const b = computeFullBounds(ctx.props.series ?? [])
        viewMin.value = b.xMin
        viewMax.value = b.xMax
      },
    )

    function onScrubMove(e: PointerEvent) {
      if (scrubMode === 'none' || !scrubberEl.current) return
      const fullBounds = computeFullBounds(ctx.props.series ?? [])
      const fullSpan = Math.max(1e-6, fullBounds.xMax - fullBounds.xMin)
      const w = Math.max(1, scrubberEl.current.getBoundingClientRect().width)
      const deltaDomain = ((e.clientX - scrubStartX) / w) * fullSpan
      const minSpan = fullSpan * 0.08
      if (scrubMode === 'pan') {
        const span = scrubStartMax - scrubStartMin
        const clamped = Math.max(
          fullBounds.xMin - scrubStartMin,
          Math.min(fullBounds.xMax - scrubStartMax, deltaDomain),
        )
        viewMin.value = scrubStartMin + clamped
        viewMax.value = scrubStartMin + span + clamped
      } else if (scrubMode === 'left') {
        viewMin.value = Math.max(
          fullBounds.xMin,
          Math.min(scrubStartMax - minSpan, scrubStartMin + deltaDomain),
        )
      } else {
        viewMax.value = Math.min(
          fullBounds.xMax,
          Math.max(scrubStartMin + minSpan, scrubStartMax + deltaDomain),
        )
      }
    }

    function stopScrub() {
      scrubMode = 'none'
      if (typeof window !== 'undefined') {
        window.removeEventListener('pointermove', onScrubMove)
        window.removeEventListener('pointerup', stopScrub)
      }
    }

    function startScrub(mode: 'pan' | 'left' | 'right', ev: PointerEvent) {
      const e = rawEvent<PointerEvent>(ev)
      e.stopPropagation()
      scrubMode = mode
      scrubStartX = e.clientX
      scrubStartMin = viewMin.peek()
      scrubStartMax = viewMax.peek()
      if (typeof window !== 'undefined') {
        window.addEventListener('pointermove', onScrubMove)
        window.addEventListener('pointerup', stopScrub)
      }
    }

    ctx.onMount(() => {
      const el = stageEl.current
      if (el) {
        widthPx.value = Math.max(260, el.clientWidth || 640)
        let ro: ResizeObserver | null = null
        if (typeof ResizeObserver !== 'undefined') {
          ro = new ResizeObserver((entries) => {
            const w = entries[0]?.contentRect.width
            if (w && w > 80) widthPx.value = Math.round(w)
          })
          ro.observe(el)
        }
        return () => {
          stopScrub()
          ro?.disconnect()
        }
      }
      return stopScrub
    })

    function toggleSeries(key: string) {
      const prev = hiddenKeys.peek()
      hiddenKeys.value = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    }

    return () => {
      const messages = getVlMessages()
      const series = ctx.props.series ?? []
      const height = ctx.props.height ?? 270
      const referenceLines = ctx.props.referenceLines ?? []
      const markers = ctx.props.markers ?? []
      const fullBounds = computeFullBounds(series)
      const curViewMin = viewMin.value
      const curViewMax = viewMax.value
      const curWidthPx = widthPx.value
      const curHidden = hiddenKeys.value

      const visibleSeries = series.map((s, idx) => {
        const key = s.key ?? s.id ?? `s-${idx}`
        const name = s.name ?? s.label ?? key
        return {
          ...s,
          resolvedKey: key,
          resolvedName: name,
          resolvedColor: s.color || DEFAULT_VARS[idx % DEFAULT_VARS.length]!,
          isHidden: Boolean(s.hidden) || curHidden.includes(key),
          resolvedAreaFill: s.areaFill !== undefined ? s.areaFill : (s.fill ?? true),
        }
      })

      const yBounds = (() => {
        let maxVal = -Infinity
        let minVal = 0
        for (const s of visibleSeries) {
          if (s.isHidden) continue
          for (const p of s.points) {
            if (p.x < curViewMin || p.x > curViewMax) continue
            const hi = p.ciHigh ?? p.yHigh ?? p.y
            const lo = p.ciLow ?? p.yLow ?? p.y
            if (hi > maxVal) maxVal = hi
            if (lo < minVal) minVal = lo
          }
        }
        for (const rl of referenceLines) {
          if (rl.y !== undefined && rl.y > maxVal) maxVal = rl.y
        }
        if (!Number.isFinite(maxVal) || maxVal <= minVal) return { yMin: 0, yMax: 100 }
        const padTop = (maxVal - minVal) * 0.14
        return { yMin: minVal, yMax: maxVal + Math.max(padTop, 1) }
      })()

      const plotW = Math.max(120, curWidthPx - PAD.left - PAD.right)
      const plotH = Math.max(100, height - PAD.top - PAD.bottom)

      const mapX = (x: number) => {
        const span = Math.max(1e-6, curViewMax - curViewMin)
        return PAD.left + ((x - curViewMin) / span) * plotW
      }

      const mapY = (y: number) => {
        const span = Math.max(1e-6, yBounds.yMax - yBounds.yMin)
        return PAD.top + plotH - ((y - yBounds.yMin) / span) * plotH
      }

      const unmapX = (px: number) => {
        const ratio = (px - PAD.left) / Math.max(1, plotW)
        return curViewMin + ratio * (curViewMax - curViewMin)
      }

      const formatX = (x: number) => {
        if (ctx.props.xFormatter) return ctx.props.xFormatter(x)
        return Number.isInteger(x) ? `${x}h` : `${x.toFixed(1)}h`
      }

      const formatY = (y: number) => {
        if (ctx.props.yFormatter) return ctx.props.yFormatter(y)
        if (Math.abs(y) >= 1000) return `${(y / 1000).toFixed(1)}k`
        return Number.isInteger(y) ? String(y) : y.toFixed(1)
      }

      const yTicks = Array.from({ length: 5 }, (_, i) => {
        const val = yBounds.yMin + ((yBounds.yMax - yBounds.yMin) * i) / 4
        return { val, y: mapY(val), label: formatY(val) }
      })

      const xTickCount = curWidthPx < 420 ? 4 : 6
      const xTicks = Array.from({ length: xTickCount + 1 }, (_, i) => {
        const val = curViewMin + ((curViewMax - curViewMin) * i) / xTickCount
        return { val, x: mapX(val), label: formatX(val) }
      })

      const buildLinePath = (pts: ChartPoint[]): string =>
        pts
          .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${mapX(p.x).toFixed(2)},${mapY(p.y).toFixed(2)}`)
          .join(' ')

      const buildAreaPath = (pts: ChartPoint[]): string => {
        if (pts.length < 2) return ''
        const baseY = mapY(yBounds.yMin)
        const top = buildLinePath(pts)
        const lastX = mapX(pts[pts.length - 1]!.x).toFixed(2)
        const firstX = mapX(pts[0]!.x).toFixed(2)
        return `${top} L ${lastX},${baseY.toFixed(2)} L ${firstX},${baseY.toFixed(2)} Z`
      }

      const buildBandPath = (pts: ChartPoint[]): string => {
        const bandPts = pts.filter(
          (p) => (p.ciLow ?? p.yLow) !== undefined && (p.ciHigh ?? p.yHigh) !== undefined,
        )
        if (bandPts.length < 2) return ''
        const hi = bandPts
          .map(
            (p, i) =>
              `${i === 0 ? 'M' : 'L'} ${mapX(p.x).toFixed(2)},${mapY((p.ciHigh ?? p.yHigh)!).toFixed(2)}`,
          )
          .join(' ')
        const lo = [...bandPts]
          .reverse()
          .map((p) => `L ${mapX(p.x).toFixed(2)},${mapY((p.ciLow ?? p.yLow)!).toFixed(2)}`)
          .join(' ')
        return `${hi} ${lo} Z`
      }

      const curHoverX = hoverDomainX.value
      const activeReadoutX = curHoverX !== null ? curHoverX : curViewMax
      const hoverScreenX = curHoverX !== null ? mapX(curHoverX) : null

      const telemetryItems = visibleSeries
        .filter((s) => !s.isHidden && s.points.length > 0)
        .map((s) => {
          const sample = interpolateSeriesAt(s.points, activeReadoutX)
          return {
            key: s.resolvedKey,
            name: s.resolvedName,
            unit: s.unit ?? '',
            color: s.resolvedColor,
            val: sample?.y ?? 0,
            yPx: sample ? mapY(sample.y) : PAD.top,
          }
        })

      const scrubberPreviewPath = (() => {
        const first = visibleSeries.find((s) => !s.isHidden && s.points.length > 1)
        if (!first) return ''
        const spanX = Math.max(1e-6, fullBounds.xMax - fullBounds.xMin)
        let yMax = 1
        for (const p of first.points) if (p.y > yMax) yMax = p.y
        const w = Math.max(100, curWidthPx - 24)
        return first.points
          .map((p, idx) => {
            const px = ((p.x - fullBounds.xMin) / spanX) * w
            const py = 20 - (p.y / yMax) * 16
            return `${idx === 0 ? 'M' : 'L'} ${px.toFixed(1)},${py.toFixed(1)}`
          })
          .join(' ')
      })()

      const fullSpan = Math.max(1e-6, fullBounds.xMax - fullBounds.xMin)
      const scrubLeft = ((curViewMin - fullBounds.xMin) / fullSpan) * 100
      const scrubWidth = ((curViewMax - curViewMin) / fullSpan) * 100
      const scrubberStyle = {
        left: `${Math.max(0, Math.min(100, scrubLeft))}%`,
        width: `${Math.max(4, Math.min(100 - scrubLeft, scrubWidth))}%`,
      }

      const hasData = series.some((s) => s.points.length > 0)

      return (
        <section class={cx('vl-chart-root shape-rect', ctx.props.className)}>
          <div class="vl-chart-bar">
            <div class="vl-chart-head-left">
              {ctx.props.title ? <span class="vl-chart-title">{ctx.props.title}</span> : null}
              <span class="vl-chart-xpill shape-pill">
                <VlIcon name="curve" size={11} />
                <span>{formatX(activeReadoutX)}</span>
              </span>
            </div>

            <div class="vl-chart-telemetry">
              {telemetryItems.map((item) => (
                <span key={item.key} class="vl-tele-item">
                  <span class="vl-tele-dot shape-circle" style={{ backgroundColor: item.color }} />
                  <span class="vl-tele-name">{item.name}</span>
                  <strong class="vl-tele-val">{formatY(item.val)}</strong>
                  {item.unit ? <span class="vl-tele-unit">{item.unit}</span> : null}
                </span>
              ))}
            </div>
          </div>

          <div
            ref={stageEl}
            class={cx('vl-chart-stage', isPanning.value && 'panning')}
            data-chart-interactive=""
            onPointerDown={(ev: PointerEvent) => {
              const e = rawEvent<PointerEvent>(ev)
              isPanning.value = true
              panStartClientX = e.clientX
              panStartMin = viewMin.peek()
              panStartMax = viewMax.peek()
              stageEl.current?.setPointerCapture?.(e.pointerId)
            }}
            onPointerMove={(ev: PointerEvent) => {
              if (!stageEl.current) return
              const e = rawEvent<PointerEvent>(ev)
              const rect = stageEl.current.getBoundingClientRect()
              const localX = Math.max(PAD.left, Math.min(PAD.left + plotW, e.clientX - rect.left))
              if (isPanning.peek()) {
                const dxPx = e.clientX - panStartClientX
                const span = panStartMax - panStartMin
                const deltaDomain = -(dxPx / Math.max(1, plotW)) * span
                const clampedDelta = Math.max(
                  fullBounds.xMin - panStartMin,
                  Math.min(fullBounds.xMax - panStartMax, deltaDomain),
                )
                viewMin.value = panStartMin + clampedDelta
                viewMax.value = panStartMax + clampedDelta
              } else {
                const xVal = unmapX(localX)
                hoverDomainX.value = xVal
                ctx.emit('hover', { x: xVal })
              }
            }}
            onPointerUp={() => {
              isPanning.value = false
            }}
            onPointerCancel={() => {
              isPanning.value = false
            }}
            onPointerLeave={() => {
              isPanning.value = false
              hoverDomainX.value = null
              ctx.emit('hover', { x: null })
            }}
            onWheel={(ev: WheelEvent) => {
              const e = rawEvent<WheelEvent>(ev)
              e.preventDefault()
              const curMin = viewMin.peek()
              const curMax = viewMax.peek()
              const span = curMax - curMin
              const factor = e.deltaY > 0 ? 1.15 : 0.87
              const nextSpan = Math.max(fullSpan * 0.08, Math.min(fullSpan, span * factor))
              const anchor = hoverDomainX.peek() ?? (curMin + curMax) / 2
              const ratio = (anchor - curMin) / Math.max(1e-6, span)
              let nextMin = anchor - ratio * nextSpan
              let nextMax = nextMin + nextSpan
              if (nextMin < fullBounds.xMin) {
                nextMin = fullBounds.xMin
                nextMax = Math.min(fullBounds.xMax, nextMin + nextSpan)
              }
              if (nextMax > fullBounds.xMax) {
                nextMax = fullBounds.xMax
                nextMin = Math.max(fullBounds.xMin, nextMax - nextSpan)
              }
              viewMin.value = nextMin
              viewMax.value = nextMax
            }}
            onDblclick={() => {
              viewMin.value = fullBounds.xMin
              viewMax.value = fullBounds.xMax
            }}
          >
            {hasData ? (
              <svg
                class="vl-chart-svg"
                width={curWidthPx}
                height={height}
                viewBox={`0 0 ${curWidthPx} ${height}`}
              >
                <defs>
                  <clipPath id={clipUid}>
                    <rect x={PAD.left} y={PAD.top - 4} width={plotW} height={plotH + 8} />
                  </clipPath>
                </defs>

                <g>
                  {yTicks.map((t) => (
                    <g key={t.val}>
                      <line
                        x1={PAD.left}
                        x2={PAD.left + plotW}
                        y1={t.y}
                        y2={t.y}
                        class={t.val === 0 ? 'vl-axis-base' : 'vl-axis-grid'}
                      />
                      <text x={PAD.left - 8} y={t.y + 3.5} textAnchor="end" class="vl-axis-text">
                        {t.label}
                      </text>
                    </g>
                  ))}
                </g>

                <g>
                  {xTicks.map((xt, idx) => (
                    <g key={idx}>
                      <line
                        x1={xt.x}
                        x2={xt.x}
                        y1={PAD.top + plotH}
                        y2={PAD.top + plotH + 4}
                        class="vl-axis-tick"
                      />
                      <text
                        x={xt.x}
                        y={PAD.top + plotH + 17}
                        textAnchor="middle"
                        class="vl-axis-text"
                      >
                        {xt.label}
                      </text>
                    </g>
                  ))}
                </g>

                <g clipPath={`url(#${clipUid})`}>
                  {referenceLines.map((refLine, rIdx) => (
                    <g key={rIdx}>
                      {refLine.x !== undefined ? (
                        <line
                          x1={mapX(refLine.x)}
                          x2={mapX(refLine.x)}
                          y1={PAD.top}
                          y2={PAD.top + plotH}
                          class="vl-ref-line"
                          style={refLine.color ? { stroke: refLine.color } : undefined}
                        />
                      ) : null}
                      {refLine.y !== undefined ? (
                        <VlFragment>
                          <line
                            x1={PAD.left}
                            x2={PAD.left + plotW}
                            y1={mapY(refLine.y)}
                            y2={mapY(refLine.y)}
                            class="vl-ref-line"
                            style={refLine.color ? { stroke: refLine.color } : undefined}
                          />
                          {refLine.label ? (
                            <text
                              x={PAD.left + plotW - 4}
                              y={mapY(refLine.y) - 4}
                              textAnchor="end"
                              fontSize={10}
                              fontWeight={700}
                              fill={refLine.color ?? 'var(--accent-secondary-text)'}
                            >
                              {refLine.label}
                            </text>
                          ) : null}
                        </VlFragment>
                      ) : null}
                    </g>
                  ))}

                  {visibleSeries.map((s) => {
                    if (s.isHidden) return null
                    const hasBand = s.points.some(
                      (p) =>
                        (p.ciLow ?? p.yLow) !== undefined && (p.ciHigh ?? p.yHigh) !== undefined,
                    )
                    return (
                      <g key={s.resolvedKey}>
                        {s.resolvedAreaFill ? (
                          <path
                            d={buildAreaPath(s.points)}
                            fill={s.resolvedColor}
                            fillOpacity={0.09}
                          />
                        ) : null}
                        {hasBand ? (
                          <path
                            d={buildBandPath(s.points)}
                            fill={s.resolvedColor}
                            fillOpacity={0.16}
                          />
                        ) : null}
                        {s.baselinePoints && s.baselinePoints.length > 0 ? (
                          <path
                            d={buildLinePath(s.baselinePoints)}
                            fill="none"
                            stroke={s.resolvedColor}
                            strokeWidth={1.4}
                            strokeDasharray="5 4"
                            strokeOpacity={0.58}
                          />
                        ) : null}
                        <path
                          d={buildLinePath(s.points)}
                          fill="none"
                          stroke={s.resolvedColor}
                          strokeWidth={2.4}
                          strokeDasharray={s.dashed ? '5 4' : undefined}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {(s.markers ?? []).map((mk, mIdx) => (
                          <circle
                            key={mIdx}
                            cx={mapX(mk.x)}
                            cy={mapY(mk.y)}
                            r={4.2}
                            fill="var(--bg-base)"
                            stroke={mk.color ?? s.resolvedColor}
                            strokeWidth={2.2}
                          >
                            <title>{mk.label ?? `${s.resolvedName}: ${formatY(mk.y)}`}</title>
                          </circle>
                        ))}
                      </g>
                    )
                  })}

                  {markers.map((mk, mIdx) => (
                    <circle
                      key={`top-mk-${mIdx}`}
                      cx={mapX(mk.x)}
                      cy={mapY(mk.y)}
                      r={4.2}
                      fill="var(--bg-base)"
                      stroke={mk.color ?? 'var(--accent-secondary)'}
                      strokeWidth={2.2}
                    >
                      {mk.label ? <title>{mk.label}</title> : null}
                    </circle>
                  ))}

                  {hoverScreenX !== null ? (
                    <g>
                      <line
                        x1={hoverScreenX}
                        x2={hoverScreenX}
                        y1={PAD.top}
                        y2={PAD.top + plotH}
                        class="vl-crosshair"
                      />
                      {telemetryItems.map((item) => (
                        <circle
                          key={item.key}
                          cx={hoverScreenX}
                          cy={item.yPx}
                          r={4.2}
                          fill={item.color}
                          stroke="var(--bg-base)"
                          strokeWidth={2}
                        />
                      ))}
                    </g>
                  ) : null}
                </g>
              </svg>
            ) : (
              <div class="vl-chart-empty">
                {ctx.props.emptyText ?? messages.lineChart.emptyText}
              </div>
            )}
          </div>

          {(ctx.props.showScrubber ?? true) && series.some((s) => s.points.length > 1) ? (
            <div ref={scrubberEl} class="vl-scrubber shape-rect">
              <svg
                class="vl-scrubber-svg"
                preserveAspectRatio="none"
                viewBox={`0 0 ${Math.max(100, curWidthPx - 24)} 22`}
              >
                <path
                  d={scrubberPreviewPath}
                  fill="none"
                  stroke="var(--text-muted)"
                  strokeOpacity={0.48}
                  strokeWidth={1.3}
                />
              </svg>
              <div
                class="vl-scrubber-win shape-rect"
                style={scrubberStyle}
                onPointerDown={(ev: PointerEvent) => startScrub('pan', ev)}
              >
                <span
                  class="vl-scrub-handle left"
                  onPointerDown={(ev: PointerEvent) => startScrub('left', ev)}
                />
                <span
                  class="vl-scrub-handle right"
                  onPointerDown={(ev: PointerEvent) => startScrub('right', ev)}
                />
              </div>
            </div>
          ) : null}

          {(ctx.props.showLegend ?? true) && series.length > 0 ? (
            <div class="vl-chart-legend">
              {visibleSeries.map((s) => (
                <button
                  key={s.resolvedKey}
                  type="button"
                  class={cx('vl-legend-pill shape-pill', s.isHidden && 'muted')}
                  onClick={() => toggleSeries(s.resolvedKey)}
                >
                  <span
                    class="vl-legend-dot shape-circle"
                    style={{ backgroundColor: s.resolvedColor }}
                  />
                  <span>{s.resolvedName}</span>
                  {s.unit ? <span class="vl-legend-unit">{s.unit}</span> : null}
                </button>
              ))}
              <span class="vl-legend-tip">{messages.lineChart.legendTip}</span>
            </div>
          ) : null}
        </section>
      )
    }
  },
})
