/**
 * Valance UI — HTML Canvas2D Chart Drawing Utilities
 * Ported 1:1 from ValanceUIFlutter `lib/src/charts/vl_chart_canvas_utils.dart`.
 */

import { vlBuildTimeAxisTicks } from './vlChartMath'

export const VL_CHART_FONT_FAMILY =
  "'Microsoft YaHei UI', 'PingFang SC', 'Noto Sans SC', 'Segoe UI', Roboto, sans-serif"

export interface VlChartStageMetrics {
  chartW: number
  stageH: number
  padLeft: number
  padRight: number
  padTop: number
  padBottom: number
  plotW: number
  plotH: number
  baseY: number
  isNarrowChart: boolean
  viewRange: readonly [number, number]
  mapX: (timeH: number) => number
}

export function createVlChartStageMetrics(params: {
  chartW: number
  stageH: number
  padLeft: number
  padRight: number
  padTop: number
  padBottom: number
  plotW: number
  plotH: number
  isNarrowChart: boolean
  viewRange: readonly [number, number]
}): VlChartStageMetrics {
  const { padLeft, padTop, plotW, plotH, viewRange } = params
  const span = Math.max(1e-6, viewRange[1] - viewRange[0])
  return {
    ...params,
    baseY: padTop + plotH,
    mapX: (timeH: number) => padLeft + ((timeH - viewRange[0]) / span) * plotW,
  }
}

/**
 * Configures a Canvas element for crisp HiDPI rendering and returns the 2D
 * context already scaled by `devicePixelRatio`.
 */
export function vlSetupHiDpiCanvas(
  canvas: HTMLCanvasElement,
  cssWidth: number,
  cssHeight: number,
): CanvasRenderingContext2D | null {
  const dpr = typeof window !== 'undefined' ? Math.max(1, window.devicePixelRatio || 1) : 1
  const targetW = Math.max(1, Math.round(cssWidth * dpr))
  const targetH = Math.max(1, Math.round(cssHeight * dpr))
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW
    canvas.height = targetH
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return ctx
}

/** Reads a CSS custom property value from the given element (or document root). */
export function vlResolveCssVar(
  varName: string,
  fallback: string,
  el?: Element | null,
): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') return fallback
  const target = el ?? document.documentElement
  const raw = window.getComputedStyle(target).getPropertyValue(varName).trim()
  return raw || fallback
}

export function vlDrawChartText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: {
    color: string
    fontSize?: number
    fontWeight?: number | string
    fontFamily?: string
    align?: 'left' | 'center' | 'right'
    baseline?: CanvasTextBaseline
  },
): void {
  const size = options.fontSize ?? 11
  const weight = options.fontWeight ?? 500
  const family = options.fontFamily ?? VL_CHART_FONT_FAMILY
  ctx.save()
  ctx.font = `${weight} ${size}px ${family}`
  ctx.fillStyle = options.color
  ctx.textAlign = options.align ?? 'left'
  ctx.textBaseline = options.baseline ?? 'top'
  ctx.fillText(text, x, y)
  ctx.restore()
}

export function vlDrawDashedLine(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  color: string,
  options?: { lineWidth?: number; dash?: number; gap?: number },
): void {
  ctx.save()
  ctx.beginPath()
  ctx.setLineDash([options?.dash ?? 4, options?.gap ?? 3])
  ctx.strokeStyle = color
  ctx.lineWidth = options?.lineWidth ?? 1
  ctx.moveTo(ax, ay)
  ctx.lineTo(bx, by)
  ctx.stroke()
  ctx.restore()
}

export function vlDrawDashedPath(
  ctx: CanvasRenderingContext2D,
  points: ReadonlyArray<readonly [number, number]>,
  color: string,
  options?: { lineWidth?: number; dash?: number; gap?: number },
): void {
  if (points.length < 2) return
  ctx.save()
  ctx.beginPath()
  ctx.setLineDash([options?.dash ?? 5, options?.gap ?? 4])
  ctx.strokeStyle = color
  ctx.lineWidth = options?.lineWidth ?? 1.5
  ctx.moveTo(points[0]![0], points[0]![1])
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i]![0], points[i]![1])
  }
  ctx.stroke()
  ctx.restore()
}

export function vlBuildChartLinePoints(
  timeH: readonly number[],
  values: readonly number[],
  indices: readonly number[],
  mapX: (t: number) => number,
  mapY: (v: number) => number,
): Array<[number, number]> {
  const out: Array<[number, number]> = []
  for (let k = 0; k < indices.length; k++) {
    const idx = indices[k]!
    out.push([mapX(timeH[idx]!), mapY(values[idx]!)])
  }
  return out
}

