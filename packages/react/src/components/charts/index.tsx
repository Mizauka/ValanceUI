import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { useThemeMode } from '../../hooks/useThemeMode'
import { hexToRgb } from '../../styles/colorEngine'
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
      <div
        style={{
          position: 'absolute',
          left: x,
          top: 0,
          width: 1,
          height,
          background: 'var(--divider-strong)',
        }}
      />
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

// ─── VlChartOverviewScrubber (Draggable Window + Dual Resize Handles) ─
export function VlChartOverviewScrubber({
  start = 0,
  end = 1,
  minSpan = 0.08,
  onChange,
  className = '',
}: {
  start?: number
  end?: number
  minSpan?: number
  onChange?: (range: [number, number]) => void
  className?: string
}) {
  const trackRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<{
    pointerId: number
    mode: 'move' | 'left' | 'right'
    originU: number
    s0: number
    e0: number
  } | null>(null)

  const uFromEvent = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0) return 0
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
  }

  const startDrag = (mode: 'move' | 'left' | 'right', e: ReactPointerEvent<HTMLElement>) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    dragRef.current = {
      pointerId: e.pointerId,
      mode,
      originU: uFromEvent(e.clientX),
      s0: start,
      e0: end,
    }
  }

  const onMove = (e: ReactPointerEvent<HTMLElement>) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    const du = uFromEvent(e.clientX) - d.originU
    if (d.mode === 'move') {
      const span = d.e0 - d.s0
      const ns = Math.max(0, Math.min(1 - span, d.s0 + du))
      onChange?.([ns, ns + span])
    } else if (d.mode === 'left') {
      const ns = Math.max(0, Math.min(d.e0 - minSpan, d.s0 + du))
      onChange?.([ns, d.e0])
    } else {
      const ne = Math.min(1, Math.max(d.s0 + minSpan, d.e0 + du))
      onChange?.([d.s0, ne])
    }
  }

  const endDrag = (e: ReactPointerEvent<HTMLElement>) => {
    if (dragRef.current && dragRef.current.pointerId === e.pointerId) {
      dragRef.current = null
    }
  }

  return (
    <div
      ref={trackRef}
      className={`vl-scrubber ${className}`.trim()}
      data-no-drawer-gesture=""
      data-no-header-drag=""
      onClick={(e) => {
        if (dragRef.current) return
        const u = uFromEvent(e.clientX)
        const span = Math.max(minSpan, end - start)
        const ns = Math.max(0, Math.min(1 - span, u - span / 2))
        onChange?.([ns, ns + span])
      }}
    >
      <div
        className="vl-scrubber-window"
        style={{
          left: `${start * 100}%`,
          width: `${Math.max(4, (end - start) * 100)}%`,
        }}
        onPointerDown={(e) => startDrag('move', e)}
        onPointerMove={onMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <span
          className="vl-scrubber-handle is-left"
          onPointerDown={(e) => startDrag('left', e)}
          onPointerMove={onMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />
        <span
          className="vl-scrubber-handle is-right"
          onPointerDown={(e) => startDrag('right', e)}
          onPointerMove={onMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />
      </div>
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

// ─── VlQuadrantCanvas (1:1 HiDPI Affect Circumplex with Bilinear Wash) ─
export interface VlQuadrantCanvasProps {
  points?: readonly VlQuadrantPoint[]
  strokes?: readonly VlQuadrantStroke[]
  trajectoryNodes?: readonly VlQuadrantTrajectoryNode[]
  interactive?: boolean
  labels?: VlQuadrantLabels
  hint?: string
  showReadout?: boolean
  borderRadius?: number
  showBorder?: boolean
  height?: number
  onPointAdded?: (point: VlQuadrantPoint) => void
  onStrokeAdded?: (stroke: VlQuadrantStroke) => void
  onMetricsChange?: (metrics: VlQuadrantMetrics) => void
  className?: string
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function VlQuadrantCanvas({
  points = [],
  strokes = [],
  trajectoryNodes = [],
  interactive = true,
  labels,
  hint,
  showReadout = true,
  borderRadius = 0,
  showBorder = true,
  height = 250,
  onPointAdded,
  onStrokeAdded,
  onMetricsChange,
  className = '',
}: VlQuadrantCanvasProps) {
  const { resolvedTheme, paletteId, surfaceMode, effectiveMonetSeed } = useThemeMode()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const draftStrokeRef = useRef<VlQuadrantPoint[] | null>(null)
  const [resizeTick, setResizeTick] = useState(0)

  const metrics = useMemo(() => computeVlQuadrantMetrics({ points, strokes }), [points, strokes])

  useEffect(() => {
    onMetricsChange?.(metrics)
  }, [metrics, onMetricsChange])

  useEffect(() => {
    if (!canvasRef.current || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => setResizeTick((t) => t + 1))
    ro.observe(canvasRef.current)
    return () => ro.disconnect()
  }, [])

  const paint = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const width = canvas.clientWidth || 300
    const ctx = vlSetupHiDpiCanvas(canvas, width, height)
    if (!ctx) return

    const isDark = resolvedTheme === 'dark'
    const bg = vlResolveCssVar('--bg-editor', isDark ? '#18181B' : '#FDFCF9')
    const line = vlResolveCssVar('--divider-hairline', isDark ? '#2F2F34' : '#EAE7E0')
    const muted = vlResolveCssVar('--text-muted', isDark ? '#9A9893' : '#8C847B')
    const primary = vlResolveCssVar('--accent-primary', '#FA871E')
    const success = vlResolveCssVar('--accent-success', '#3E7F3E')
    const info = vlResolveCssVar('--accent-info', '#2A6FB0')
    const danger = vlResolveCssVar('--accent-danger', '#C84032')

    ctx.fillStyle = bg
    ctx.fillRect(0, 0, width, height)

    // 4-corner radial bilinear affect color wash
    const washAlpha = isDark ? 0.14 : 0.11
    const corners: Array<[number, number, string]> = [
      [0, 0, danger],
      [width, 0, success],
      [0, height, muted],
      [width, height, info],
    ]
    const rad = Math.hypot(width, height) * 0.62
    for (const [cx, cy, hex] of corners) {
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad)
      grad.addColorStop(0, rgba(hex, washAlpha))
      grad.addColorStop(1, rgba(hex, 0))
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, width, height)
    }

    // Center axes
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

    // Quadrant labels with semantic tint
    ctx.font = '600 11.5px system-ui, -apple-system, sans-serif'
    if (labels?.topLeft) {
      ctx.fillStyle = danger
      ctx.fillText(labels.topLeft, 12, 20)
    }
    if (labels?.topRight) {
      ctx.fillStyle = success
      const m = ctx.measureText(labels.topRight)
      ctx.fillText(labels.topRight, width - m.width - 12, 20)
    }
    if (labels?.bottomLeft) {
      ctx.fillStyle = muted
      ctx.fillText(labels.bottomLeft, 12, height - 12)
    }
    if (labels?.bottomRight) {
      ctx.fillStyle = info
      const m = ctx.measureText(labels.bottomRight)
      ctx.fillText(labels.bottomRight, width - m.width - 12, height - 12)
    }

    // Empty hint
    if (hint && metrics.isEmpty && !draftStrokeRef.current && trajectoryNodes.length === 0) {
      ctx.fillStyle = muted
      ctx.font = '500 12px system-ui, -apple-system, sans-serif'
      const m = ctx.measureText(hint)
      ctx.fillText(hint, (width - m.width) / 2, height / 2 + 4)
    }

    const palette = { primary, success, info, danger, textMuted: muted }

    const drawSmoothStroke = (pts: readonly VlQuadrantPoint[], dashed = false) => {
      if (pts.length < 2) return
      const mid = pts[Math.floor(pts.length / 2)]!
      const strokeColor = vlQuadrantColor(mid.x, mid.y, palette)
      ctx.save()
      ctx.strokeStyle = strokeColor
      ctx.lineWidth = 2.4
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      if (dashed) ctx.setLineDash([4, 4])
      ctx.beginPath()
      const p0 = toPx(pts[0]!)
      ctx.moveTo(p0.x, p0.y)
      for (let i = 1; i < pts.length - 1; i++) {
        const cur = toPx(pts[i]!)
        const next = toPx(pts[i + 1]!)
        ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + next.x) / 2, (cur.y + next.y) / 2)
      }
      const pLast = toPx(pts[pts.length - 1]!)
      ctx.lineTo(pLast.x, pLast.y)
      ctx.stroke()
      ctx.restore()
    }

    for (const s of strokes) drawSmoothStroke(s.points)
    if (draftStrokeRef.current && draftStrokeRef.current.length >= 2) {
      drawSmoothStroke(draftStrokeRef.current)
    }

    // Trajectory path & numbered dots
    if (trajectoryNodes.length > 0) {
      if (trajectoryNodes.length >= 2) {
        ctx.save()
        ctx.strokeStyle = rgba(primary, 0.55)
        ctx.lineWidth = 1.6
        ctx.setLineDash([4, 3])
        ctx.beginPath()
        trajectoryNodes.forEach((n, idx) => {
          const px = toPx({ x: n.valence, y: n.arousal })
          if (idx === 0) ctx.moveTo(px.x, px.y)
          else ctx.lineTo(px.x, px.y)
        })
        ctx.stroke()
        ctx.restore()
      }
      for (let i = 0; i < trajectoryNodes.length; i++) {
        const node = trajectoryNodes[i]!
        const px = toPx({ x: node.valence, y: node.arousal })
        const col = node.color ?? vlQuadrantColor(node.valence, node.arousal, palette)
        ctx.fillStyle = col
        ctx.beginPath()
        ctx.arc(px.x, px.y, i === trajectoryNodes.length - 1 ? 5.5 : 4, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = bg
        ctx.lineWidth = 1.5
        ctx.stroke()
      }
    }

    // Individual tapped points
    for (const pt of points) {
      const px = toPx(pt)
      ctx.fillStyle = vlQuadrantColor(pt.x, pt.y, palette)
      ctx.beginPath()
      ctx.arc(px.x, px.y, 5, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = bg
      ctx.lineWidth = 1.5
      ctx.stroke()
    }

    // Centroid crosshair & spread ring
    if (!metrics.isEmpty) {
      const c = toPx({ x: metrics.valence, y: metrics.arousal })
      const col = vlQuadrantColor(metrics.valence, metrics.arousal, palette)
      const spreadR = Math.max(12, metrics.spread * Math.min(width, height) * 0.42)
      ctx.fillStyle = rgba(col, 0.14)
      ctx.beginPath()
      ctx.arc(c.x, c.y, spreadR, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = col
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(c.x, c.y, spreadR, 0, Math.PI * 2)
      ctx.stroke()

      ctx.fillStyle = col
      ctx.beginPath()
      ctx.arc(c.x, c.y, 4, 0, Math.PI * 2)
      ctx.fill()
    }
  }, [
    height,
    hint,
    labels,
    metrics.arousal,
    metrics.isEmpty,
    metrics.spread,
    metrics.valence,
    points,
    resolvedTheme,
    strokes,
    trajectoryNodes,
  ])

  useEffect(() => {
    paint()
  }, [paint, resizeTick, paletteId, surfaceMode, effectiveMonetSeed])

  const pointFromEvent = (e: ReactPointerEvent<HTMLCanvasElement>): VlQuadrantPoint => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1
    const y = 1 - ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2
    return clampQuadrantPoint({ x, y })
  }

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <canvas
        ref={canvasRef}
        data-vl-header-drag-ignore="true"
        data-no-drawer-gesture=""
        data-no-header-drag=""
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
          paint()
        }}
        onPointerMove={(e) => {
          if (!interactive || !draftStrokeRef.current) return
          draftStrokeRef.current.push(pointFromEvent(e))
          paint()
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
          paint()
        }}
        onPointerCancel={() => {
          draftStrokeRef.current = null
          paint()
        }}
      />
      {showReadout && !metrics.isEmpty && (
        <span className="vl-quadrant-readout">
          V {metrics.valence >= 0 ? '+' : ''}
          {metrics.valence.toFixed(2)} · A {metrics.arousal >= 0 ? '+' : ''}
          {metrics.arousal.toFixed(2)}
        </span>
      )}
    </div>
  )
}
