/**
 * Valance UI — Framework-Agnostic Fine-Grained Reactive Signal Kernel
 * Zero Vue or React runtime dependencies; bridges natively to Vue Ref & React useSyncExternalStore.
 */

export interface VlReadonlySignal<T> {
  readonly __vlSignal: true
  readonly value: T
  peek(): T
  subscribe(listener: () => void): () => void
}

export interface VlSignal<T> extends VlReadonlySignal<T> {
  value: T
}

export type MaybeSignalOrGetter<T> = T | { readonly value: T } | (() => T)

type Tracker = Set<VlReadonlySignal<any>> | null

const trackerStack: Tracker[] = []
let batchDepth = 0
const pendingListeners = new Set<() => void>()

function trackSignal(sig: VlReadonlySignal<any>): void {
  const top = trackerStack.length > 0 ? trackerStack[trackerStack.length - 1] : null
  if (top) {
    top.add(sig)
  }
}

function enqueueListeners(listeners: Set<() => void>): void {
  if (listeners.size === 0) return
  if (batchDepth > 0) {
    for (const l of listeners) pendingListeners.add(l)
    return
  }
  const copy = Array.from(listeners)
  for (const l of copy) l()
}

export function batch<T>(fn: () => T): T {
  batchDepth += 1
  try {
    return fn()
  } finally {
    batchDepth -= 1
    if (batchDepth === 0 && pendingListeners.size > 0) {
      const queue = Array.from(pendingListeners)
      pendingListeners.clear()
      for (const l of queue) l()
    }
  }
}

export function untrack<T>(fn: () => T): T {
  trackerStack.push(null)
  try {
    return fn()
  } finally {
    trackerStack.pop()
  }
}

export function signal<T>(initialValue: T): VlSignal<T> {
  let current = initialValue
  const listeners = new Set<() => void>()

  const sig: VlSignal<T> = {
    __vlSignal: true,
    get value(): T {
      trackSignal(sig)
      return current
    },
    set value(next: T) {
      if (Object.is(current, next)) return
      current = next
      enqueueListeners(listeners)
    },
    peek(): T {
      return current
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }

  return sig
}

export function computed<T>(getter: () => T): VlReadonlySignal<T> {
  let cached!: T
  let hasValue = false
  let dirty = true
  const listeners = new Set<() => void>()
  const cleanups: Array<() => void> = []

  const clearUpstream = () => {
    while (cleanups.length > 0) {
      cleanups.pop()!()
    }
  }

  const onUpstreamChange = () => {
    if (!dirty) {
      dirty = true
      enqueueListeners(listeners)
    }
  }

  const evaluate = (): T => {
    if (!dirty && hasValue) return cached
    clearUpstream()
    const deps = new Set<VlReadonlySignal<any>>()
    trackerStack.push(deps)
    let next: T
    try {
      next = getter()
    } finally {
      trackerStack.pop()
    }
    dirty = false
    hasValue = true
    cached = next
    for (const dep of deps) {
      cleanups.push(dep.subscribe(onUpstreamChange))
    }
    return cached
  }

  const comp: VlReadonlySignal<T> = {
    __vlSignal: true,
    get value(): T {
      trackSignal(comp)
      return evaluate()
    },
    peek(): T {
      return evaluate()
    },
    subscribe(listener: () => void): () => void {
      // Ensure upstream subscriptions are active while at least one listener is attached
      if (dirty || cleanups.length === 0) {
        evaluate()
      }
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0) {
          clearUpstream()
          dirty = true
        }
      }
    },
  }

  return comp
}

export function withTracking<T>(
  onInvalidate: () => void,
  fn: () => T,
): { result: T; dispose: () => void } {
  const deps = new Set<VlReadonlySignal<any>>()
  trackerStack.push(deps)
  let result: T
  try {
    result = fn()
  } finally {
    trackerStack.pop()
  }
  const unsubs: Array<() => void> = []
  let disposed = false
  const notify = () => {
    if (!disposed) onInvalidate()
  }
  for (const dep of deps) {
    unsubs.push(dep.subscribe(notify))
  }
  return {
    result,
    dispose: () => {
      if (disposed) return
      disposed = true
      for (const u of unsubs) u()
      unsubs.length = 0
    },
  }
}

export function watch<T>(
  source: () => T,
  cb: (next: T, prev: T | undefined) => void,
  options?: { immediate?: boolean },
): () => void {
  let prevValue: T | undefined
  let activeCleanup: (() => void) | null = null
  let stopped = false

  const sample = (runCallback: boolean) => {
    if (stopped) return
    activeCleanup?.()
    const tracked = withTracking(
      () => {
        sample(true)
      },
      source,
    )
    activeCleanup = tracked.dispose
    const nextValue = tracked.result
    if (runCallback) {
      if (!Object.is(nextValue, prevValue)) {
        const old = prevValue
        prevValue = nextValue
        untrack(() => cb(nextValue, old))
      }
    } else {
      prevValue = nextValue
    }
  }

  sample(false)
  if (options?.immediate) {
    untrack(() => cb(prevValue as T, undefined))
  }

  return () => {
    stopped = true
    activeCleanup?.()
    activeCleanup = null
  }
}

export function unwrapValue<T>(val: MaybeSignalOrGetter<T>): T {
  if (typeof val === 'function') {
    return (val as () => T)()
  }
  if (val !== null && typeof val === 'object' && 'value' in val) {
    return (val as { readonly value: T }).value
  }
  return val as T
}
