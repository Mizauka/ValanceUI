import { signal } from '../kernel/signal'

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

export const currentToastSignal = signal<ToastMessage | null>(null)
let nextId = 1
let timer: ReturnType<typeof setTimeout> | null = null

export function dismissToast(): void {
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
  currentToastSignal.value = null
}

export function showToast(
  text: string,
  tone: ToastTone = 'info',
  duration = 2400,
  options?: ToastActionOptions,
): void {
  if (timer) clearTimeout(timer)
  currentToastSignal.value = {
    id: nextId++,
    text,
    tone,
    actionLabel: options?.actionLabel,
    onAction: options?.onAction,
    bottomOffset: options?.bottomOffset,
  }
  timer = setTimeout(() => {
    currentToastSignal.value = null
    timer = null
  }, duration)
}

export const toastActions = {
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
