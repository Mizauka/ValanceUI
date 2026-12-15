/**
 * Valance UI — Analytical Spring Physics & Rubber-Band Math
 * Ported 1:1 from ValanceUIFlutter `lib/src/theme/vl_spring.dart`.
 */

export interface VlSpringSpec {
  mass?: number
  stiffness?: number
  damping?: number
  ratio?: number
  /** Duration in milliseconds (paired with `bounce`). */
  duration?: number
  /** Bounce factor (-1..1; 0 = critically damped, >0 = underdamped). */
  bounce?: number
}

export interface VlSpringResolved {
  mass: number
  stiffness: number
  damping: number
}

export function resolveSpringSpec(spec: VlSpringSpec): VlSpringResolved {
  if (typeof spec.duration === 'number') {
    const durationSec = Math.max(0.01, spec.duration / 1000)
    const bounce = Math.max(-0.95, Math.min(0.95, spec.bounce ?? 0))
    const mass = spec.mass ?? 1
    const omega = (2 * Math.PI) / durationSec
    const stiffness = mass * omega * omega
    const zeta = bounce >= 0 ? 1 - bounce : 1 / (1 + bounce)
    const damping = 2 * zeta * Math.sqrt(stiffness * mass)
    return { mass, stiffness, damping }
  }
  const mass = spec.mass ?? 1
  const stiffness = spec.stiffness ?? 340
  const damping =
    typeof spec.damping === 'number'
      ? spec.damping
      : 2 * (spec.ratio ?? 0.86) * Math.sqrt(stiffness * mass)
  return { mass, stiffness, damping }
}

/**
 * Asymptotic Apple-style rubber-band resistance: strictly monotonic,
 * bounded by `limit`, zero discontinuity at 0.
 */
export function vlRubberBand(overshoot: number, limit: number, coefficient = 0.55): number {
  if (overshoot === 0 || limit <= 0) return 0
  const abs = Math.abs(overshoot)
  const dampened = limit * (1 - 1 / ((abs * coefficient) / limit + 1))
  return overshoot >= 0 ? dampened : -dampened
}

/** Inverse of `vlRubberBand`: maps clamped stretch back to raw overshoot. */
export function vlOvershootOf(stretch: number, extent: number, coefficient = 0.55): number {
  if (stretch === 0 || extent <= 0) return 0
  const abs = Math.min(Math.abs(stretch), extent * 0.999)
  const raw = (extent * abs) / (coefficient * (extent - abs))
  return stretch >= 0 ? raw : -raw
}

/** Hyperbolic tangent saturation helper `tanh(v)` bounded in (-1, 1). */
export function vlSaturate(value: number): number {
  return Math.tanh(value)
}

export const VL_SPRINGS = {
  follow: { mass: 1, stiffness: 1024, ratio: 0.9 } satisfies VlSpringSpec,
  travel: { duration: 380, bounce: 0.14 } satisfies VlSpringSpec,
  pagerSlide: { duration: 320, bounce: 0.0 } satisfies VlSpringSpec,
  press: { mass: 1, stiffness: 340, ratio: 0.86 } satisfies VlSpringSpec,
  edgeReturn: { duration: 280, bounce: 0.0 } satisfies VlSpringSpec,
  lift: { duration: 220, bounce: 0.0 } satisfies VlSpringSpec,
  jelly: { mass: 1, stiffness: 160, ratio: 0.72 } satisfies VlSpringSpec,
  track: { duration: 110, bounce: 0.0 } satisfies VlSpringSpec,
  drawerFollow: { duration: 55, bounce: 0.0 } satisfies VlSpringSpec,
  drawerRelease: { duration: 380, bounce: 0.0 } satisfies VlSpringSpec,
  pane: { duration: 300, bounce: 0.0 } satisfies VlSpringSpec,
  sheet: { mass: 3, stiffness: 1000, ratio: 1.0 } satisfies VlSpringSpec,
} as const

export const vlSheetProjectionTime = 0.099
export const vlSheetSettleTolerance = { distance: 0.5, velocity: 10 } as const

function evaluateSpringState(
  resolved: VlSpringResolved,
  x0: number,
  v0: number,
  t: number,
): { x: number; v: number; a: number } {
  const { mass: m, stiffness: k, damping: c } = resolved
  const omega0 = Math.sqrt(k / m)
  const zeta = c / (2 * Math.sqrt(k * m))

  let x: number
  let v: number

  if (zeta < 1 - 1e-4) {
    // Underdamped
    const wd = omega0 * Math.sqrt(1 - zeta * zeta)
    const decay = Math.exp(-zeta * omega0 * t)
    const cos = Math.cos(wd * t)
    const sin = Math.sin(wd * t)
    const B = (v0 + zeta * omega0 * x0) / wd
    x = decay * (x0 * cos + B * sin)
    v = decay * ((-zeta * omega0 * x0 + B * wd) * cos - (x0 * wd + zeta * omega0 * B) * sin)
  } else if (zeta > 1 + 1e-4) {
    // Overdamped
    const root = Math.sqrt(zeta * zeta - 1)
    const r1 = -omega0 * (zeta - root)
    const r2 = -omega0 * (zeta + root)
    const c2 = (v0 - r1 * x0) / (r2 - r1)
    const c1 = x0 - c2
    const e1 = Math.exp(r1 * t)
    const e2 = Math.exp(r2 * t)
    x = c1 * e1 + c2 * e2
    v = c1 * r1 * e1 + c2 * r2 * e2
  } else {
    // Critically damped
    const decay = Math.exp(-omega0 * t)
    const c2 = v0 + omega0 * x0
    x = decay * (x0 + c2 * t)
    v = decay * (c2 - omega0 * (x0 + c2 * t))
  }

  const a = (-k * x - c * v) / m
  return { x, v, a }
}

