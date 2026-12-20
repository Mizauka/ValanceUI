import { defineVlComponent, VlProp } from '../../kernel/component'
import { signal } from '../../kernel/signal'
import { cx, domRef, rawEvent, VlPortal, vl } from '../../kernel/vnode'
import { registerBackHandler } from '../../stores/backStackStore'
import { messagesSignal } from '../../stores/localeStore'
import { prefersReducedMotion, VlFocusMemory } from '../../styles/motion'
import { vlRubberBand } from '../../styles/vlSpring'
import { VlScrollArea, type VlScrollAreaHandle } from '../layout/VlScrollArea'
import { VlIconButton, VlMotionOverlay } from '../primitives'

export interface VlSheetProps {
  open: boolean
  onClose?: () => void
  onOpenChange?: (open: boolean) => void
  onClosed?: () => void
  title?: string
  placement?: 'bottom' | 'left' | 'right'
  maxHeight?: string
  maxWidth?: string
  width?: string
  expandable?: boolean
  detent?: 'half' | 'full'
  onDetentChange?: (detent: 'half' | 'full') => void
  halfRatio?: number
  fullRatio?: number
  contained?: boolean
  closeOnBackdrop?: boolean
  accentTone?: 'primary' | 'secondary'
  backProgress?: number
  headerExtra?: any
  footer?: any
  children?: any
  className?: string
}

