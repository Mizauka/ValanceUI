import { useCallback } from 'react'

export interface WidthTransitionOptions {
  kind?: string
}

export function useWidthTransition(options?: WidthTransitionOptions) {
  const kind = options?.kind ?? 'width'

  const runWidthTransition = useCallback(
    (updateDom: () => void, fromInsetPx = 0, toInsetPx = 0) => {
      if (typeof document === 'undefined') {
        updateDom()
        return
      }
      const root = document.documentElement
      const startVT = (
        document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } }
      ).startViewTransition
      if (typeof startVT !== 'function') {
        updateDom()
        return
      }
      root.style.setProperty('--width-inset-from', `${fromInsetPx}px`)
      root.style.setProperty('--width-inset-to', `${toInsetPx}px`)
      root.dataset.vtKind = kind
      try {
        const vt = startVT.call(document, updateDom)
        vt.finished.finally(() => {
          if (root.dataset.vtKind === kind) delete root.dataset.vtKind
        })
      } catch {
        delete root.dataset.vtKind
        updateDom()
      }
    },
    [kind],
  )

  return { runWidthTransition }
}
