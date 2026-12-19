import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react'
import { VlIcon } from '../icons/VlIcon'
import { useLocale } from '../../hooks/useLocale'

export interface ChartPoint {
  x: number
  y: number
  ciLow?: number
  ciHigh?: number
  /** Aliases for `ciLow` / `ciHigh` */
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

export function VlLineChart({
  series,
  title,
  height = 270,
  showScrubber = true,
  showLegend = true,
  xFormatter,
  yFormatter,
  referenceLines = [],
  markers = [],
  emptyText,
  onHover,
  className = '',
}: VlLineChartProps) {
  const { messages } = useLocale()
  const rawUid = useId()
  const clipUid = `vl-chart-${rawUid.replace(/[^a-zA-Z0-9_-]/g, '')}`

  const stageRef = useRef<HTMLDivElement | null>(null)
  const scrubberRef = useRef<HTMLDivElement | null>(null)
  const [widthPx, setWidthPx] = useState(640)
  const [hiddenKeys, setHiddenKeys] = useState<Set<string>>(() => new Set())
  const [hoverDomainX, setHoverDomainX] = useState<number | null>(null)
  const [isPanning, setIsPanning] = useState(false)

  const panStartClientXRef = useRef(0)
  const panStartMinRef = useRef(0)
  const panStartMaxRef = useRef(24)

  const fullBounds = useMemo(() => {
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
  }, [series])

  const [viewMin, setViewMin] = useState(fullBounds.xMin)
  const [viewMax, setViewMax] = useState(fullBounds.xMax)

  useEffect(() => {
    setViewMin(fullBounds.xMin)
    setViewMax(fullBounds.xMax)
  }, [fullBounds.xMin, fullBounds.xMax])

  const visibleSeries = useMemo(
    () =>
      series.map((s, idx) => {
        const key = s.key ?? s.id ?? `s-${idx}`
        const name = s.name ?? s.label ?? key
        return {
          ...s,
          resolvedKey: key,
          resolvedName: name,
          resolvedColor: s.color || DEFAULT_VARS[idx % DEFAULT_VARS.length]!,
          isHidden: Boolean(s.hidden) || hiddenKeys.has(key),
          resolvedAreaFill: s.areaFill !== undefined ? s.areaFill : (s.fill ?? true),
        }
      }),
    [series, hiddenKeys],
  )

  const yBounds = useMemo(() => {
    let maxVal = -Infinity
    let minVal = 0
    for (const s of visibleSeries) {
      if (s.isHidden) continue
      for (const p of s.points) {
        if (p.x < viewMin || p.x > viewMax) continue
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
  }, [visibleSeries, viewMin, viewMax, referenceLines])

  const plotW = Math.max(120, widthPx - PAD.left - PAD.right)
  const plotH = Math.max(100, height - PAD.top - PAD.bottom)

  const mapX = useCallback(
    (x: number) => {
      const span = Math.max(1e-6, viewMax - viewMin)
      return PAD.left + ((x - viewMin) / span) * plotW
    },
    [viewMin, viewMax, plotW],
  )

  const mapY = useCallback(
    (y: number) => {
      const span = Math.max(1e-6, yBounds.yMax - yBounds.yMin)
      return PAD.top + plotH - ((y - yBounds.yMin) / span) * plotH
    },
    [yBounds.yMax, yBounds.yMin, plotH],
  )

  const unmapX = useCallback(
    (px: number) => {
      const ratio = (px - PAD.left) / Math.max(1, plotW)
      return viewMin + ratio * (viewMax - viewMin)
    },
    [plotW, viewMin, viewMax],
  )

  const formatX = useCallback(
    (x: number) => {
      if (xFormatter) return xFormatter(x)
      return Number.isInteger(x) ? `${x}h` : `${x.toFixed(1)}h`
    },
    [xFormatter],
  )

  const formatY = useCallback(
    (y: number) => {
      if (yFormatter) return yFormatter(y)
      if (Math.abs(y) >= 1000) return `${(y / 1000).toFixed(1)}k`
      return Number.isInteger(y) ? String(y) : y.toFixed(1)
    },
    [yFormatter],
  )

  const yTicks = useMemo(() => {
    const count = 4
    const list: Array<{ val: number; y: number; label: string }> = []
    for (let i = 0; i <= count; i++) {
      const val = yBounds.yMin + ((yBounds.yMax - yBounds.yMin) * i) / count
      list.push({ val, y: mapY(val), label: formatY(val) })
    }
    return list
  }, [yBounds, mapY, formatY])

  const xTicks = useMemo(() => {
    const count = widthPx < 420 ? 4 : 6
    const list: Array<{ val: number; x: number; label: string }> = []
    for (let i = 0; i <= count; i++) {
      const val = viewMin + ((viewMax - viewMin) * i) / count
      list.push({ val, x: mapX(val), label: formatX(val) })
    }
    return list
  }, [widthPx, viewMin, viewMax, mapX, formatX])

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

  const activeReadoutX = hoverDomainX !== null ? hoverDomainX : viewMax
  const hoverScreenX = hoverDomainX !== null ? mapX(hoverDomainX) : null

  const telemetryItems = useMemo(
    () =>
      visibleSeries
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
        }),
    [visibleSeries, activeReadoutX, mapY],
  )

  const scrubberPreviewPath = useMemo(() => {
    const first = visibleSeries.find((s) => !s.isHidden && s.points.length > 1)
    if (!first) return ''
    const spanX = Math.max(1e-6, fullBounds.xMax - fullBounds.xMin)
    let yMax = 1
    for (const p of first.points) if (p.y > yMax) yMax = p.y
    const w = Math.max(100, widthPx - 24)
    return first.points
      .map((p, idx) => {
        const px = ((p.x - fullBounds.xMin) / spanX) * w
        const py = 20 - (p.y / yMax) * 16
        return `${idx === 0 ? 'M' : 'L'} ${px.toFixed(1)},${py.toFixed(1)}`
      })
      .join(' ')
  }, [visibleSeries, fullBounds, widthPx])

  const scrubberStyle = useMemo(() => {
    const span = Math.max(1e-6, fullBounds.xMax - fullBounds.xMin)
    const left = ((viewMin - fullBounds.xMin) / span) * 100
    const width = ((viewMax - viewMin) / span) * 100
    return {
      left: `${Math.max(0, Math.min(100, left))}%`,
      width: `${Math.max(4, Math.min(100 - left, width))}%`,
    }
  }, [fullBounds, viewMin, viewMax])

  // Scrubber drag
  const scrubRef = useRef<{
    mode: 'none' | 'pan' | 'left' | 'right'
    startX: number
    startMin: number
    startMax: number
  }>({ mode: 'none', startX: 0, startMin: 0, startMax: 24 })

  const scrubHandlersRef = useRef<{ move: (e: PointerEvent) => void; up: () => void } | null>(null)

  const stopScrub = useCallback(() => {
    scrubRef.current.mode = 'none'
    if (typeof window !== 'undefined' && scrubHandlersRef.current) {
      window.removeEventListener('pointermove', scrubHandlersRef.current.move)
      window.removeEventListener('pointerup', scrubHandlersRef.current.up)
    }
  }, [])

  scrubHandlersRef.current = {
    move: (e: PointerEvent) => {
      const s = scrubRef.current
      if (s.mode === 'none' || !scrubberRef.current) return
      const fullSpan = Math.max(1e-6, fullBounds.xMax - fullBounds.xMin)
      const w = Math.max(1, scrubberRef.current.getBoundingClientRect().width)
      const deltaDomain = ((e.clientX - s.startX) / w) * fullSpan
      const minSpan = fullSpan * 0.08
      if (s.mode === 'pan') {
        const span = s.startMax - s.startMin
        const clamped = Math.max(
          fullBounds.xMin - s.startMin,
          Math.min(fullBounds.xMax - s.startMax, deltaDomain),
        )
        setViewMin(s.startMin + clamped)
        setViewMax(s.startMin + span + clamped)
      } else if (s.mode === 'left') {
        setViewMin(Math.max(fullBounds.xMin, Math.min(s.startMax - minSpan, s.startMin + deltaDomain)))
      } else {
        setViewMax(Math.min(fullBounds.xMax, Math.max(s.startMin + minSpan, s.startMax + deltaDomain)))
      }
    },
    up: stopScrub,
  }

  const startScrub = (mode: 'pan' | 'left' | 'right', e: ReactPointerEvent<HTMLElement>) => {
    e.stopPropagation()
    scrubRef.current = { mode, startX: e.clientX, startMin: viewMin, startMax: viewMax }
    if (typeof window !== 'undefined' && scrubHandlersRef.current) {
      window.addEventListener('pointermove', scrubHandlersRef.current.move)
      window.addEventListener('pointerup', scrubHandlersRef.current.up)
    }
  }

  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    setWidthPx(Math.max(260, el.clientWidth || 640))
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver((entries) => {
        const w = entries[0]?.contentRect.width
        if (w && w > 80) setWidthPx(Math.round(w))
      })
      ro.observe(el)
    }
    return () => {
      stopScrub()
      ro?.disconnect()
    }
  }, [stopScrub])

  const onStageWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    e.preventDefault()
    const span = viewMax - viewMin
    const fullSpan = Math.max(1e-6, fullBounds.xMax - fullBounds.xMin)
    const factor = e.deltaY > 0 ? 1.15 : 0.87
    const nextSpan = Math.max(fullSpan * 0.08, Math.min(fullSpan, span * factor))
    const anchor = hoverDomainX ?? (viewMin + viewMax) / 2
    const ratio = (anchor - viewMin) / Math.max(1e-6, span)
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
    setViewMin(nextMin)
    setViewMax(nextMax)
  }

  const toggleSeries = (key: string) => {
    setHiddenKeys((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const hasData = series.some((s) => s.points.length > 0)

  return (
    <section className={`vl-chart-root shape-rect ${className}`.trim()}>
      <div className="vl-chart-bar">
        <div className="vl-chart-head-left">
          {title && <span className="vl-chart-title">{title}</span>}
          <span className="vl-chart-xpill shape-pill">
            <VlIcon name="curve" size={11} />
            <span>{formatX(activeReadoutX)}</span>
          </span>
        </div>

        <div className="vl-chart-telemetry">
          {telemetryItems.map((item) => (
            <span key={item.key} className="vl-tele-item">
              <span className="vl-tele-dot shape-circle" style={{ backgroundColor: item.color }} />
              <span className="vl-tele-name">{item.name}</span>
              <strong className="vl-tele-val">{formatY(item.val)}</strong>
              {item.unit && <span className="vl-tele-unit">{item.unit}</span>}
            </span>
          ))}
        </div>
      </div>

      <div
        ref={stageRef}
        className={`vl-chart-stage${isPanning ? ' panning' : ''}`}
        data-chart-interactive=""
        onPointerDown={(e) => {
          setIsPanning(true)
          panStartClientXRef.current = e.clientX
          panStartMinRef.current = viewMin
          panStartMaxRef.current = viewMax
          e.currentTarget.setPointerCapture?.(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!stageRef.current) return
          const rect = stageRef.current.getBoundingClientRect()
          const localX = Math.max(PAD.left, Math.min(PAD.left + plotW, e.clientX - rect.left))
          if (isPanning) {
            const dxPx = e.clientX - panStartClientXRef.current
            const span = panStartMaxRef.current - panStartMinRef.current
            const deltaDomain = -(dxPx / Math.max(1, plotW)) * span
            const clampedDelta = Math.max(
              fullBounds.xMin - panStartMinRef.current,
              Math.min(fullBounds.xMax - panStartMaxRef.current, deltaDomain),
            )
            setViewMin(panStartMinRef.current + clampedDelta)
            setViewMax(panStartMaxRef.current + clampedDelta)
          } else {
            const xVal = unmapX(localX)
            setHoverDomainX(xVal)
            onHover?.({ x: xVal })
          }
        }}
        onPointerUp={() => setIsPanning(false)}
        onPointerCancel={() => setIsPanning(false)}
        onPointerLeave={() => {
          setIsPanning(false)
          setHoverDomainX(null)
          onHover?.({ x: null })
        }}
        onWheel={onStageWheel}
        onDoubleClick={() => {
          setViewMin(fullBounds.xMin)
          setViewMax(fullBounds.xMax)
        }}
      >
        {hasData ? (
          <svg
            className="vl-chart-svg"
            width={widthPx}
            height={height}
            viewBox={`0 0 ${widthPx} ${height}`}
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
                    className={t.val === 0 ? 'vl-axis-base' : 'vl-axis-grid'}
                  />
                  <text x={PAD.left - 8} y={t.y + 3.5} textAnchor="end" className="vl-axis-text">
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
                    className="vl-axis-tick"
                  />
                  <text
                    x={xt.x}
                    y={PAD.top + plotH + 17}
                    textAnchor="middle"
                    className="vl-axis-text"
                  >
                    {xt.label}
                  </text>
                </g>
              ))}
            </g>

            <g clipPath={`url(#${clipUid})`}>
              {referenceLines.map((refLine, rIdx) => (
                <g key={rIdx}>
                  {refLine.x !== undefined && (
                    <line
                      x1={mapX(refLine.x)}
                      x2={mapX(refLine.x)}
                      y1={PAD.top}
                      y2={PAD.top + plotH}
                      className="vl-ref-line"
                      style={refLine.color ? { stroke: refLine.color } : undefined}
                    />
                  )}
                  {refLine.y !== undefined && (
                    <>
                      <line
                        x1={PAD.left}
                        x2={PAD.left + plotW}
                        y1={mapY(refLine.y)}
                        y2={mapY(refLine.y)}
                        className="vl-ref-line"
                        style={refLine.color ? { stroke: refLine.color } : undefined}
                      />
                      {refLine.label && (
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
                      )}
                    </>
                  )}
                </g>
              ))}

              {visibleSeries.map((s) => {
                if (s.isHidden) return null
                const hasBand = s.points.some(
                  (p) => (p.ciLow ?? p.yLow) !== undefined && (p.ciHigh ?? p.yHigh) !== undefined,
                )
                return (
                  <g key={s.resolvedKey}>
                    {s.resolvedAreaFill && (
                      <path
                        d={buildAreaPath(s.points)}
                        fill={s.resolvedColor}
                        fillOpacity={0.09}
                      />
                    )}
                    {hasBand && (
                      <path
                        d={buildBandPath(s.points)}
                        fill={s.resolvedColor}
                        fillOpacity={0.16}
                      />
                    )}
                    {s.baselinePoints && s.baselinePoints.length > 0 && (
                      <path
                        d={buildLinePath(s.baselinePoints)}
                        fill="none"
                        stroke={s.resolvedColor}
                        strokeWidth={1.4}
                        strokeDasharray="5 4"
                        strokeOpacity={0.58}
                      />
                    )}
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
                  {mk.label && <title>{mk.label}</title>}
                </circle>
              ))}

              {hoverScreenX !== null && (
                <g>
                  <line
                    x1={hoverScreenX}
                    x2={hoverScreenX}
                    y1={PAD.top}
                    y2={PAD.top + plotH}
                    className="vl-crosshair"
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
              )}
            </g>
          </svg>
        ) : (
          <div className="vl-chart-empty">{emptyText ?? messages.lineChart.emptyText}</div>
        )}
      </div>

      {showScrubber && series.some((s) => s.points.length > 1) && (
        <div ref={scrubberRef} className="vl-scrubber shape-rect">
          <svg
            className="vl-scrubber-svg"
            preserveAspectRatio="none"
            viewBox={`0 0 ${Math.max(100, widthPx - 24)} 22`}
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
            className="vl-scrubber-win shape-rect"
            style={scrubberStyle}
            onPointerDown={(e) => startScrub('pan', e)}
          >
            <span
              className="vl-scrub-handle left"
              onPointerDown={(e) => startScrub('left', e)}
            />
            <span
              className="vl-scrub-handle right"
              onPointerDown={(e) => startScrub('right', e)}
            />
          </div>
        </div>
      )}

      {showLegend && series.length > 0 && (
        <div className="vl-chart-legend">
          {visibleSeries.map((s) => (
            <button
              key={s.resolvedKey}
              type="button"
              className={`vl-legend-pill shape-pill${s.isHidden ? ' muted' : ''}`}
              onClick={() => toggleSeries(s.resolvedKey)}
            >
              <span
                className="vl-legend-dot shape-circle"
                style={{ backgroundColor: s.resolvedColor }}
              />
              <span>{s.resolvedName}</span>
              {s.unit && <span className="vl-legend-unit">{s.unit}</span>}
            </button>
          ))}
          <span className="vl-legend-tip">{messages.lineChart.legendTip}</span>
        </div>
      )}
    </section>
  )
}
