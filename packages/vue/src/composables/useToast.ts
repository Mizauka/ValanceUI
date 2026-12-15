import { ref, readonly } from 'vue'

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

const currentToast = ref<ToastMessage | null>(null)
let nextId = 1
let timer: ReturnType<typeof setTimeout> | null = null

export function useToast() {
  function dismiss(): void {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
    currentToast.value = null
  }

  function show(
    text: string,
    tone: ToastTone = 'info',
    duration = 2400,
    options?: ToastActionOptions,
  ): void {
    if (timer) clearTimeout(timer)
    currentToast.value = {
      id: nextId++,
      text,
      tone,
      actionLabel: options?.actionLabel,
      onAction: options?.onAction,
      bottomOffset: options?.bottomOffset,
    }
    timer = setTimeout(() => {
      currentToast.value = null
      timer = null
    }, duration)
  }

  return {
    toast: readonly(currentToast),
    show,
    info: (text: string, duration?: number, options?: ToastActionOptions) =>
      show(text, 'info', duration ?? 2400, options),
    success: (text: string, duration?: number, options?: ToastActionOptions) =>
      show(text, 'success', duration ?? 2400, options),
    warning: (text: string, duration?: number, options?: ToastActionOptions) =>
      show(text, 'warning', duration ?? 3200, options),
    error: (text: string, duration?: number, options?: ToastActionOptions) =>
      show(text, 'error', duration ?? 3600, options),
    dismiss,
  }
}
