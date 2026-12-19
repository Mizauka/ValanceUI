/**
 * Valance UI — Time-Series Chart Math Utilities
 * Ported 1:1 from ValanceUIFlutter `lib/src/charts/vl_chart_math.dart`.
 */

export interface VlTimeTick {
  timeH: number
  x: number
  label: string
  isMajor: boolean
}

const NICE_TIME_STEPS_H = [
  0.5,
  1.0,
  2.0,
  3.0,
  4.0,
  6.0,
  12.0,
  24.0,
  48.0,
  72.0,
  120.0,
  168.0,
  336.0,
  720.0,
] as const

/**
 * Computes human-readable adaptive time-axis ticks across `[minH, maxH]`
 * (epoch hours) mapped onto `[padLeft, padLeft + plotW]`.
 */
export function vlBuildTimeAxisTicks(
  minH: number,
  maxH: number,
  padLeft: number,
  plotW: number,
  isMobile: boolean,
  monthTickFormatter: (month: number) => string = (m) => `${m}/1`,
): VlTimeTick[] {
  const spanH = Math.max(0.5, maxH - minH)
  const targetCount = isMobile ? 4 : Math.max(5, Math.floor(plotW / 115))
  const rawStep = spanH / targetCount
  let stepH = Math.ceil(rawStep / 24.0) * 24.0
  for (const s of NICE_TIME_STEPS_H) {
    if (s >= rawStep) {
      stepH = s
      break
    }
  }

  // JavaScript getTimezoneOffset() is UTC - local in minutes (same sign as Flutter's -timeZoneOffset.inMinutes)
  const tzOffsetH = new Date().getTimezoneOffset() / 60.0
  const localMin = minH - tzOffsetH
  const firstLocal = Math.ceil(localMin / stepH) * stepH
  const firstH = firstLocal + tzOffsetH

  const mapX = (t: number) => padLeft + ((t - minH) / spanH) * plotW
  const ticks: VlTimeTick[] = []
  let prevDay = -1

  for (let t = firstH; t <= maxH + 1e-6; t += stepH) {
    const x = mapX(t)
    if (x < padLeft - 2 || x > padLeft + plotW + 2) continue
    const dt = new Date(Math.round(t * 3600000.0))
    const year = dt.getFullYear()
    const month = dt.getMonth() + 1
    const day = dt.getDate()
    const dayKey = year * 10000 + month * 100 + day
    const isNewDay = dayKey !== prevDay
    prevDay = dayKey

    let label: string
    if (stepH < 24) {
      const hh = String(dt.getHours()).padStart(2, '0')
      const mm = String(dt.getMinutes()).padStart(2, '0')
      label = isNewDay ? `${month}/${day} ${hh}:${mm}` : `${hh}:${mm}`
    } else if (day === 1) {
      label = monthTickFormatter(month)
    } else {
      label = `${month}/${day}`
    }
    ticks.push({ timeH: t, x, label, isMajor: day === 1 })
  }
  return ticks
}

/**
 * Min-max bucket decimation preserving peaks and troughs within `[minH, maxH]`.
 */
export function vlDecimateVisibleIndices(
  timeH: readonly number[],
  values: readonly number[],
  minH: number,
  maxH: number,
  plotW: number,
): number[] {
  const margin = (maxH - minH) * 0.08
  const lo = minH - margin
  const hi = maxH + margin

  let start = 0
  while (start < timeH.length && timeH[start]! < lo) {
    start++
  }
  let end = start
  while (end < timeH.length && timeH[end]! <= hi) {
    end++
  }
  if (end < timeH.length) end++

  const count = end - start
  if (count <= 0) return []

  const maxBuckets = Math.max(180, Math.min(420, Math.ceil(plotW * 0.85)))
  if (count <= maxBuckets * 2) {
    const out: number[] = new Array(count)
    for (let k = 0; k < count; k++) out[k] = start + k
    return out
  }

  const out: number[] = [start]
  const bucketSize = count / maxBuckets
  for (let b = 0; b < maxBuckets; b++) {
    const bStart = start + Math.floor(b * bucketSize)
    const bEnd = Math.min(end, start + Math.floor((b + 1) * bucketSize))
    if (bStart >= bEnd) continue
    let minIdx = bStart
    let maxIdx = bStart
    let minV = values[bStart]!
    let maxV = minV
    for (let i = bStart + 1; i < bEnd; i++) {
      const v = values[i]!
      if (v < minV) {
        minV = v
        minIdx = i
      }
      if (v > maxV) {
        maxV = v
        maxIdx = i
      }
    }
    if (minIdx <= maxIdx) {
      if (out[out.length - 1] !== minIdx) out.push(minIdx)
      if (maxIdx !== minIdx) out.push(maxIdx)
    } else {
      if (out[out.length - 1] !== maxIdx) out.push(maxIdx)
      out.push(minIdx)
    }
  }
  if (out[out.length - 1] !== end - 1) out.push(end - 1)
  return out
}

/** Rounds `val` up to an aesthetically clean Y-axis upper bound. */
export function vlNiceCeil(val: number): number {
  if (!Number.isFinite(val) || val <= 0) return 100.0
  const mag = Math.pow(10, Math.floor(Math.log10(val)))
  const norm = val / mag
  const step =
    norm <= 1.0
      ? 1.0
      : norm <= 1.2
        ? 1.2
        : norm <= 1.5
          ? 1.5
          : norm <= 2.0
            ? 2.0
            : norm <= 2.5
              ? 2.5
              : norm <= 3.0
                ? 3.0
                : norm <= 4.0
                  ? 4.0
                  : norm <= 5.0
                    ? 5.0
                    : norm <= 6.0
                      ? 6.0
                      : norm <= 8.0
                        ? 8.0
                        : 10.0
  return step * mag
}

export function vlArrayMax(arr: readonly number[]): number {
  let max = 0
  for (let i = 0; i < arr.length; i++) {
    const v = arr[i]!
    if (v > max) max = v
  }
  return max
}

export function vlFormatChartValue(v: number): string {
  if (v >= 1000) return v.toFixed(0)
  if (v >= 100) return v.toFixed(1)
  if (v >= 10) return v.toFixed(1)
  if (v >= 1) return v.toFixed(2)
  return v.toFixed(3)
}
