/**
 * Valance UI — 2D Affect Circumplex (Valence × Arousal) Quadrant Math
 * Ported 1:1 from ValanceUIFlutter `lib/src/charts/vl_quadrant_math.dart`.
 */

import { hexToRgb, rgbToHex } from '../../styles/colorEngine'

export interface VlQuadrantPoint {
  x: number
  y: number
}

export interface VlQuadrantStroke {
  points: VlQuadrantPoint[]
}

export type VlQuadrantZone =
  | 'highPositive'
  | 'lowPositive'
  | 'highNegative'
  | 'lowNegative'
  | 'neutral'

export interface VlQuadrantMetrics {
  valence: number
  arousal: number
  /** Radial RMS dispersion in `[0, 1]`. */
  spread: number
  sampleCount: number
  isEmpty: boolean
  intensity: number
  zone: VlQuadrantZone
}

export interface VlQuadrantTrajectoryNode {
  valence: number
  arousal: number
  spread?: number
  label: string
  subtitle?: string
  color?: string
}

export interface VlQuadrantLabels {
  topRight?: string
  bottomRight?: string
  topLeft?: string
  bottomLeft?: string
  xPositive?: string
  xNegative?: string
  yPositive?: string
  yNegative?: string
  emptyHint?: string
}

export function clampQuadrantPoint(p: VlQuadrantPoint): VlQuadrantPoint {
  return {
    x: Math.max(-1, Math.min(1, p.x)),
    y: Math.max(-1, Math.min(1, p.y)),
  }
}

export function quadrantDistance(a: VlQuadrantPoint, b: VlQuadrantPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function classifyVlQuadrantZone(
  valence: number,
  arousal: number,
  neutralRadius = 0.16,
): VlQuadrantZone {
  if (Math.hypot(valence, arousal) < neutralRadius) {
    return 'neutral'
  }
  if (valence >= 0 && arousal >= 0) return 'highPositive'
  if (valence >= 0 && arousal < 0) return 'lowPositive'
  if (valence < 0 && arousal >= 0) return 'highNegative'
  return 'lowNegative'
}

/**
 * Resamples a freehand stroke at uniform arc-length intervals so slow drawing
 * segments do not disproportionately bias the centroid or spread.
 */
export function resampleQuadrantStroke(
  stroke: VlQuadrantStroke,
  options?: { step?: number; maxSamples?: number },
): VlQuadrantPoint[] {
  const step = options?.step ?? 0.06
  const maxSamples = options?.maxSamples ?? 96
  if (!stroke.points.length) return []
  if (stroke.points.length === 1) return [clampQuadrantPoint(stroke.points[0]!)]

  const pts = stroke.points.map(clampQuadrantPoint)
  let totalLength = 0
  for (let i = 1; i < pts.length; i++) {
    totalLength += quadrantDistance(pts[i - 1]!, pts[i]!)
  }
  if (totalLength < 1e-6) {
    return [pts[0]!]
  }

  const effectiveStep = Math.max(step, totalLength / Math.max(1, maxSamples - 1))
  const out: VlQuadrantPoint[] = [pts[0]!]
  let accum = 0

  for (let i = 1; i < pts.length; i++) {
    let prev = pts[i - 1]!
    const curr = pts[i]!
    let segLen = quadrantDistance(prev, curr)
    if (segLen < 1e-9) continue

    while (accum + segLen >= effectiveStep && out.length < maxSamples) {
      const remain = effectiveStep - accum
      const t = Math.max(0, Math.min(1, remain / segLen))
      const sample: VlQuadrantPoint = {
        x: prev.x + (curr.x - prev.x) * t,
        y: prev.y + (curr.y - prev.y) * t,
      }
      out.push(sample)
      prev = sample
      segLen = quadrantDistance(prev, curr)
      accum = 0
    }
    accum += segLen
  }

  if (out.length < maxSamples && quadrantDistance(out[out.length - 1]!, pts[pts.length - 1]!) > 1e-4) {
    out.push(pts[pts.length - 1]!)
  }
  return out
}

export const ZERO_QUADRANT_METRICS: VlQuadrantMetrics = {
  valence: 0,
  arousal: 0,
  spread: 0,
  sampleCount: 0,
  isEmpty: true,
  intensity: 0,
  zone: 'neutral',
}

/**
 * Computes the affect centroid `(valence, arousal)` and normalized radial RMS
 * dispersion (`spread`) from discrete tap points and freehand strokes.
 */
export function computeVlQuadrantMetrics(params: {
  points?: readonly VlQuadrantPoint[]
  strokes?: readonly VlQuadrantStroke[]
}): VlQuadrantMetrics {
  const samples: VlQuadrantPoint[] = []
  for (const p of params.points ?? []) {
    samples.push(clampQuadrantPoint(p))
  }
  for (const s of params.strokes ?? []) {
    samples.push(...resampleQuadrantStroke(s))
  }
  if (samples.length === 0) return ZERO_QUADRANT_METRICS

  let sumX = 0
  let sumY = 0
  for (const s of samples) {
    sumX += s.x
    sumY += s.y
  }
  const cx = Math.max(-1, Math.min(1, sumX / samples.length))
  const cy = Math.max(-1, Math.min(1, sumY / samples.length))

  if (samples.length === 1) {
    return {
      valence: cx,
      arousal: cy,
      spread: 0,
      sampleCount: 1,
      isEmpty: false,
      intensity: Math.min(1, Math.hypot(cx, cy)),
      zone: classifyVlQuadrantZone(cx, cy),
    }
  }

  let sumSqDist = 0
  for (const s of samples) {
    const dx = s.x - cx
    const dy = s.y - cy
    sumSqDist += dx * dx + dy * dy
  }
  const spread = Math.max(0, Math.min(1, Math.sqrt(sumSqDist / samples.length)))

  return {
    valence: cx,
    arousal: cy,
    spread,
    sampleCount: samples.length,
    isEmpty: false,
    intensity: Math.min(1, Math.hypot(cx, cy)),
    zone: classifyVlQuadrantZone(cx, cy),
  }
}

export interface VlQuadrantPalette {
  primary: string
  success: string
  info: string
  danger: string
  textMuted: string
}

function lerpHex(a: string, b: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t))
  const ra = hexToRgb(a)
  const rb = hexToRgb(b)
  return rgbToHex({
    r: Math.round(ra.r + (rb.r - ra.r) * clamped),
    g: Math.round(ra.g + (rb.g - ra.g) * clamped),
    b: Math.round(ra.b + (rb.b - ra.b) * clamped),
  })
}

/**
 * Maps a `(valence, arousal)` coordinate to a bilinearly interpolated semantic
 * hex color calibrated to the active Valance palette.
 */
export function vlQuadrantColor(
  valence: number,
  arousal: number,
  palette: VlQuadrantPalette,
): string {
  const zone = classifyVlQuadrantZone(valence, arousal, 0.12)
  if (zone === 'neutral') return palette.primary

  const v = Math.max(-1, Math.min(1, valence))
  const a = Math.max(-1, Math.min(1, arousal))

  const topRight = palette.success
  const bottomRight = palette.info
  const topLeft = palette.danger
  const bottomLeft = lerpHex(palette.primary, palette.textMuted, 0.35)

  const tx = (v + 1) * 0.5
  const ty = (a + 1) * 0.5
  const bottom = lerpHex(bottomLeft, bottomRight, tx)
  const top = lerpHex(topLeft, topRight, tx)
  return lerpHex(bottom, top, ty)
}
