/**
 * Valance UI — Analytical Spring Physics & Rubber-Band Math
 * Ported 1:1 from ValanceUIFlutter `lib/src/theme/vl_spring.dart`.
 *
 * Uses a single shared VSync `requestAnimationFrame` scheduler so:
 *  - Continuous `springTo()` retargets on 125–1000Hz pointermove NEVER cancel
 *    or starve the active animation loop.
 *  - Idle springs advance by one display frame step on their very first VSync
 *    tick (zero 0ms startup stall).
 *  - Multi-spring controls can flush DOM updates ONCE per VSync frame via
 *    `scheduleSpringBatch()` with zero Vue VDOM re-render thrashing.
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

// ─── Shared Global VSync Spring Scheduler ────────────────────────────
interface SteppableSpring {
  _stepFrame(nowSec: number, frameStepSec: number): boolean
}

const activeSprings = new Set<SteppableSpring>()
const pendingBatchFlushes = new Set<() => void>()
let schedulerRafId: number | null = null
let lastVSyncSec = 0
let measuredFrameStepSec = 1 / 60
let inStepPhase = false

function runSchedulerFrame(timestampMs: number): void {
  schedulerRafId = null
  const nowSec = timestampMs / 1000
  if (lastVSyncSec > 0) {
    const rawDt = nowSec - lastVSyncSec
    if (rawDt >= 0.002 && rawDt <= 0.05) {
      // Exponential moving average so 60Hz / 120Hz / 144Hz / 240Hz lock smoothly
      measuredFrameStepSec = measuredFrameStepSec * 0.75 + rawDt * 0.25
    }
  }
  lastVSyncSec = nowSec

  inStepPhase = true
  // Snapshot array because springs may remove themselves or add siblings while stepping
  const list = Array.from(activeSprings)
  for (let i = 0; i < list.length; i++) {
    const spring = list[i]!
    if (!activeSprings.has(spring)) continue
    const keepRunning = spring._stepFrame(nowSec, measuredFrameStepSec)
    if (!keepRunning) {
      activeSprings.delete(spring)
    }
  }
  inStepPhase = false

  if (pendingBatchFlushes.size > 0) {
    const flushes = Array.from(pendingBatchFlushes)
    pendingBatchFlushes.clear()
    for (let i = 0; i < flushes.length; i++) {
      flushes[i]!()
    }
  }

  if (activeSprings.size > 0 || pendingBatchFlushes.size > 0) {
    schedulerRafId = requestAnimationFrame(runSchedulerFrame)
  } else {
    lastVSyncSec = 0
  }
}

function ensureSchedulerRunning(): void {
  if (schedulerRafId !== null) return
  if (typeof requestAnimationFrame !== 'function') return
  schedulerRafId = requestAnimationFrame(runSchedulerFrame)
}

/**
 * Schedules a single per-VSync-frame flush callback. When multiple `VlSpring`
 * instances belonging to the same widget step in the same frame, calling
 * `scheduleSpringBatch(flush)` from each spring listener guarantees `flush`
 * executes **at most once per display frame**, right after all springs advance.
 */
export function scheduleSpringBatch(flush: () => void): void {
  if (inStepPhase) {
    pendingBatchFlushes.add(flush)
    return
  }
  if (typeof requestAnimationFrame !== 'function') {
    flush()
    return
  }
  pendingBatchFlushes.add(flush)
  ensureSchedulerRunning()
}

export function cancelSpringBatch(flush: () => void): void {
  pendingBatchFlushes.delete(flush)
}

/**
 * Continuous velocity-preserving analytical spring driver backed by the shared
 * VSync scheduler. Mirrors Flutter `VlSpring`:
 * - Retargeting an active spring NEVER cancels or restarts rAF.
 * - Idle springs advance by 1 full display frame on their first tick.
 * - Safe in SSR / headless environments (snaps deterministically if rAF is absent).
 */
