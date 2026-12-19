import '../../styles/data-charts.css'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { useThemeMode } from '../../hooks/useThemeMode'
import { hexToRgb } from '../../styles/colorEngine'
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
import { VL_CHART_FONT_FAMILY, vlResolveCssVar, vlSetupHiDpiCanvas } from './vlChartCanvasUtils'

export interface VlChartHoverDot {
  y: number
  color: string
  label?: string
}

export function VlChartCompactHeader({
  title,
  trailing,
  className = '',
}: {
  title: string
  trailing?: ReactNode
  className?: string
}) {
  return (
    <div
      className={className}
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0' }}
    >
      <strong style={{ fontSize: 13.5 }}>{title}</strong>
      {trailing}
    </div>
  )
}

export function VlChartToolbarBar({
  left,
  right,
  className = '',
}: {
  left?: ReactNode
  right?: ReactNode
  className?: string
}) {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        padding: '6px 10px',
        background: 'var(--bg-surface)',
        border: '1px solid var(--divider-hairline)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{left}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{right}</div>
    </div>
  )
}

export function VlChartTooltipDot({ color, size = 8 }: { color: string; size?: number }) {
  return (
    <span
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        borderRadius: '50%',
        background: color,
        flexShrink: 0,
      }}
    />
  )
}

