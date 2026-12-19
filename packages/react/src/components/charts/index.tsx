import { useEffect, useMemo, useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import {
  clampQuadrantPoint,
  computeVlQuadrantMetrics,
  resampleQuadrantStroke,
  vlQuadrantColor,
  type VlQuadrantLabels,
  type VlQuadrantMetrics,
  type VlQuadrantPoint,
  type VlQuadrantStroke,
  type VlQuadrantTrajectoryNode,
} from './vlQuadrantMath'
import { vlResolveCssVar, vlSetupHiDpiCanvas } from './vlChartCanvasUtils'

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
    <div className={className} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0' }}>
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
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={className}
      style={{
        padding: '8px 10px',
        background: 'var(--bg-elevated)',
        border: '1px solid var(--divider-strong)',
        fontSize: 12,
      }}
    >
      {children}
    </div>
  )
}

export function VlChartHoverCrosshair({
  x,
  height,
  dots = [],
}: {
  x: number | null
  height: number
  dots?: VlChartHoverDot[]
}) {
  if (x === null) return null
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: x, top: 0, width: 1, height, background: 'var(--divider-strong)' }} />
      {dots.map((d, i) => (
        <span
          key={i}
          style={{
            position: 'absolute',
            left: x - 4,
            top: d.y - 4,
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: d.color,
            border: '1.5px solid var(--bg-editor)',
          }}
        />
      ))}
    </div>
  )
}

export function VlChartOverviewScrubber({
  start = 0,
  end = 1,
  onChange,
  className = '',
}: {
  start?: number
  end?: number
  onChange?: (range: [number, number]) => void
  className?: string
}) {
  return (
    <div
      className={className}
      style={{
        position: 'relative',
        height: 28,
        background: 'var(--bg-surface)',
        border: '1px solid var(--divider-hairline)',
      }}
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        const u = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)))
        const span = Math.max(0.1, end - start)
        const nextStart = Math.max(0, Math.min(1 - span, u - span / 2))
        onChange?.([nextStart, nextStart + span])
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: `${start * 100}%`,
          width: `${Math.max(5, (end - start) * 100)}%`,
          background: 'var(--accent-primary-soft)',
          borderLeft: '3px solid var(--accent-primary)',
          borderRight: '3px solid var(--accent-primary)',
        }}
      />
    </div>
  )
}

export function VlChartInteractiveStage({
  children,
  height = 240,
  className = '',
}: {
  children: ReactNode
  height?: number
  className?: string
}) {
  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height,
        background: 'var(--bg-editor)',
        border: '1px solid var(--divider-hairline)',
        overflow: 'hidden',
      }}
    >
      {children}
    </div>
  )
}

// ─── VlQuadrantCanvas (Interactive HiDPI Affect Circumplex) ──────────
export interface VlQuadrantCanvasProps {
  points?: readonly VlQuadrantPoint[]
  strokes?: readonly VlQuadrantStroke[]
  trajectoryNodes?: readonly VlQuadrantTrajectoryNode[]
  interactive?: boolean
  labels?: VlQuadrantLabels
  borderRadius?: number
  showBorder?: boolean
  height?: number
  onPointAdded?: (point: VlQuadrantPoint) => void
  onStrokeAdded?: (stroke: VlQuadrantStroke) => void
  onMetricsChange?: (metrics: VlQuadrantMetrics) => void
  className?: string
}