export class VlSpring implements SteppableSpring {
  private _value: number
  private _target: number
  private _velocity = 0
  private _acceleration = 0
  private _rest: number
  private _velRest: number
  private _active = false
  private _firstTick = false
  private _nowSec = 0
  private _startSec = 0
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
    return this._active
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

  private deactivate(): void {
    if (!this._active) return
    this._active = false
    activeSprings.delete(this)
  }

  jumpTo(value: number): void {
    this.deactivate()
    this._value = value
    this._target = value
    this._velocity = 0
    this._acceleration = 0
    this._resolved = null
    this._onComplete = null
    this._firstTick = false
    this.emit()
  }

  stop(): void {
    this.deactivate()
    this._target = this._value
    this._velocity = 0
    this._acceleration = 0
    this._resolved = null
    this._onComplete = null
    this._firstTick = false
  }

  springTo(
    target: number,
    spec: VlSpringSpec,
    options?: { velocity?: number; endsOnArrival?: boolean; onComplete?: () => void },
  ): void {
    if (this._disposed) return
    const resolved = resolveSpringSpec(spec)
    const omega = Math.sqrt(resolved.stiffness / resolved.mass)
    const velTol = Math.max(this._velRest, this._rest * omega)
    const v0 = options?.velocity ?? this._velocity
    const dx = this._value - target

    if (Math.abs(dx) <= this._rest && Math.abs(v0) <= velTol) {
      this.jumpTo(target)
      options?.onComplete?.()
      return
    }

    if (typeof requestAnimationFrame !== 'function') {
      this.jumpTo(target)
      options?.onComplete?.()
      return
    }

    this._target = target
    this._startOffset = dx
    this._startVelocity = v0
    this._resolved = resolved
    this._endsOnArrival = options?.endsOnArrival ?? false
    this._onComplete = options?.onComplete ?? null

    if (this._active) {
      // CRITICAL: Never cancel or restart the VSync ticker on continuous retargets!
      // Mirror Flutter VlSpring: `_start = _now` so the very next VSync frame
      // advances by a full real display interval with preserved momentum.
      if (!this._firstTick) {
        this._startSec = this._nowSec
      }
      return
    }

    this._active = true
    this._firstTick = true
    this._nowSec = 0
    this._startSec = 0
    activeSprings.add(this)
    ensureSchedulerRunning()
  }

  /** @internal Invoked by the shared VSync SpringScheduler. */
  _stepFrame(nowSec: number, frameStepSec: number): boolean {
    if (this._disposed || !this._resolved) {
      this._active = false
      return false
    }

    this._nowSec = nowSec
    if (this._firstTick) {
      this._firstTick = false
      this._startSec = nowSec - frameStepSec
    }

    const dt = Math.max(frameStepSec * 0.25, nowSec - this._startSec)
    const { x, v, a } = evaluateSpringState(
      this._resolved,
      this._startOffset,
      this._startVelocity,
      dt,
    )
    const nextVal = this._target + x
    const crossedTarget =
      this._endsOnArrival &&
      this._startOffset !== 0 &&
      Math.sign(x) !== Math.sign(this._startOffset)

    const omega = Math.sqrt(this._resolved.stiffness / this._resolved.mass)
    const velTol = Math.max(this._velRest, this._rest * omega)

    if (crossedTarget || (Math.abs(x) <= this._rest && Math.abs(v) <= velTol) || dt > 6) {
      const done = this._onComplete
      this._active = false
      this._value = this._target
      this._velocity = 0
      this._acceleration = 0
      this._resolved = null
      this._onComplete = null
      this.emit()
      done?.()
      return false
    }

    this._value = nextVal
    this._velocity = v
    this._acceleration = a
    this.emit()
    return true
  }

  dispose(): void {
    this._disposed = true
    this.deactivate()
    this._listeners.clear()
    this._onComplete = null
    this._resolved = null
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
