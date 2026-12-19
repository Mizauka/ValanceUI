import { useEffect, useRef } from 'react'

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
    if (result !== false) return true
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
  sentinelPushed = false
  if (handled && backStack.length > 0) {
    ensureHistorySentinel()
  }
}

function onMouseBackUp(e: MouseEvent) {
  if (e.button !== 3 || backStack.length === 0) return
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
  if (handled && e.cancelable) e.preventDefault()
}

function ensureGlobalListeners() {
  if (listenersInstalled || typeof window === 'undefined') return
  listenersInstalled = true
  window.addEventListener('popstate', onPopState)
  window.addEventListener('mouseup', onMouseBackUp, true)
  window.addEventListener('auxclick', onMouseBackAuxClick, true)
  window.addEventListener('keydown', onKeyBack, true)
  window.addEventListener('valance:back', onCustomBackEvent)
}

export function registerBackHandler(
  handler: () => boolean | void,
  priority = 0,
): () => void {
  ensureGlobalListeners()
  const entry: BackHandlerEntry = {
    id: nextHandlerId++,
    priority,
    order: nextOrder++,
    handler,
  }
  backStack.push(entry)
  sortStack()
  ensureHistorySentinel()
  return () => {
    const idx = backStack.findIndex((e) => e.id === entry.id)
    if (idx !== -1) backStack.splice(idx, 1)
    releaseHistorySentinel()
  }
}

export function clearBackHandlers(): void {
  backStack.length = 0
  releaseHistorySentinel()
}

export function useBackHandler(
  active: boolean,
  handler: () => boolean | void,
  priority = 0,
): void {
  const handlerRef = useRef(handler)
  handlerRef.current = handler

  useEffect(() => {
    if (!active) return
    return registerBackHandler(() => handlerRef.current(), priority)
  }, [active, priority])
}

export function useBackNavigation() {
  return {
    registerBackHandler,
    dispatchBack,
    clearBackHandlers,
  }
}