export function VlQuadrantCanvas({
  points = [],
  strokes = [],
  trajectoryNodes = [],
  interactive = true,
  labels,
  borderRadius = 0,
  showBorder = true,
  height = 240,
  onPointAdded,
  onStrokeAdded,
  onMetricsChange,
  className = '',
}: VlQuadrantCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const draftStrokeRef = useRef<VlQuadrantPoint[] | null>(null)

  const metrics = useMemo(() => computeVlQuadrantMetrics({ points, strokes }), [points, strokes])

  useEffect(() => {
    onMetricsChange?.(metrics)
  }, [metrics, onMetricsChange])

  const paint = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const width = canvas.clientWidth || 300
    const ctx = vlSetupHiDpiCanvas(canvas, width, height)
    if (!ctx) return

    const bg = vlResolveCssVar('--bg-editor', '#FDFCF9')
    const line = vlResolveCssVar('--divider-hairline', '#EAE7E0')
    const muted = vlResolveCssVar('--text-muted', '#9C9389')
    const primary = vlResolveCssVar('--accent-primary', '#FA871E')
    const success = vlResolveCssVar('--accent-success', '#3E7F3E')
    const info = vlResolveCssVar('--accent-info', '#2A6FB0')
    const danger = vlResolveCssVar('--accent-danger', '#C84032')

    ctx.fillStyle = bg
    ctx.fillRect(0, 0, width, height)

    // Axes
    ctx.strokeStyle = line
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(width / 2, 0)
    ctx.lineTo(width / 2, height)
    ctx.moveTo(0, height / 2)
    ctx.lineTo(width, height / 2)
    ctx.stroke()

    const toPx = (p: VlQuadrantPoint) => ({
      x: ((p.x + 1) / 2) * width,
      y: ((1 - p.y) / 2) * height,
    })

    // Labels
    ctx.fillStyle = muted
    ctx.font = '600 11px sans-serif'
    if (labels?.topLeft) ctx.fillText(labels.topLeft, 10, 18)
    if (labels?.topRight) {
      const m = ctx.measureText(labels.topRight)
      ctx.fillText(labels.topRight, width - m.width - 10, 18)
    }
    if (labels?.bottomLeft) ctx.fillText(labels.bottomLeft, 10, height - 10)
    if (labels?.bottomRight) {
      const m = ctx.measureText(labels.bottomRight)
      ctx.fillText(labels.bottomRight, width - m.width - 10, height - 10)
    }

    // Strokes
    const palette = { primary, success, info, danger, textMuted: muted }
    for (const s of strokes) {
      if (s.points.length < 2) continue
      ctx.strokeStyle = primary
      ctx.lineWidth = 2
      ctx.beginPath()
      s.points.forEach((pt, idx) => {
        const px = toPx(pt)
        if (idx === 0) ctx.moveTo(px.x, px.y)
        else ctx.lineTo(px.x, px.y)
      })
      ctx.stroke()
    }

    // Points & trajectory nodes
    for (const pt of points) {
      const px = toPx(pt)
      ctx.fillStyle = vlQuadrantColor(pt.x, pt.y, palette)
      ctx.beginPath()
      ctx.arc(px.x, px.y, 5, 0, Math.PI * 2)
      ctx.fill()
    }
    for (const node of trajectoryNodes) {
      const px = toPx({ x: node.valence, y: node.arousal })
      ctx.fillStyle = node.color ?? primary
      ctx.beginPath()
      ctx.arc(px.x, px.y, 4, 0, Math.PI * 2)
      ctx.fill()
    }

    if (!metrics.isEmpty) {
      const c = toPx({ x: metrics.valence, y: metrics.arousal })
      const col = vlQuadrantColor(metrics.valence, metrics.arousal, palette)
      ctx.strokeStyle = col
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(c.x, c.y, Math.max(10, metrics.spread * Math.min(width, height) * 0.4), 0, Math.PI * 2)
      ctx.stroke()
    }
  }

  useEffect(() => {
    paint()
  })

  const pointFromEvent = (e: ReactPointerEvent<HTMLCanvasElement>): VlQuadrantPoint => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1
    const y = 1 - ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2
    return clampQuadrantPoint({ x, y })
  }

  return (
    <canvas
      ref={canvasRef}
      data-vl-header-drag-ignore="true"
      className={className}
      style={{
        display: 'block',
        width: '100%',
        height,
        borderRadius,
        border: showBorder ? '1px solid var(--divider-hairline)' : 'none',
        touchAction: interactive ? 'none' : 'auto',
        cursor: interactive ? 'crosshair' : 'default',
      }}
      onPointerDown={(e) => {
        if (!interactive) return
        e.currentTarget.setPointerCapture?.(e.pointerId)
        draftStrokeRef.current = [pointFromEvent(e)]
      }}
      onPointerMove={(e) => {
        if (!interactive || !draftStrokeRef.current) return
        draftStrokeRef.current.push(pointFromEvent(e))
      }}
      onPointerUp={() => {
        const pts = draftStrokeRef.current
        draftStrokeRef.current = null
        if (!pts || pts.length === 0) return
        if (pts.length <= 2) {
          onPointAdded?.(pts[0]!)
        } else {
          const resampled = resampleQuadrantStroke({ points: pts })
          onStrokeAdded?.({ points: resampled })
        }
      }}
    />
  )
}