export type VlSpringListener = (value: number, velocity: number, acceleration: number) => void

/**
 * Continuous velocity-preserving analytical spring driver backed by `requestAnimationFrame`.
 * Safe in SSR / headless test environments (snaps deterministically if rAF is unavailable).
 */
export class VlSpring {
  private _value: number
  private _target: number
  private _velocity = 0
  private _acceleration = 0
  private _rest: number
  private _velRest: number
  private _rafId: number | null = null
  private _startTime = 0
  private _startOffset = 0
  private _startVelocity = 0
  private _resolved: VlSpringResolved | null = null
  private _endsOnArrival = false
  private _onComplete: (() => void) | null = null
  private _listeners = new Set<VlSpringListener>()
  private _disposed = false

  constructor(initialValue = 0, options?: { rest?: number; velocityRest?: number }) {
    this._value = initialValue
    this._target = initialValue
    this._rest = options?.rest ?? 1e-3
    this._velRest = options?.velocityRest ?? this._rest * 20
  }

  get value(): number {
    return this._value
  }

  get target(): number {
    return this._target
  }

  get velocity(): number {
    return this._velocity
  }

  get acceleration(): number {
    return this._acceleration
  }

  get isAnimating(): boolean {
    return this._rafId !== null
  }

  subscribe(listener: VlSpringListener): () => void {
    this._listeners.add(listener)
    return () => {
      this._listeners.delete(listener)
    }
  }

  private emit(): void {
    for (const fn of this._listeners) {
      fn(this._value, this._velocity, this._acceleration)
    }
  }

  private cancelFrame(): void {
    if (this._rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._rafId)
    }
    this._rafId = null
  }

  jumpTo(value: number): void {
    this.cancelFrame()
    this._value = value
    this._target = value
    this._velocity = 0
    this._acceleration = 0
    this._resolved = null
    this._onComplete = null
    this.emit()
  }

  stop(): void {
    this.cancelFrame()
    this._target = this._value
    this._velocity = 0
    this._acceleration = 0
    this._resolved = null
    this._onComplete = null
  }

  springTo(
    target: number,
    spec: VlSpringSpec,
    options?: { velocity?: number; endsOnArrival?: boolean; onComplete?: () => void },
  ): void {
    if (this._disposed) return
    const v0 = options?.velocity ?? this._velocity
    const dx = this._value - target
    if (Math.abs(dx) < this._rest && Math.abs(v0) < this._velRest) {
      this.jumpTo(target)
      options?.onComplete?.()
      return
    }
    if (typeof requestAnimationFrame !== 'function' || typeof performance === 'undefined') {
      this.jumpTo(target)
      options?.onComplete?.()
      return
    }

    this.cancelFrame()
    this._target = target
    this._startOffset = dx
    this._startVelocity = v0
    this._resolved = resolveSpringSpec(spec)
    this._endsOnArrival = options?.endsOnArrival ?? false
    this._onComplete = options?.onComplete ?? null
    this._startTime = performance.now()

    const tick = (now: number) => {
      if (this._disposed || !this._resolved) return
      const dt = Math.max(0, (now - this._startTime) / 1000)
      const { x, v, a } = evaluateSpringState(
        this._resolved,
        this._startOffset,
        this._startVelocity,
        dt,
      )
      const nextVal = this._target + x
      const crossedTarget =
        this._endsOnArrival &&
        dt > 0 &&
        this._startOffset !== 0 &&
        Math.sign(x) !== Math.sign(this._startOffset)

      if (
        crossedTarget ||
        (Math.abs(x) <= this._rest && Math.abs(v) <= this._velRest) ||
        dt > 6
      ) {
        const done = this._onComplete
        this.jumpTo(this._target)
        done?.()
        return
      }

      this._value = nextVal
      this._velocity = v
      this._acceleration = a
      this.emit()
      this._rafId = requestAnimationFrame(tick)
    }

    this._rafId = requestAnimationFrame(tick)
  }

  dispose(): void {
    this._disposed = true
    this.cancelFrame()
    this._listeners.clear()
    this._onComplete = null
  }
}

export function vlLaunchSheetSpring(
  spring: VlSpring,
  target: number,
  options?: { velocity?: number; onComplete?: () => void },
): void {
  spring.springTo(target, VL_SPRINGS.sheet, {
    velocity: options?.velocity,
    onComplete: options?.onComplete,
  })
}
