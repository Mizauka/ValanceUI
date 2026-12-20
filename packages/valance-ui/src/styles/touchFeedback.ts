let touchFeedbackInstalled = false

/**
 * Zero-delay mobile touch feedback: bypasses the 100-300ms browser :active delay on touchscreens.
 * Idempotent across multiple module entries (core / vue / react).
 */
export function installTouchFeedback(): void {
  if (touchFeedbackInstalled || typeof document === 'undefined' || typeof window === 'undefined') {
    return
  }
  touchFeedbackInstalled = true

  let activeTouchEl: HTMLElement | null = null
  let activePointerId: number | null = null
  let startX = 0
  let startY = 0
  let downAt = 0
  let releaseTimer: ReturnType<typeof setTimeout> | null = null

  const clearTouchActive = (immediate = false) => {
    const el = activeTouchEl
    activeTouchEl = null
    activePointerId = null
    if (releaseTimer !== null) {
      clearTimeout(releaseTimer)
      releaseTimer = null
    }
    if (!el) return
    const elapsed = Date.now() - downAt
    if (immediate || elapsed >= 110) {
      el.classList.remove('is-touch-active')
    } else {
      releaseTimer = setTimeout(() => {
        el.classList.remove('is-touch-active')
        releaseTimer = null
      }, 110 - elapsed)
    }
  }

  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('button, a, [role="button"]')
      if (!target || target.hasAttribute('disabled')) return
      clearTouchActive(true)
      activeTouchEl = target
      activePointerId = e.pointerId
      startX = e.clientX
      startY = e.clientY
      downAt = Date.now()
      target.classList.add('is-touch-active')
    },
    { passive: true },
  )

  document.addEventListener(
    'pointermove',
    (e) => {
      if (activePointerId === null || e.pointerId !== activePointerId) return
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 10) {
        clearTouchActive(true)
      }
    },
    { passive: true },
  )

  document.addEventListener(
    'pointerup',
    (e) => {
      if (activePointerId !== null && e.pointerId === activePointerId) clearTouchActive(false)
    },
    { passive: true },
  )

  document.addEventListener(
    'pointercancel',
    (e) => {
      if (activePointerId !== null && e.pointerId === activePointerId) clearTouchActive(true)
    },
    { passive: true },
  )
}
