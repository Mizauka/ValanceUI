import { useSyncExternalStore } from 'react'

export type ToastTone = 'info' | 'success' | 'warning' | 'error'

export interface ToastActionOptions {
  actionLabel?: string
  onAction?: () => void
  bottomOffset?: string
}

export interface ToastMessage {
  id: number
  text: string
  tone: ToastTone
  actionLabel?: string
  onAction?: () => void
  bottomOffset?: string
}

let currentToast: ToastMessage | null = null
let nextId = 1
let timer: ReturnType<typeof setTimeout> | null = null
const listeners = new Set<() => void>()

function emit() {
  for (const l of listeners) l()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot() {
  return currentToast
}

export function dismissToast(): void {
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
  currentToast = null
  emit()
}

export function showToast(
  text: string,
  tone: ToastTone = 'info',
  duration = 2400,
  options?: ToastActionOptions,
): void {
  if (timer) clearTimeout(timer)
  currentToast = {
    id: nextId++,
    text,
    tone,
    actionLabel: options?.actionLabel,
    onAction: options?.onAction,
    bottomOffset: options?.bottomOffset,
  }
  emit()
  timer = setTimeout(() => {
    currentToast = null
    timer = null
    emit()
  }, duration)
}

export function useToast() {
  const toast = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  return {
    toast,
    show: showToast,
    info: (text: string, duration?: number, options?: ToastActionOptions) =>
      showToast(text, 'info', duration ?? 2400, options),
    success: (text: string, duration?: number, options?: ToastActionOptions) =>
      showToast(text, 'success', duration ?? 2400, options),
    warning: (text: string, duration?: number, options?: ToastActionOptions) =>
      showToast(text, 'warning', duration ?? 3200, options),
    error: (text: string, duration?: number, options?: ToastActionOptions) =>
      showToast(text, 'error', duration ?? 3600, options),
    dismiss: dismissToast,
  }
}