export function VlChartTooltipShell({
  hoverX,
  chartWidth,
  padLeft = 46,
  padTop = 12,
  isMobile = false,
  timeLabel,
  title,
  children,
  style,
  className = '',
}: {
  hoverX?: number
  chartWidth?: number
  padLeft?: number
  padTop?: number
  isMobile?: boolean
  timeLabel?: string
  title?: string
  children: ReactNode
  style?: CSSProperties
  className?: string
}) {
  const placementStyle: CSSProperties = (() => {
    if (hoverX === undefined || chartWidth === undefined) return {}
    const edgeMargin = 8
    const cursorGap = 10
    const minLeft = padLeft + 4
    const availRight = chartWidth - (hoverX + cursorGap) - edgeMargin
    const availLeft = hoverX - cursorGap - minLeft
    const placeLeft = availLeft > availRight
    const sideAvail = placeLeft ? availLeft : availRight
    const totalAvail = Math.max(108, chartWidth - minLeft - edgeMargin)
    const maxW = Math.min(isMobile ? 196 : 224, Math.min(totalAvail, Math.max(128, sideAvail)))
    const s: CSSProperties = {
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

  const headerText = timeLabel ?? title

  return (
    <div
      className={`vl-chart-tooltip shape-rect ${className}`.trim()}
      style={{ ...placementStyle, ...style }}
    >
      {headerText && <div className="vl-chart-tooltip-time">{headerText}</div>}
      <div className="vl-chart-tooltip-rows">{children}</div>
    </div>
  )
}

export function VlChartHoverCrosshair({
  x,
  top = 0,
  height,
  dots = [],
}: {
  x: number
  top?: number
  height: number
  dots?: VlChartHoverDot[]
}) {
  return (
    <g pointerEvents="none">
      <line
        x1={x}
        x2={x}
        y1={top}
        y2={top + height}
        stroke="var(--text-muted)"
        strokeDasharray="3 3"
        strokeWidth={1}
      />
      {dots.map((d, i) => (
        <circle
          key={i}
          cx={x}
          cy={d.y}
          r={4}
          fill={d.color}
          stroke="var(--bg-base)"
          strokeWidth={1.5}
        />
      ))}
    </g>
  )
}

export function VlChartInteractiveStage({
  height = 220,
  onHover,
  children,
  className = '',
}: {
  height?: number
  onHover?: (ratioX: number | null) => void
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={`vl-chart-stage ${className}`.trim()}
      data-chart-interactive=""
      style={{ position: 'relative', height }}
      onPointerMove={(e) => {
        if (!onHover) return
        const rect = e.currentTarget.getBoundingClientRect()
        if (rect.width <= 0) return
        onHover(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)))
      }}
      onPointerLeave={() => onHover?.(null)}
    >
      {children}
    </div>
  )
}

// ─── VlChartOverviewScrubber (1:1 Vue Parity + Legacy start/end API) ─
export function VlChartOverviewScrubber({
  fullExtent,
  viewRange,
  previewTimes = [],
  previewValues = [],
  yMax = 1,
  tone = 'primary',
  onRangeChange,
  start,
  end,
  onChange,
  className = '',
}: {
  fullExtent?: readonly [number, number]
  viewRange?: readonly [number, number]
  previewTimes?: readonly number[]
  previewValues?: readonly number[]
  yMax?: number
  tone?: 'primary' | 'secondary'
  onRangeChange?: (next: [number, number]) => void
  /** Normalized [0..1] legacy shorthand */
  start?: number
  end?: number
  onChange?: (range: [number, number]) => void
  className?: string
}) {
  const extent: readonly [number, number] = fullExtent ?? [0, 1]
  const currentRange: readonly [number, number] = viewRange ?? [start ?? 0, end ?? 1]
  const emitRange = useCallback(
    (next: [number, number]) => {
      onRangeChange?.(next)
      onChange?.(next)
    },
    [onRangeChange, onChange],
  )

  const hostRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [width, setWidth] = useState(280)
  const [mode, setMode] = useState<'none' | 'pan' | 'left' | 'right'>('none')
  const modeRef = useRef<'none' | 'pan' | 'left' | 'right'>('none')
  const startXRef = useRef(0)
  const startRangeRef = useRef<readonly [number, number]>([0, 1])

  const fullSpan = Math.max(1e-6, extent[1] - extent[0])
  const leftRatio = Math.max(0, Math.min(1, (currentRange[0] - extent[0]) / fullSpan))
  const rightRatio = Math.max(0, Math.min(1, (currentRange[1] - extent[0]) / fullSpan))
  const w = Math.max(16, width)
  const boxL = leftRatio * w
  const boxR = Math.max(16, Math.min(w, Math.max(boxL + 16, rightRatio * w)))
  const boxW = Math.max(16, boxR - boxL)

  const repaintPreview = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const cw = Math.max(16, width)
    const ch = 20
    const ctx = vlSetupHiDpiCanvas(canvas, cw, ch)
    if (!ctx) return
    ctx.clearRect(0, 0, cw, ch)

    const n = Math.min(previewTimes.length, previewValues.length)
    if (n < 2) return
    const [minH, maxH] = extent
    const span = Math.max(1e-6, maxH - minH)
    let startIdx = 0
    while (startIdx < n - 1 && previewTimes[startIdx + 1]! < minH) startIdx++
    let endIdx = n - 1
    while (endIdx > startIdx && previewTimes[endIdx - 1]! > maxH) endIdx--
    if (endIdx <= startIdx) return

    const stride = Math.max(1, Math.floor((endIdx - startIdx + 1) / 180))
    const denom = Math.max(1e-9, yMax)
    const strokeColor = vlResolveCssVar('--text-muted', '#78716c', hostRef.current)

    ctx.save()
    ctx.beginPath()
    let started = false
    const addPoint = (idx: number) => {
      const x = ((previewTimes[idx]! - minH) / span) * cw
      const normY = Math.max(0, Math.min(1, previewValues[idx]! / denom))
      const y = ch - 2 - normY * (ch - 4)
      if (!started) {
        ctx.moveTo(x, y)
        started = true
      } else {
        ctx.lineTo(x, y)
      }
    }
    for (let i = startIdx; i <= endIdx; i += stride) addPoint(i)
    if ((endIdx - startIdx) % stride !== 0) addPoint(endIdx)
    ctx.strokeStyle = strokeColor
    ctx.globalAlpha = 0.45
    ctx.lineWidth = 1.25
    ctx.stroke()
    ctx.restore()
  }, [width, extent, previewTimes, previewValues, yMax])

  useEffect(() => {
    repaintPreview()
  }, [repaintPreview])

  useEffect(() => {
    const el = hostRef.current
    if (!el) return
    if (el.clientWidth > 0) setWidth(el.clientWidth)
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver((entries) => {
      const nextW = entries[0]?.contentRect.width
      if (nextW && nextW > 0) setWidth(nextW)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const minSpan = fullExtent ? Math.min(2, fullSpan * 0.1) : 0.08

  return (
    <div
      ref={hostRef}
      className={`vl-chart-scrubber shape-rect t-${tone}${mode !== 'none' ? ' is-active' : ''} ${className}`.trim()}
      data-no-drawer-gesture="true"
      data-no-header-drag="true"
      data-no-sheet-drag="true"
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return
        const rect = hostRef.current?.getBoundingClientRect()
        if (!rect) return
        hostRef.current?.setPointerCapture?.(e.pointerId)
        const lx = e.clientX - rect.left
        const nextMode =
          Math.abs(lx - boxL) <= 10 ? 'left' : Math.abs(lx - boxR) <= 10 ? 'right' : 'pan'
        modeRef.current = nextMode
        setMode(nextMode)
        startXRef.current = lx
        startRangeRef.current = [currentRange[0], currentRange[1]]
      }}
      onPointerMove={(e) => {
        if (modeRef.current === 'none') return
        const rect = hostRef.current?.getBoundingClientRect()
        if (!rect) return
        const lx = e.clientX - rect.left
        const delta = ((lx - startXRef.current) / Math.max(1, width)) * fullSpan
        const [sMin, sMax] = startRangeRef.current
        const [fMin, fMax] = extent
        if (modeRef.current === 'pan') {
          const widthH = sMax - sMin
          const nextMin = Math.max(fMin, Math.min(Math.max(fMin, fMax - widthH), sMin + delta))
          emitRange([nextMin, nextMin + widthH])
        } else if (modeRef.current === 'left') {
          const nextMin = Math.max(fMin, Math.min(Math.max(fMin, sMax - minSpan), sMin + delta))
          emitRange([nextMin, sMax])
        } else {
          const nextMax = Math.max(Math.min(fMax, sMin + minSpan), Math.min(fMax, sMax + delta))
          emitRange([sMin, nextMax])
        }
      }}
      onPointerUp={() => {
        modeRef.current = 'none'
        setMode('none')
      }}
      onPointerCancel={() => {
        modeRef.current = 'none'
        setMode('none')
      }}
    >
      <canvas
        ref={canvasRef}
        className="vl-scrubber-canvas"
        style={{ width: `${width}px`, height: '20px' }}
      />
      <div
        className="vl-scrubber-window shape-rect"
        style={{ left: `${boxL}px`, width: `${boxW}px` }}
      >
        <span className="vl-scrubber-handle left shape-rect" aria-hidden="true" />
        <span className="vl-scrubber-handle right shape-rect" aria-hidden="true" />
      </div>
    </div>
  )
}

// ─── VlQuadrantCanvas (1:1 Vue Parity HiDPI Canvas) ──────────────────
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

const PAD = 14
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

export function VlQuadrantCanvas({
  points = [],
  strokes = [],
  overrideCentroid = null,
  overrideSpread = null,
  trajectoryNodes = [],
  interactive = true,
  labels = {},
  borderRadius = 0,
  showBorder = false,
  height = 220,
  onPointAdded,
  onStrokeAdded,
  onMetricsChange,
  className = '',
}: VlQuadrantCanvasProps) {
  const { resolvedTheme, accentScheme, surfaceMode } = useThemeMode()
  const hostRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [canvasW, setCanvasW] = useState(320)
  const [canvasH, setCanvasH] = useState(height)
  const [activeStroke, setActiveStroke] = useState<VlQuadrantPoint[]>([])

  const activePointerIdRef = useRef<number | null>(null)
  const lastLocalPosRef = useRef<{ x: number; y: number } | null>(null)
  const totalPixelTravelRef = useRef(0)
  const activeStrokeRef = useRef<VlQuadrantPoint[]>([])

  const computedMetrics = useMemo<VlQuadrantMetrics>(() => {
    const allStrokes: VlQuadrantStroke[] =
      activeStroke.length > 0 ? [...strokes, { points: [...activeStroke] }] : [...strokes]
    return computeVlQuadrantMetrics({ points, strokes: allStrokes })
  }, [points, strokes, activeStroke])

  useEffect(() => {
    onMetricsChange?.(computedMetrics)
  }, [computedMetrics, onMetricsChange])

  useEffect(() => {
    setCanvasH(height)
  }, [height])

  const localToCoord = useCallback(
    (lx: number, ly: number): VlQuadrantPoint => {
      const w = Math.max(1, canvasW - PAD * 2)
      const h = Math.max(1, canvasH - PAD * 2)
      return {
        x: Math.max(-1, Math.min(1, ((lx - PAD) / w) * 2 - 1)),
        y: Math.max(-1, Math.min(1, 1 - ((ly - PAD) / h) * 2)),
      }
    },
    [canvasW, canvasH],
  )

  const paint = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const w = Math.max(1, canvasW)
    const h = Math.max(1, canvasH)
    const ctx = vlSetupHiDpiCanvas(canvas, w, h)
    if (!ctx) return

    const el = hostRef.current
    const primary = vlResolveCssVar('--accent-primary', '#d9534f', el)
    const success = vlResolveCssVar('--accent-success', '#2f9e66', el)
    const info = vlResolveCssVar('--accent-info', '#0284c7', el)
    const danger = vlResolveCssVar('--accent-danger', '#dc2626', el)
    const textMuted = vlResolveCssVar('--text-muted', '#78716c', el)
    const palette: VlQuadrantPalette = { primary, success, info, danger, textMuted }
    const isDark = resolvedTheme === 'dark'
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
      const plotW = Math.max(1, w - PAD * 2)
      const plotH = Math.max(1, h - PAD * 2)
      return [
        PAD + ((Math.max(-1, Math.min(1, valence)) + 1) * 0.5) * plotW,
        PAD + ((1 - Math.max(-1, Math.min(1, arousal))) * 0.5) * plotH,
      ]
    }

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = bgActivity
    ctx.fillRect(0, 0, w, h)

    const plotW = Math.max(1, w - PAD * 2)
    const plotH = Math.max(1, h - PAD * 2)
    const cx = PAD + plotW * 0.5
    const cy = PAD + plotH * 0.5
    const halfW = plotW * 0.5
    const halfH = plotH * 0.5

    // 1. Soft overlapping radial corner washes
    const washAlpha = isDark ? 0.17 : 0.13
    const washR = Math.max(w, h) * 0.78
    const drawWash = (ox: number, oy: number, color: string) => {
      const grad = ctx.createRadialGradient(ox, oy, 0, ox, oy, washR)
      grad.addColorStop(0, colorWithAlpha(color, washAlpha))
      grad.addColorStop(0.48, colorWithAlpha(color, washAlpha * 0.32))
      grad.addColorStop(1, colorWithAlpha(color, 0))
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)
    }
    drawWash(w, 0, palette.success)
    drawWash(w, h, palette.info)
    drawWash(0, 0, palette.danger)
    drawWash(0, h, palette.primary)

    // 2. Concentric guide rings + soft hairline axes
    ctx.save()
    ctx.strokeStyle = colorWithAlpha(dividerHairline, isDark ? 0.35 : 0.5)
    ctx.lineWidth = 0.75
    for (const frac of [0.5, 1.0]) {
      ctx.beginPath()
      ctx.ellipse(cx, cy, halfW * frac, halfH * frac, 0, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.strokeStyle = colorWithAlpha(dividerStrong, isDark ? 0.45 : 0.42)
    ctx.lineWidth = 0.9
    ctx.beginPath()
    ctx.moveTo(PAD, cy)
    ctx.lineTo(PAD + plotW, cy)
    ctx.moveTo(cx, PAD)
    ctx.lineTo(cx, PAD + plotH)
    ctx.stroke()
    ctx.restore()

    // 3. Corner labels
    const drawCornerLabel = (
      text: string | undefined,
      x: number,
      y: number,
      align: CanvasTextAlign,
      color: string,
    ) => {
      if (!text) return
      ctx.save()
      ctx.font = `600 10.5px ${VL_CHART_FONT_FAMILY}`
      ctx.fillStyle = color
      ctx.textAlign = align
      ctx.textBaseline = 'top'
      ctx.fillText(text, x, y)
      ctx.restore()
    }
    drawCornerLabel(labels.topRight, PAD + plotW - 4, PAD + 3, 'right', colorWithAlpha(successText, 0.72))
    drawCornerLabel(labels.bottomRight, PAD + plotW - 4, PAD + plotH - 16, 'right', colorWithAlpha(infoText, 0.72))
    drawCornerLabel(labels.topLeft, PAD + 4, PAD + 3, 'left', colorWithAlpha(dangerText, 0.72))
    drawCornerLabel(labels.bottomLeft, PAD + 4, PAD + plotH - 16, 'left', colorWithAlpha(textMuted, 0.82))

    const hasOverride = overrideCentroid !== null
    const hasAnyData = !computedMetrics.isEmpty || hasOverride
    const effectiveValence = hasOverride ? overrideCentroid!.x : computedMetrics.valence
    const effectiveArousal = hasOverride ? overrideCentroid!.y : computedMetrics.arousal
    const effectiveSpread = Math.max(0, Math.min(1, overrideSpread ?? computedMetrics.spread))

    if (interactive && !hasAnyData && trajectoryNodes.length === 0 && labels.emptyHint) {
      ctx.save()
      ctx.font = `500 11.5px ${VL_CHART_FONT_FAMILY}`
      ctx.fillStyle = colorWithAlpha(textMuted, 0.85)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(labels.emptyHint, cx, cy + 20, Math.max(60, w - 40))
      ctx.restore()
    }

    // 4. Drawn freehand strokes
    const drawStroke = (pts: readonly VlQuadrantPoint[], isActive = false) => {
      if (pts.length < 2) return
      const mid = pts[Math.floor(pts.length / 2)]!
      const strokeColor = vlQuadrantColor(mid.x, mid.y, palette)
      ctx.save()
      ctx.beginPath()
      const [fx, fy] = toOffset(pts[0]!.x, pts[0]!.y)
      ctx.moveTo(fx, fy)
      for (let i = 1; i < pts.length; i++) {
        const [ox, oy] = toOffset(pts[i]!.x, pts[i]!.y)
        ctx.lineTo(ox, oy)
      }
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = colorWithAlpha(strokeColor, isActive ? 0.24 : 0.16)
      ctx.lineWidth = 9
      ctx.stroke()
      ctx.strokeStyle = colorWithAlpha(strokeColor, isActive ? 0.95 : 0.82)
      ctx.lineWidth = 2.4
      ctx.stroke()
      ctx.restore()
    }

    for (const s of strokes) drawStroke(s.points)
    if (activeStroke.length >= 2) {
      drawStroke(activeStroke, true)
    } else if (activeStroke.length === 1) {
      const pt = activeStroke[0]!
      const [ox, oy] = toOffset(pt.x, pt.y)
      const c = vlQuadrantColor(pt.x, pt.y, palette)
      ctx.beginPath()
      ctx.arc(ox, oy, 7, 0, Math.PI * 2)
      ctx.fillStyle = colorWithAlpha(c, 0.25)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(ox, oy, 3.6, 0, Math.PI * 2)
      ctx.fillStyle = c
      ctx.fill()
    }

    // 5. Discrete tap points
    for (const pt of points) {
      const [ox, oy] = toOffset(pt.x, pt.y)
      const c = vlQuadrantColor(pt.x, pt.y, palette)
      ctx.beginPath()
      ctx.arc(ox, oy, 7.5, 0, Math.PI * 2)
      ctx.fillStyle = colorWithAlpha(c, 0.18)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(ox, oy, 4, 0, Math.PI * 2)
      ctx.fillStyle = c
      ctx.fill()
      ctx.strokeStyle = bgSurface
      ctx.lineWidth = 1.4
      ctx.stroke()
    }

    // 6. Centroid reticle + dispersion halo
    if (hasAnyData && trajectoryNodes.length === 0) {
      const [mx, my] = toOffset(effectiveValence, effectiveArousal)
      const accent = vlQuadrantColor(effectiveValence, effectiveArousal, palette)

      if (effectiveSpread > 0.02) {
        const rx = Math.max(12, effectiveSpread * halfW)
        const ry = Math.max(12, effectiveSpread * halfH)
        ctx.save()
        ctx.beginPath()
        ctx.ellipse(mx, my, rx, ry, 0, 0, Math.PI * 2)
        ctx.fillStyle = colorWithAlpha(accent, 0.11)
        ctx.fill()
        ctx.setLineDash([5, 4])
        ctx.strokeStyle = colorWithAlpha(accent, 0.65)
        ctx.lineWidth = 1.3
        ctx.stroke()
        ctx.restore()
      }

      const arm = 8
      ctx.save()
      ctx.strokeStyle = accent
      ctx.lineWidth = 1.8
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(mx - arm, my)
      ctx.lineTo(mx - 3.5, my)
      ctx.moveTo(mx + 3.5, my)
      ctx.lineTo(mx + arm, my)
      ctx.moveTo(mx, my - arm)
      ctx.lineTo(mx, my - 3.5)
      ctx.moveTo(mx, my + 3.5)
      ctx.lineTo(mx, my + arm)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(mx, my, 4.5, 0, Math.PI * 2)
      ctx.fillStyle = accent
      ctx.fill()
      ctx.strokeStyle = bgSurface
      ctx.lineWidth = 1.6
      ctx.stroke()
      ctx.restore()
    }

    // 7. Trajectory overlay
    if (trajectoryNodes.length > 0) {
      const offsets = trajectoryNodes.map((n) => toOffset(n.valence, n.arousal))
      for (let i = 0; i < offsets.length - 1; i++) {
        const a = offsets[i]!
        const b = offsets[i + 1]!
        const nodeB = trajectoryNodes[i + 1]!
        const c = nodeB.color ?? vlQuadrantColor(nodeB.valence, nodeB.arousal, palette)
        drawDashedArrow(ctx, a[0], a[1], b[0], b[1], c)
      }
      for (let i = 0; i < trajectoryNodes.length; i++) {
        const node = trajectoryNodes[i]!
        const [ox, oy] = offsets[i]!
        const c = node.color ?? vlQuadrantColor(node.valence, node.arousal, palette)
        const nodeSpread = node.spread ?? 0
        if (nodeSpread > 0.03) {
          const r = Math.max(9, nodeSpread * Math.min(halfW, halfH) * 0.55)
          ctx.beginPath()
          ctx.arc(ox, oy, r, 0, Math.PI * 2)
          ctx.fillStyle = colorWithAlpha(c, 0.14)
          ctx.fill()
        }
        ctx.beginPath()
        ctx.arc(ox, oy, 7, 0, Math.PI * 2)
        ctx.fillStyle = c
        ctx.fill()
        ctx.strokeStyle = bgSurface
        ctx.lineWidth = 1.6
        ctx.stroke()
        ctx.save()
        ctx.font = `700 9px ${VL_CHART_FONT_FAMILY}`
        ctx.fillStyle = bgSurface
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(String(i + 1), ox, oy + 0.5)
        ctx.restore()
        if (node.label) {
          ctx.save()
          ctx.font = `600 10px ${VL_CHART_FONT_FAMILY}`
          const tw = ctx.measureText(node.label).width
          const th = 12
          const lx = Math.max(PAD + 2, Math.min(w - PAD - tw - 2, ox - tw / 2))
          const ly = Math.max(PAD + 2, Math.min(h - PAD - 14, oy - 19))
          ctx.fillStyle = colorWithAlpha(bgElevated, 0.88)
          ctx.fillRect(lx - 4, ly - 1, tw + 8, th + 2)
          ctx.fillStyle = textPrimary
          ctx.textAlign = 'left'
          ctx.textBaseline = 'top'
          ctx.fillText(node.label, lx, ly)
          ctx.restore()
        }
      }
    }
  }, [
    canvasW,
    canvasH,
    points,
    strokes,
    activeStroke,
    overrideCentroid,
    overrideSpread,
    trajectoryNodes,
    interactive,
    labels,
    computedMetrics,
    resolvedTheme,
    accentScheme,
    surfaceMode,
  ])

  useEffect(() => {
    paint()
  }, [paint])

  useEffect(() => {
    const el = hostRef.current
    if (!el) return
    if (el.clientWidth > 0) setCanvasW(el.clientWidth)
    if (el.clientHeight > 0) setCanvasH(el.clientHeight)
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry && entry.contentRect.width > 0 && entry.contentRect.height > 0) {
        setCanvasW(entry.contentRect.width)
        setCanvasH(entry.contentRect.height)
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const getLocalPos = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = hostRef.current?.getBoundingClientRect()
    if (!rect) return null
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  return (
    <div
      ref={hostRef}
      className={`vl-quadrant-canvas${interactive ? ' is-interactive' : ''}${showBorder ? ' has-border' : ''} ${className}`.trim()}
      style={{
        height: `${height}px`,
        borderRadius: borderRadius > 0 ? `${borderRadius}px` : undefined,
      }}
      data-no-drawer-gesture="true"
      data-no-header-drag="true"
      data-no-sheet-drag="true"
      onPointerDown={(e) => {
        if (!interactive || activePointerIdRef.current !== null) return
        if (e.pointerType === 'mouse' && e.button !== 0) return
        const local = getLocalPos(e)
        if (!local) return
        activePointerIdRef.current = e.pointerId
        hostRef.current?.setPointerCapture?.(e.pointerId)
        lastLocalPosRef.current = local
        totalPixelTravelRef.current = 0
        const init = [localToCoord(local.x, local.y)]
        activeStrokeRef.current = init
        setActiveStroke(init)
      }}
      onPointerMove={(e) => {
        if (!interactive || e.pointerId !== activePointerIdRef.current || activeStrokeRef.current.length === 0) return
        const local = getLocalPos(e)
        if (!local) return
        if (lastLocalPosRef.current) {
          const delta = Math.hypot(
            local.x - lastLocalPosRef.current.x,
            local.y - lastLocalPosRef.current.y,
          )
          if (delta < 2.5) return
          totalPixelTravelRef.current += delta
        }
        lastLocalPosRef.current = local
        const next = [...activeStrokeRef.current, localToCoord(local.x, local.y)]
        activeStrokeRef.current = next
        setActiveStroke(next)
      }}
      onPointerUp={(e) => {
        if (!interactive || e.pointerId !== activePointerIdRef.current) return
        activePointerIdRef.current = null
        const captured = [...activeStrokeRef.current]
        const wasTap = totalPixelTravelRef.current < TAP_THRESHOLD_PX || captured.length <= 2
        const local = getLocalPos(e)
        activeStrokeRef.current = []
        setActiveStroke([])
        lastLocalPosRef.current = null
        totalPixelTravelRef.current = 0
        if (captured.length === 0) return
        if (wasTap) {
          onPointAdded?.(captured[0]!)
        } else {
          if (local) {
            const endPt = localToCoord(local.x, local.y)
            if (quadrantDistance(captured[captured.length - 1]!, endPt) > 0.005) {
              captured.push(endPt)
            }
          }
          onStrokeAdded?.({ points: captured })
        }
      }}
      onPointerCancel={(e) => {
        if (e.pointerId !== activePointerIdRef.current) return
        activePointerIdRef.current = null
        activeStrokeRef.current = []
        setActiveStroke([])
        lastLocalPosRef.current = null
        totalPixelTravelRef.current = 0
      }}
    >
      <canvas
        ref={canvasRef}
        className="vl-quadrant-canvas-el"
        style={{ width: `${canvasW}px`, height: `${canvasH}px` }}
      />
    </div>
  )
}