export function vlStrokeChartLine(
  ctx: CanvasRenderingContext2D,
  points: ReadonlyArray<readonly [number, number]>,
  color: string,
  lineWidth = 2,
): void {
  if (points.length < 2) return
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(points[0]![0], points[0]![1])
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i]![0], points[i]![1])
  }
  ctx.strokeStyle = color
  ctx.lineWidth = lineWidth
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.restore()
}

export function vlDrawChartTimeAxisTicks(params: {
  ctx: CanvasRenderingContext2D
  viewRange: readonly [number, number]
  padLeft: number
  plotW: number
  baseY: number
  isMobile: boolean
  dividerStrongColor: string
  textPrimaryColor: string
  textMutedColor: string
  monthTickFormatter?: (month: number) => string
}): void {
  const {
    ctx,
    viewRange,
    padLeft,
    plotW,
    baseY,
    isMobile,
    dividerStrongColor,
    textPrimaryColor,
    textMutedColor,
    monthTickFormatter,
  } = params
  const xTicks = vlBuildTimeAxisTicks(
    viewRange[0],
    viewRange[1],
    padLeft,
    plotW,
    isMobile,
    monthTickFormatter,
  )
  ctx.save()
  ctx.strokeStyle = dividerStrongColor
  ctx.lineWidth = 1
  for (const xt of xTicks) {
    ctx.beginPath()
    ctx.moveTo(xt.x, baseY)
    ctx.lineTo(xt.x, baseY + 4)
    ctx.stroke()
    vlDrawChartText(ctx, xt.label, xt.x, baseY + 6, {
      color: xt.isMajor ? textPrimaryColor : textMutedColor,
      fontSize: 10.5,
      fontWeight: xt.isMajor ? 700 : 500,
      align: 'center',
    })
  }
  ctx.restore()
}

export function vlDrawChartNowLine(params: {
  ctx: CanvasRenderingContext2D
  nowX: number
  padTop: number
  baseY: number
  color: string
}): void {
  vlDrawDashedLine(params.ctx, params.nowX, params.padTop, params.nowX, params.baseY, params.color, {
    lineWidth: 1.5,
    dash: 4,
    gap: 3,
  })
}

export function vlDrawChartNowPill(params: {
  ctx: CanvasRenderingContext2D
  nowX: number
  padLeft: number
  plotW: number
  padTop: number
  label: string
  fillColor: string
  textColor: string
}): void {
  const { ctx, nowX, padLeft, plotW, padTop, label, fillColor, textColor } = params
  const nx = Math.max(padLeft + 24, Math.min(padLeft + plotW - 24, nowX))
  const w = 38
  const h = 17
  const r = 8.5
  const rx = nx - w / 2
  const ry = padTop - 10 - h / 2

  ctx.save()
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(rx, ry, w, h, r)
  } else {
    ctx.moveTo(rx + r, ry)
    ctx.lineTo(rx + w - r, ry)
    ctx.arcTo(rx + w, ry, rx + w, ry + r, r)
    ctx.lineTo(rx + w, ry + h - r)
    ctx.arcTo(rx + w, ry + h, rx + w - r, ry + h, r)
    ctx.lineTo(rx + r, ry + h)
    ctx.arcTo(rx, ry + h, rx, ry + h - r, r)
    ctx.lineTo(rx, ry + r)
    ctx.arcTo(rx, ry, rx + r, ry, r)
    ctx.closePath()
  }
  ctx.fillStyle = fillColor
  ctx.fill()
  ctx.restore()

  vlDrawChartText(ctx, label, nx, padTop - 10, {
    color: textColor,
    fontSize: 9.5,
    fontWeight: 800,
    align: 'center',
    baseline: 'middle',
  })
}

export function vlChartXToTimeH(
  localX: number,
  padLeft: number,
  plotW: number,
  viewRange: readonly [number, number],
): number {
  const frac = Math.max(0, Math.min(1, (localX - padLeft) / Math.max(1e-6, plotW)))
  return viewRange[0] + frac * (viewRange[1] - viewRange[0])
}

export function vlComputeWheelZoomRange(params: {
  deltaY: number
  localX: number
  padLeft: number
  plotW: number
  viewRange: readonly [number, number]
  maxSpanHours: number
}): [number, number] {
  const { deltaY, localX, padLeft, plotW, viewRange, maxSpanHours } = params
  const anchorH = vlChartXToTimeH(localX, padLeft, plotW, viewRange)
  const span = viewRange[1] - viewRange[0]
  const factor = deltaY > 0 ? 1.18 : 1.0 / 1.18
  const nextSpan = Math.max(2.0, Math.min(maxSpanHours, span * factor))
  const frac = (anchorH - viewRange[0]) / Math.max(1e-6, span)
  const nextMin = anchorH - frac * nextSpan
  return [nextMin, nextMin + nextSpan]
}
