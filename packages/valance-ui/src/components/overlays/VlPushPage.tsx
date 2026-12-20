import { createExpandableHeaderController } from '../../controllers/expandableHeaderController'
import { defineVlComponent, VlProp } from '../../kernel/component'
import { signal } from '../../kernel/signal'
import { cx, domRef, rawEvent, VlPortal, vl } from '../../kernel/vnode'
import { registerBackHandler } from '../../stores/backStackStore'
import { messagesSignal } from '../../stores/localeStore'
import { VlFocusMemory } from '../../styles/motion'
import { VL_SPRINGS, VlSpring } from '../../styles/vlSpring'
import { VlScrollArea } from '../layout/VlScrollArea'
import { VlCollapsibleMobileBar } from '../navigation'
import { VlIconButton, VlMotionOverlay } from '../primitives'

export interface VlSourceRect {
  left: number
  top: number
  width: number
  height: number
}

export interface VlPushPageProps {
  open: boolean
  onClose?: () => void
  onOpenChange?: (open: boolean) => void
  onBackProgress?: (progress: number) => void
  title: string
  subtitle?: string
  showScrollDivider?: boolean
  scrollable?: boolean
  contained?: boolean
  backLabel?: string
  sourceRect?: VlSourceRect | null
  sharedTitle?: boolean
  edgeSwipeBack?: boolean
  backgroundColor?: string
  trailing?: any
  headerBottom?: any
  footer?: any
  children?: any
  className?: string
}

