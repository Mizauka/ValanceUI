export interface BackHandlerEntry {
  id: number
  priority: number
  order: number
  handler: () => boolean | void
}

const backStack: BackHandlerEntry[] = []
let nextHandlerId = 1
let nextOrder = 1
let listenersInstalled = false
let sentinelPushed = false
let ignoreNextPopstate = false
let releaseTimer: number | null = null

function cancelScheduledRelease() {
  if (releaseTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(releaseTimer)
    releaseTimer = null
  }
}

function sortStack() {
  backStack.sort((a, b) => (b.priority !== a.priority ? b.priority - a.priority : b.order - a.order))
}

function ensureHistorySentinel() {
  if (typeof window === 'undefined' || typeof window.history === 'undefined') return
  cancelScheduledRelease()
  if (sentinelPushed || backStack.length === 0) return
  try {
    window.history.pushState({ ...(window.history.state ?? {}), __vlBackSentinel: true }, '')
    sentinelPushed = true
  } catch {
    // Restricted history environments
  }
}

function releaseHistorySentinel() {
  if (typeof window === 'undefined' || typeof window.history === 'undefined') return
  if (!sentinelPushed || backStack.length > 0) return
  cancelScheduledRelease()
  releaseTimer = window.setTimeout(() => {
    releaseTimer = null
    if (!sentinelPushed || backStack.length > 0) return
    sentinelPushed = false
    if (window.history.state?.__vlBackSentinel) {
      try {
        ignoreNextPopstate = true
        window.history.back()
      } catch {
        ignoreNextPopstate = false
      }
    }
  }, 0)
}

export function dispatchBack(): boolean {
  if (backStack.length === 0) return false
  sortStack()
  for (let i = 0; i < backStack.length; i++) {
    const entry = backStack[i]
    if (!entry) continue
    const result = entry.handler()
    if (result !== false) {
      return true
    }
  }
  return false
}

function onPopState() {
  if (ignoreNextPopstate) {
    ignoreNextPopstate = false
    return
  }
  if (backStack.length === 0) {
    sentinelPushed = false
    return
  }
  const handled = dispatchBack()
  if (handled) {
    sentinelPushed = false
    if (backStack.length > 0) {
      ensureHistorySentinel()
    }
  } else {
    sentinelPushed = false
  }
}

function onMouseBackUp(e: MouseEvent) {
  if (e.button !== 3) return
  if (backStack.length === 0) return
  e.preventDefault()
  e.stopPropagation()
  dispatchBack()
}

function onMouseBackAuxClick(e: MouseEvent) {
  if (e.button !== 3) return
  e.preventDefault()
  e.stopPropagation()
}

function onKeyBack(e: KeyboardEvent) {
  const isBrowserBack = e.key === 'BrowserBack' || (e.altKey && e.key === 'ArrowLeft')
  if (!isBrowserBack || backStack.length === 0) return
  e.preventDefault()
  e.stopPropagation()
  dispatchBack()
}

function onCustomBackEvent(e: Event) {
  const handled = dispatchBack()
  if (handled && e.cancelable) {
    e.preventDefault()
  }
}

export function ensureGlobalBackListeners() {
  if (listenersInstalled || typeof window === 'undefined') return
  listenersInstalled = true
  window.addEventListener('popstate', onPopState)
  window.addEventListener('mouseup', onMouseBackUp, true)
  window.addEventListener('auxclick', onMouseBackAuxClick, true)
  window.addEventListener('keydown', onKeyBack, true)
  window.addEventListener('valance:back', onCustomBackEvent)
}

export function clearBackHandlers(): void {
  cancelScheduledRelease()
  backStack.length = 0
  sentinelPushed = false
  ignoreNextPopstate = false
}

export function registerBackHandler(
  handler: () => boolean | void,
  priority = 100,
): () => void {
  ensureGlobalBackListeners()
  const id = nextHandlerId++
  backStack.push({ id, priority, order: nextOrder++, handler })
  sortStack()
  ensureHistorySentinel()

  return () => {
    const idx = backStack.findIndex((e) => e.id === id)
    if (idx !== -1) backStack.splice(idx, 1)
    if (backStack.length === 0) {
      releaseHistorySentinel()
    }
  }
}

export function getBackStackSize(): number {
  return backStack.length
}