export const VlSheet = defineVlComponent<VlSheetProps>({
  name: 'VlSheet',
  props: {
    open: false,
    title: '',
    placement: VlProp.def<'bottom' | 'left' | 'right'>('bottom'),
    maxHeight: '88dvh',
    maxWidth: '640px',
    width: '360px',
    expandable: false,
    detent: VlProp.optional<'half' | 'full'>(),
    halfRatio: 0.56,
    fullRatio: 0.9,
    contained: false,
    closeOnBackdrop: true,
    accentTone: VlProp.def<'primary' | 'secondary'>('primary'),
    backProgress: 0,
  },
  slots: ['header-extra', 'headerExtra', 'footer'],
  emits: ['update:open', 'close', 'closed', 'update:detent'],
  setup(ctx) {
    const openModel = ctx.model<boolean>({
      prop: 'open',
      defaultValue: false,
    })

    const detentModel = ctx.model<'half' | 'full'>({
      prop: 'detent',
      defaultValue: 'half',
    })
    const internalDetent = signal<'half' | 'full'>(ctx.props.detent ?? 'half')

    const focusMem = new VlFocusMemory()
    const sheetRef = domRef<HTMLElement>()
    const scrollAreaHandle = signal<VlScrollAreaHandle | null>(null)

    const isDragging = signal(false)
    const dragOffsetX = signal(0)
    const dragOffsetY = signal(0)
    const dragY = signal<number | null>(null)
    const settledHalfSpacer = signal(
      Boolean(ctx.props.expandable && internalDetent.peek() === 'half'),
    )
    const hostViewportHeight = signal(
      typeof window !== 'undefined' ? window.innerHeight || 800 : 800,
    )

    let dragStartX = 0
    let dragStartY = 0
    let dragLastX = 0
    let dragLastY = 0
    let dragLastTime = 0
    let dragVelocityX = 0
    let dragVelocityY = 0
    let dragStartYOffset = 0
    let dragStartDetent: 'half' | 'full' = 'half'
    let bodyStartX = 0
    let bodyStartY = 0
    let bodyStartTime = 0
    let bodyPullActive = false
    let bodyLockedInner = false
    let settleRaf: number | null = null
    let moveRaf: number | null = null
    let lastMoveApplyMs = 0
    let pendingClientX = 0
    let pendingClientY = 0
    let spacerTimer: number | null = null

    function isExpandableBottom(): boolean {
      return Boolean(ctx.props.expandable && (ctx.props.placement ?? 'bottom') === 'bottom')
    }

    function computeMetrics() {
      const hvh = hostViewportHeight.peek()
      const halfPx = Math.round(hvh * (ctx.props.halfRatio ?? 0.56))
      const fullPx = Math.max(halfPx + 80, Math.round(hvh * (ctx.props.fullRatio ?? 0.9)))
      const halfOffsetY = Math.max(0, fullPx - halfPx)
      return { halfPx, fullPx, halfOffsetY }
    }

    function detentOffsetY(d: 'half' | 'full') {
      const { halfOffsetY } = computeMetrics()
      return d === 'full' ? 0 : halfOffsetY
    }

    function cancelMoveRaf() {
      if (moveRaf !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(moveRaf)
        moveRaf = null
      }
    }

    function cancelSettleRaf() {
      if (settleRaf !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(settleRaf)
        settleRaf = null
      }
    }

    function cancelSpacerTimer() {
      if (spacerTimer !== null && typeof window !== 'undefined') {
        window.clearTimeout(spacerTimer)
        spacerTimer = null
      }
    }

    function syncViewportHeight() {
      if (ctx.props.contained) {
        const hostEl = sheetRef.current?.parentElement
        if (hostEl && hostEl.clientHeight > 0) {
          hostViewportHeight.value = hostEl.clientHeight
          return
        }
      }
      if (typeof window !== 'undefined' && window.innerHeight > 0) {
        hostViewportHeight.value = window.innerHeight
      }
    }

    function commitSpacerAfterSettle(next: 'half' | 'full') {
      cancelSpacerTimer()
      if (!isExpandableBottom()) return
      if (typeof window !== 'undefined') {
        spacerTimer = window.setTimeout(() => {
          spacerTimer = null
          settledHalfSpacer.value = internalDetent.peek() === 'half'
        }, 390)
      } else {
        settledHalfSpacer.value = next === 'half'
      }
    }

    function setDetent(next: 'half' | 'full') {
      if (internalDetent.peek() !== next) {
        internalDetent.value = next
        detentModel.set(next)
      }
      if (isExpandableBottom()) commitSpacerAfterSettle(next)
    }

    function close() {
      openModel.set(false)
      ctx.emit('close')
    }

    let unregBack: (() => void) | null = null
    ctx.watch(
      () => Boolean(openModel.value && !ctx.props.contained),
      (active) => {
        if (active && !unregBack) {
          unregBack = registerBackHandler(() => {
            close()
            return true
          }, 250)
        } else if (!active && unregBack) {
          unregBack()
          unregBack = null
        }
      },
      { immediate: true },
    )

    ctx.watch(
      () => ctx.props.detent,
      (rawNext) => {
        const next = rawNext ?? 'half'
        const prev = internalDetent.peek()
        internalDetent.value = next
        if (prev !== next && openModel.value && isExpandableBottom()) {
          commitSpacerAfterSettle(next)
        } else if (!openModel.value) {
          settledHalfSpacer.value = Boolean(ctx.props.expandable && next === 'half')
        }
      },
    )

    let prevOpen = Boolean(openModel.value)
    ctx.watch(
      () => Boolean(openModel.value),
      (isOpen) => {
        if (isOpen && !prevOpen) {
          focusMem.capture()
          syncViewportHeight()
          cancelSettleRaf()
          cancelSpacerTimer()
          const startDetent = ctx.props.detent ?? 'half'
          internalDetent.value = startDetent
          settledHalfSpacer.value = Boolean(ctx.props.expandable && startDetent === 'half')
          dragY.value = null
          isDragging.value = false
          dragOffsetX.value = 0
          dragOffsetY.value = 0
          if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(() => sheetRef.current?.focus({ preventScroll: true }))
          }
        } else if (!isOpen && prevOpen) {
          focusMem.restore()
          ctx.emit('closed')
        }
        prevOpen = isOpen
      },
    )

    function releaseWithSmoothTransition() {
      isDragging.value = false
      cancelSettleRaf()
      if (typeof requestAnimationFrame === 'function') {
        settleRaf = requestAnimationFrame(() => {
          settleRaf = null
          dragY.value = null
          dragOffsetX.value = 0
          dragOffsetY.value = 0
        })
      } else {
        dragY.value = null
        dragOffsetX.value = 0
        dragOffsetY.value = 0
      }
    }

    function applyExpandableVerticalDrag(dy: number) {
      const rawY = dragStartYOffset + dy
      const nextY = rawY < 0 ? Math.round(vlRubberBand(rawY, 36)) : Math.round(rawY)
      dragY.value = nextY
      dragOffsetY.value = 0
    }

    function settleExpandableVerticalDrag() {
      const { halfPx, halfOffsetY } = computeMetrics()
      const curY = dragY.peek() ?? dragStartYOffset
      const downPastHalf = Math.max(0, curY - halfOffsetY)

      if (
        downPastHalf > 0 &&
        (dragVelocityY > 0.42 || downPastHalf > Math.min(140, halfPx * 0.24))
      ) {
        isDragging.value = false
        dragY.value = null
        close()
        return
      }

      let nextDetent: 'half' | 'full'
      if (
        dragStartDetent === 'full' &&
        downPastHalf === 0 &&
        dragVelocityY > 0.7 &&
        curY > halfOffsetY - 40
      ) {
        nextDetent = 'half'
      } else if (dragVelocityY < -0.35) {
        nextDetent = 'full'
      } else if (dragVelocityY > 0.35) {
        nextDetent = 'half'
      } else if (
        dragStartDetent === 'half' &&
        halfOffsetY - curY > Math.min(72, halfOffsetY * 0.28) &&
        dragVelocityY <= 0.1
      ) {
        nextDetent = 'full'
      } else {
        nextDetent = curY <= halfOffsetY / 2 ? 'full' : 'half'
      }

      setDetent(nextDetent)
      releaseWithSmoothTransition()
    }

    function finalizeNonExpandableDrag() {
      const placement = ctx.props.placement ?? 'bottom'
      const sheetH = sheetRef.current?.offsetHeight || 420
      const sheetW = sheetRef.current?.offsetWidth || 360
      let shouldDismiss = false
      if (placement === 'bottom') {
        shouldDismiss = dragVelocityY > 0.42 || dragOffsetY.peek() > Math.min(160, sheetH * 0.26)
      } else if (placement === 'left') {
        shouldDismiss =
          dragVelocityX < -0.42 || Math.abs(dragOffsetX.peek()) > Math.min(160, sheetW * 0.3)
      } else {
        shouldDismiss = dragVelocityX > 0.42 || dragOffsetX.peek() > Math.min(160, sheetW * 0.3)
      }
      if (shouldDismiss) {
        isDragging.value = false
        close()
        return
      }
      releaseWithSmoothTransition()
    }

    function applyHandleMove(clientX: number, clientY: number) {
      const placement = ctx.props.placement ?? 'bottom'
      if (placement === 'bottom') {
        const rawDy = clientY - dragStartY
        if (isExpandableBottom()) applyExpandableVerticalDrag(rawDy)
        else dragOffsetY.value = Math.max(0, rawDy)
      } else if (placement === 'left') {
        dragOffsetX.value = Math.min(0, clientX - dragStartX)
      } else {
        dragOffsetX.value = Math.max(0, clientX - dragStartX)
      }
    }

    function cleanupDrag() {
      if (typeof window === 'undefined') return
      window.removeEventListener('pointermove', onWindowMove)
      window.removeEventListener('pointerup', onWindowUp)
      window.removeEventListener('pointercancel', onWindowUp)
    }

    function onWindowMove(e: PointerEvent) {
      if (!isDragging.peek()) return
      if (e.cancelable) e.preventDefault()
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
      const dt = Math.max(1, now - dragLastTime)
      if ((ctx.props.placement ?? 'bottom') === 'bottom') {
        dragVelocityY = (e.clientY - dragLastY) / dt
      } else {
        dragVelocityX = (e.clientX - dragLastX) / dt
      }
      dragLastX = e.clientX
      dragLastY = e.clientY
      dragLastTime = now

      pendingClientX = e.clientX
      pendingClientY = e.clientY
      if (
        !e.isTrusted ||
        lastMoveApplyMs === 0 ||
        now - lastMoveApplyMs >= 4 ||
        typeof requestAnimationFrame !== 'function'
      ) {
        cancelMoveRaf()
        lastMoveApplyMs = now
        applyHandleMove(e.clientX, e.clientY)
      } else if (moveRaf === null) {
        moveRaf = requestAnimationFrame(() => {
          moveRaf = null
          if (!isDragging.peek()) return
          lastMoveApplyMs = typeof performance !== 'undefined' ? performance.now() : Date.now()
          applyHandleMove(pendingClientX, pendingClientY)
        })
      }
    }

    function onWindowUp() {
      if (!isDragging.peek()) return
      if (moveRaf !== null) {
        cancelMoveRaf()
        applyHandleMove(pendingClientX, pendingClientY)
      }
      cleanupDrag()
      if (isExpandableBottom()) settleExpandableVerticalDrag()
      else finalizeNonExpandableDrag()
    }

    function onHandlePointerDown(ev: PointerEvent | unknown) {
      const e = rawEvent<PointerEvent>(ev)
      if (e.button !== 0 || typeof window === 'undefined') return
      cancelMoveRaf()
      cancelSettleRaf()
      cancelSpacerTimer()
      syncViewportHeight()
      isDragging.value = true
      lastMoveApplyMs = 0
      dragStartX = e.clientX
      dragStartY = e.clientY
      dragLastX = e.clientX
      dragLastY = e.clientY
      dragLastTime = typeof performance !== 'undefined' ? performance.now() : Date.now()
      dragVelocityX = 0
      dragVelocityY = 0
      dragOffsetX.value = 0
      dragOffsetY.value = 0
      dragStartDetent = internalDetent.peek()
      dragStartYOffset = detentOffsetY(dragStartDetent)
      if (isExpandableBottom()) {
        dragY.value = dragStartYOffset
      }

      window.addEventListener('pointermove', onWindowMove, { passive: false })
      window.addEventListener('pointerup', onWindowUp)
      window.addEventListener('pointercancel', onWindowUp)
    }

    function onBodyTouchStart(ev: TouchEvent | unknown) {
      const e = rawEvent<TouchEvent>(ev)
      if ((ctx.props.placement ?? 'bottom') !== 'bottom' || !e.touches || e.touches.length !== 1) {
        return
      }
      const target = e.target as HTMLElement | null
      if (
        target?.closest(
          'input, textarea, select, [data-no-sheet-drag], .vl-slider, .vl-clock-svg, .vl-calendar',
        )
      ) {
        bodyLockedInner = true
        return
      }
      const t = e.touches[0]!
      bodyStartX = t.clientX
      bodyStartY = t.clientY
      bodyStartTime = typeof performance !== 'undefined' ? performance.now() : Date.now()
      bodyPullActive = false
      bodyLockedInner = false
    }

    function onBodyTouchMove(ev: TouchEvent | unknown) {
      const e = rawEvent<TouchEvent>(ev)
      if (
        (ctx.props.placement ?? 'bottom') !== 'bottom' ||
        !e.touches ||
        e.touches.length !== 1 ||
        bodyLockedInner
      ) {
        return
      }
      const t = e.touches[0]!
      const dx = t.clientX - bodyStartX
      const dy = t.clientY - bodyStartY

      if (!bodyPullActive) {
        if (Math.hypot(dx, dy) < 8) return
        if (Math.abs(dx) > Math.abs(dy)) {
          bodyLockedInner = true
          return
        }
        const vp = scrollAreaHandle.peek()?.getViewport() ?? null
        const target = e.target as HTMLElement | null
        const innerVp = target?.closest('.csa-viewport') as HTMLElement | null
        const canScrollInnerUp =
          !!innerVp &&
          innerVp !== vp &&
          innerVp.scrollHeight > innerVp.clientHeight + 2 &&
          innerVp.scrollTop > 1
        const canScrollInnerDown =
          !!innerVp &&
          innerVp !== vp &&
          innerVp.scrollHeight > innerVp.clientHeight + 2 &&
          innerVp.scrollTop + innerVp.clientHeight < innerVp.scrollHeight - 2
        const atTop = (!vp || vp.scrollTop <= 1) && !canScrollInnerUp
        const atBottom =
          (!vp || vp.scrollTop + vp.clientHeight >= vp.scrollHeight - 2) && !canScrollInnerDown

        const curDetent = internalDetent.peek()
        const canPullDown = dy > 0 && atTop
        const canPullUp = dy < 0 && atBottom && Boolean(ctx.props.expandable) && curDetent === 'half'

        if (canPullDown || canPullUp) {
          cancelSettleRaf()
          cancelSpacerTimer()
          syncViewportHeight()
          bodyPullActive = true
          isDragging.value = true
          dragStartY = bodyStartY + Math.sign(dy) * Math.min(8, Math.abs(dy))
          dragLastY = t.clientY
          dragLastTime = bodyStartTime
          dragVelocityY = 0
          dragOffsetY.value = 0
          dragStartDetent = curDetent
          dragStartYOffset = detentOffsetY(curDetent)
          if (isExpandableBottom()) {
            dragY.value = dragStartYOffset
          }
        } else {
          bodyLockedInner = true
          return
        }
      }

      if (e.cancelable) e.preventDefault()
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
      const dt = Math.max(1, now - dragLastTime)
      dragVelocityY = (t.clientY - dragLastY) / dt
      dragLastY = t.clientY
      dragLastTime = now
      const rawDy = t.clientY - dragStartY
      if (isExpandableBottom()) applyExpandableVerticalDrag(rawDy)
      else dragOffsetY.value = Math.max(0, rawDy)
    }

    function onBodyTouchEnd() {
      if (!bodyPullActive) {
        bodyLockedInner = false
        return
      }
      bodyPullActive = false
      bodyLockedInner = false
      if (isExpandableBottom()) settleExpandableVerticalDrag()
      else finalizeNonExpandableDrag()
    }

    ctx.onMount(() => {
      const onKeydown = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && openModel.value) close()
      }
      if (typeof window !== 'undefined') {
        window.addEventListener('keydown', onKeydown)
        window.addEventListener('resize', syncViewportHeight, { passive: true })
      }
      return () => {
        unregBack?.()
        cancelMoveRaf()
        cancelSettleRaf()
        cancelSpacerTimer()
        cleanupDrag()
        if (typeof window !== 'undefined') {
          window.removeEventListener('keydown', onKeydown)
          window.removeEventListener('resize', syncViewportHeight)
        }
      }
    })

    return () => {
      if (!openModel.value) return null

      const {
        title = '',
        placement = 'bottom',
        maxHeight = '88dvh',
        maxWidth = '640px',
        width = '360px',
        expandable,
        contained,
        closeOnBackdrop = true,
        accentTone = 'primary',
        backProgress = 0,
      } = ctx.props

      const messages = messagesSignal.value
      const curDetent = internalDetent.value
      const dragging = isDragging.value
      const dX = dragOffsetX.value
      const dY = dragOffsetY.value
      const expDragY = dragY.value
      const halfSpacer = settledHalfSpacer.value
      void hostViewportHeight.value

      const expBottom = Boolean(expandable && placement === 'bottom')
      const { halfPx, fullPx, halfOffsetY } = computeMetrics()

      const currentExpandableY = !expBottom
        ? 0
        : expDragY !== null && (dragging || settleRaf !== null)
          ? expDragY
          : curDetent === 'full'
            ? 0
            : halfOffsetY

      const bp = Math.max(0, Math.min(1, backProgress))
      const reduced = prefersReducedMotion()
      const sheetDynamicStyle: Record<string, string | number | undefined> = {}

      if (placement === 'bottom') {
        const bpY = !reduced && bp > 0 ? Math.round(bp * 28) : 0
        const bpScale = !reduced && bp > 0 ? 1 - bp * 0.04 : 1
        if (expandable) {
          sheetDynamicStyle.height = `${fullPx}px`
          sheetDynamicStyle.maxHeight = `${fullPx}px`
          const y = Math.round(currentExpandableY) + bpY
          sheetDynamicStyle.transform =
            bpScale < 1
              ? `translate3d(0, ${y}px, 0) scale(${bpScale.toFixed(4)})`
              : `translate3d(0, ${y}px, 0)`
          if (dragging || bp > 0) sheetDynamicStyle.transition = 'none'
        } else {
          sheetDynamicStyle.maxHeight = maxHeight
          if (dY > 0 && (dragging || settleRaf !== null)) {
            sheetDynamicStyle.transform = `translate3d(0, ${dY}px, 0)`
            if (dragging) sheetDynamicStyle.transition = 'none'
          } else if (bp > 0 && !reduced) {
            sheetDynamicStyle.transform = `translate3d(0, ${bpY}px, 0) scale(${bpScale.toFixed(4)})`
            sheetDynamicStyle.transition = 'none'
          }
        }
        sheetDynamicStyle['--vl-sheet-max-w'] = maxWidth
      } else {
        sheetDynamicStyle.width = width
        const sign = placement === 'left' ? -1 : 1
        if (dX !== 0 && (dragging || settleRaf !== null)) {
          sheetDynamicStyle.transform = `translate3d(${dX}px, 0, 0)`
          if (dragging) sheetDynamicStyle.transition = 'none'
        } else if (bp > 0 && !reduced) {
          sheetDynamicStyle.transform = `translate3d(${Math.round(sign * bp * 32)}px, 0, 0) scale(${(1 - bp * 0.03).toFixed(4)})`
          sheetDynamicStyle.transition = 'none'
        }
      }

      let backdropDragStyle: Record<string, string | number> | undefined
      if (!dragging) {
        if (bp > 0) {
          backdropDragStyle = { opacity: Math.max(0.05, 1 - bp * 0.65), transition: 'none' }
        }
      } else if (expBottom) {
        const downPastHalf = Math.max(0, currentExpandableY - halfOffsetY)
        if (downPastHalf > 0) {
          backdropDragStyle = {
            opacity: Math.max(0.05, 1 - downPastHalf / Math.max(1, halfPx)),
            transition: 'none',
          }
        }
      } else {
        const dim =
          placement === 'bottom'
            ? sheetRef.current?.offsetHeight || 420
            : sheetRef.current?.offsetWidth || 360
        const offset = placement === 'bottom' ? dY : Math.abs(dX)
        if (offset > 0) {
          backdropDragStyle = {
            opacity: Math.max(0.05, 1 - offset / Math.max(1, dim)),
            transition: 'none',
          }
        }
      }

      const sheetBodyStyle =
        expBottom && halfSpacer ? { paddingBottom: `${24 + halfOffsetY}px` } : undefined

      const footerDynamicStyle = expBottom
        ? {
            transform: `translate3d(0, ${Math.round(-currentExpandableY)}px, 0)`,
            ...(dragging ? { transition: 'none' } : {}),
          }
        : undefined

      const hasHeaderExtra = ctx.hasSlot('header-extra')
      const hasFooter = ctx.hasSlot('footer')

      return (
        <VlPortal target="body" disabled={Boolean(contained)}>
          <div
            class={cx('vl-sheet-backdrop shape-rect', contained && 'contained')}
            style={backdropDragStyle}
            onClick={() => closeOnBackdrop && close()}
          />
          <section
            ref={sheetRef}
            tabIndex={-1}
            class={cx(
              'vl-sheet shape-rect',
              `place-${placement}`,
              `t-${accentTone}`,
              contained && 'contained',
              expandable && 'expandable',
              dragging && 'dragging',
            )}
            style={sheetDynamicStyle}
            role="dialog"
            aria-modal="true"
            aria-label={title}
          >
            <VlMotionOverlay className="vl-sheet-overlay">
              <div class="vl-sheet-head shape-rect" onPointerDown={onHandlePointerDown}>
                {placement === 'bottom' && (
                  <div class="vl-sheet-handle-row">
                    <span class={cx('vl-sheet-handle shape-pill', dragging && 'active')} />
                  </div>
                )}

                <div class="vl-sheet-title-row">
                  <div class="vl-sheet-title-left">
                    <span class="vl-sheet-accent shape-rect" />
                    <h2 class="vl-sheet-title">{title}</h2>
                  </div>

                  <div class="vl-sheet-title-right">
                    {hasHeaderExtra && ctx.slot('header-extra')}
                    {expandable && placement === 'bottom' && (
                      <button
                        type="button"
                        class={cx(
                          'vl-sheet-detent-btn shape-pill',
                          curDetent === 'full' && 'active',
                        )}
                        aria-label={
                          curDetent === 'full'
                            ? messages.sheet.toHalfAria
                            : messages.sheet.toFullAria
                        }
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => {
                          cancelSettleRaf()
                          dragY.value = null
                          dragOffsetY.value = 0
                          setDetent(curDetent === 'full' ? 'half' : 'full')
                        }}
                      >
                        {curDetent === 'full'
                          ? messages.sheet.halfLabel
                          : messages.sheet.fullLabel}
                      </button>
                    )}
                    <VlIconButton
                      icon="close"
                      size="sm"
                      morphOnHover
                      title={messages.common.close}
                      ariaLabel={messages.common.close}
                      className="vl-sheet-close-btn"
                      onPointerDown={(e: PointerEvent) => e.stopPropagation()}
                      onClick={close}
                    />
                  </div>
                </div>
              </div>

              <div
                class="vl-sheet-scroll-wrap"
                onTouchStart={onBodyTouchStart}
                onTouchMove={onBodyTouchMove}
                onTouchEnd={onBodyTouchEnd}
                onTouchCancel={onBodyTouchEnd}
              >
                <VlScrollArea
                  onReady={(h: VlScrollAreaHandle | null) => {
                    scrollAreaHandle.value = h
                  }}
                  className="vl-sheet-scroll"
                >
                  <div class="vl-sheet-body" style={sheetBodyStyle}>
                    {ctx.slot('default')}
                  </div>
                </VlScrollArea>
              </div>

              {hasFooter && (
                <footer class="vl-sheet-footer shape-rect" style={footerDynamicStyle}>
                  {ctx.slot('footer')}
                </footer>
              )}
            </VlMotionOverlay>
          </section>
        </VlPortal>
      )
    }
  },
})