export const VlPushPage = defineVlComponent<VlPushPageProps>({
  name: 'VlPushPage',
  props: {
    open: false,
    title: '',
    subtitle: VlProp.optional<string>(),
    showScrollDivider: true,
    scrollable: true,
    contained: false,
    backLabel: VlProp.optional<string>(),
    sourceRect: VlProp.def<VlSourceRect | null>(null),
    sharedTitle: true,
    edgeSwipeBack: true,
    backgroundColor: VlProp.optional<string>(),
  },
  slots: ['trailing', 'header-bottom', 'headerBottom', 'footer'],
  emits: ['update:open', 'close', 'back-progress'],
  setup(ctx) {
    const openModel = ctx.model<boolean>({
      prop: 'open',
      defaultValue: false,
    })

    const headerCtrl = createExpandableHeaderController()
    const focusMem = new VlFocusMemory()

    const pageRef = domRef<HTMLDivElement>()
    const swipeOffset = signal(0)
    const swiping = signal(false)
    const backProgress = signal(0)

    let edgeStartX = 0
    let edgeStartY = 0
    let edgeStartTime = 0
    let edgeLocked = false

    function close() {
      openModel.set(false)
      ctx.emit('close')
    }

    const swipeSpring = new VlSpring(0, { rest: 0.5 })
    swipeSpring.subscribe((val) => {
      swipeOffset.value = val
      const w =
        pageRef.current?.clientWidth ||
        (typeof window !== 'undefined' ? window.innerWidth : 390)
      const p = Math.max(0, Math.min(1, val / Math.max(1, w)))
      backProgress.value = p
      ctx.emit('back-progress', p)
    })

    let unregBack: (() => void) | null = null
    ctx.watch(
      () => Boolean(openModel.value && !ctx.props.contained),
      (active) => {
        if (active && !unregBack) {
          unregBack = registerBackHandler(() => {
            close()
            return true
          }, 220)
        } else if (!active && unregBack) {
          unregBack()
          unregBack = null
        }
      },
      { immediate: true },
    )

    let prevOpen = Boolean(openModel.value)
    ctx.watch(
      () => Boolean(openModel.value),
      (isOpen) => {
        if (isOpen && !prevOpen) {
          focusMem.capture()
          swipeSpring.jumpTo(0)
          headerCtrl.setExpanded(false)
        } else if (!isOpen && prevOpen) {
          focusMem.restore()
        }
        prevOpen = isOpen
      },
    )

    function cleanupEdge() {
      if (typeof window === 'undefined') return
      window.removeEventListener('pointermove', onEdgeMove)
      window.removeEventListener('pointerup', onEdgeUp)
      window.removeEventListener('pointercancel', onEdgeUp)
    }

    function onEdgeMove(e: PointerEvent) {
      if (!swiping.peek()) return
      const dx = e.clientX - edgeStartX
      const dy = e.clientY - edgeStartY
      if (!edgeLocked) {
        if (Math.hypot(dx, dy) < 8) return
        if (Math.abs(dy) > Math.abs(dx) || dx < 0) {
          cleanupEdge()
          swiping.value = false
          return
        }
        edgeLocked = true
      }
      swipeSpring.jumpTo(Math.max(0, dx))
    }

    function onEdgeUp(e: PointerEvent) {
      cleanupEdge()
      if (!swiping.peek()) return
      swiping.value = false
      if (!edgeLocked) return
      const dx = Math.max(0, e.clientX - edgeStartX)
      const dt = Math.max(0.016, (Date.now() - edgeStartTime) / 1000)
      const vx = dx / dt
      const w =
        pageRef.current?.clientWidth ||
        (typeof window !== 'undefined' ? window.innerWidth : 390)

      if (dx > w * 0.34 || vx > 480) {
        close()
        swipeSpring.jumpTo(0)
      } else {
        swipeSpring.springTo(0, VL_SPRINGS.sheet)
      }
    }

    function onPagePointerDown(ev: PointerEvent | unknown) {
      const e = rawEvent<PointerEvent>(ev)
      headerCtrl.onPointerDown(e)
      if (!(ctx.props.edgeSwipeBack ?? true) || !openModel.value || e.button !== 0) return
      const rect = pageRef.current?.getBoundingClientRect()
      const localX = rect ? e.clientX - rect.left : e.clientX
      if (localX > 28) return
      const target = e.target as HTMLElement | null
      if (target?.closest('[data-no-drawer-gesture]')) return

      swiping.value = true
      edgeLocked = false
      edgeStartX = e.clientX
      edgeStartY = e.clientY
      edgeStartTime = Date.now()

      if (typeof window !== 'undefined') {
        window.addEventListener('pointermove', onEdgeMove, { passive: true })
        window.addEventListener('pointerup', onEdgeUp)
        window.addEventListener('pointercancel', onEdgeUp)
      }
    }

    ctx.onMount(() => {
      const onKeydown = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && openModel.value) close()
      }
      if (typeof window !== 'undefined') {
        window.addEventListener('keydown', onKeydown)
      }
      return () => {
        unregBack?.()
        cleanupEdge()
        swipeSpring.dispose()
        if (typeof window !== 'undefined') {
          window.removeEventListener('keydown', onKeydown)
        }
      }
    })

    return () => {
      if (!openModel.value) return null

      const {
        title,
        subtitle,
        showScrollDivider = true,
        scrollable = true,
        contained,
        backLabel,
        sourceRect,
        backgroundColor,
      } = ctx.props
      const messages = messagesSignal.value
      const offset = swipeOffset.value
      const bp = backProgress.value

      const pageDynamicStyle: Record<string, string | undefined> = {}
      if (backgroundColor) pageDynamicStyle.backgroundColor = backgroundColor
      if (offset > 0.5) {
        pageDynamicStyle.transform = `translate3d(${offset.toFixed(1)}px, 0, 0)`
        pageDynamicStyle.boxShadow = `-12px 0 32px rgba(0, 0, 0, ${(0.22 * (1 - bp)).toFixed(3)})`
      }

      const backBtn = (
        <VlIconButton
          icon="arrow-left"
          size="md"
          circular
          tone="neutral"
          title={backLabel ?? messages.pushPage.backLabel}
          ariaLabel={backLabel ?? messages.pushPage.backLabel}
          className="vl-push-back-btn"
          onClick={close}
        />
      )

      const hasTrailing = ctx.hasSlot('trailing')
      const hasHeaderBottom = ctx.hasSlot('header-bottom')
      const hasFooter = ctx.hasSlot('footer')

      return (
        <VlPortal target="body" disabled={Boolean(contained)}>
          <div
            ref={pageRef}
            class={cx(
              'vl-push-page vl-motion-shadow shape-rect',
              contained && 'contained',
              swiping.value && 'swiping',
              Boolean(sourceRect) && 'from-source',
            )}
            style={pageDynamicStyle}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onPointerDown={onPagePointerDown}
            onPointerMove={(e) => headerCtrl.onPointerMove(e)}
            onPointerUp={() => headerCtrl.onPointerUp()}
          >
            <VlMotionOverlay className="vl-push-page-inner">
              <VlCollapsibleMobileBar
                title={title}
                subtitle={subtitle}
                controller={headerCtrl}
                showScrollDivider={showScrollDivider}
                backgroundColor={backgroundColor}
                leading={backBtn}
                trailing={hasTrailing ? ctx.slot('trailing') : undefined}
                bottom={hasHeaderBottom ? ctx.slot('header-bottom') : undefined}
              />

              {scrollable ? (
                <VlScrollArea
                  className="vl-push-scroll"
                  onScroll={(el: HTMLElement) => headerCtrl.onScroll(el)}
                >
                  <div class="vl-push-body">{ctx.slot('default')}</div>
                </VlScrollArea>
              ) : (
                <div class="vl-push-static-body">{ctx.slot('default')}</div>
              )}

              {hasFooter && <footer class="vl-push-footer">{ctx.slot('footer')}</footer>}
            </VlMotionOverlay>
          </div>
        </VlPortal>
      )
    }
  },
})

export interface VlPushPageDelayedContentProps {
  ready?: boolean
  delayMs?: number
  children?: any
}

export const VlPushPageDelayedContent = defineVlComponent<VlPushPageDelayedContentProps>({
  name: 'VlPushPageDelayedContent',
  props: {
    ready: true,
    delayMs: 120,
  },
  setup(ctx) {
    const visible = signal(Boolean((ctx.props.ready ?? true) && (ctx.props.delayMs ?? 120) <= 0))
    let timer: ReturnType<typeof setTimeout> | null = null

    function syncTimer() {
      if (timer !== null) {
        clearTimeout(timer)
        timer = null
      }
      const rdy = ctx.props.ready ?? true
      const delay = ctx.props.delayMs ?? 120
      if (!rdy) {
        visible.value = false
        return
      }
      if (delay <= 0) {
        visible.value = true
        return
      }
      timer = setTimeout(() => {
        visible.value = true
        timer = null
      }, delay)
    }

    ctx.watch(
      () => `${ctx.props.ready}|${ctx.props.delayMs}`,
      () => syncTimer(),
    )

    ctx.onMount(() => {
      syncTimer()
      return () => {
        if (timer !== null) clearTimeout(timer)
      }
    })

    return () => {
      if (!visible.value) return null
      return <div class="vl-push-delayed">{ctx.slot('default')}</div>
    }
  },
})
