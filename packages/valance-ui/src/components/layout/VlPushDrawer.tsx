import { createPushDrawerController } from '../../controllers/pushDrawerController'
import { defineVlComponent, VlProp } from '../../kernel/component'
import { computed, signal } from '../../kernel/signal'
import { cx, domRef, vl, type VlStyle } from '../../kernel/vnode'
import { registerBackHandler } from '../../stores/backStackStore'
import { getVlMessages } from '../../stores/localeStore'
import { prefersReducedMotion, VlFocusMemory } from '../../styles/motion'
import { VlMotionOverlay } from '../primitives'

export interface VlPushDrawerProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  rightOpen?: boolean
  onRightOpenChange?: (open: boolean) => void
  drawer?: any
  rightDrawer?: any
  drawerBackdrop?: any
  overlay?: any
  drawerWidth?: number
  rightDrawerWidth?: number
  fullScreen?: boolean
  contained?: boolean
  disabled?: boolean
  ignoreSelector?: string
  scrimOpacity?: number
  contentCornerRadius?: number
  overlayParallaxProgress?: number
  backProgress?: number
  ariaLabel?: string
  rightAriaLabel?: string
  onDragState?: (state: {
    progress: number
    rightProgress: number
    isDragging: boolean
    velocity: number
  }) => void
  children?: any
  className?: string
  style?: VlStyle
}

export interface VlPushDrawerHandle {
  progress: { readonly value: number }
  rightProgress: { readonly value: number }
  isDragging: { readonly value: boolean }
  drawerWidth: { readonly value: number }
  rightDrawerWidth: { readonly value: number }
}

export const VlPushDrawer = defineVlComponent<VlPushDrawerProps, VlPushDrawerHandle>({
  name: 'VlPushDrawer',
  props: {
    open: false,
    rightOpen: false,
    drawerWidth: VlProp.optional<number>(),
    rightDrawerWidth: VlProp.optional<number>(),
    fullScreen: false,
    contained: false,
    disabled: false,
    ignoreSelector: VlProp.optional<string>(),
    scrimOpacity: 0.28,
    contentCornerRadius: 0,
    overlayParallaxProgress: 0,
    backProgress: 0,
    ariaLabel: VlProp.optional<string>(),
    rightAriaLabel: VlProp.optional<string>(),
    className: '',
    style: VlProp.optional<VlStyle>(),
  },
  emits: ['update:open', 'update:rightOpen', 'drag-state'],
  slots: ['drawer', 'right-drawer', 'rightDrawer', 'drawer-backdrop', 'drawerBackdrop', 'overlay'],
  setup(ctx) {
    const focusMem = new VlFocusMemory()
    const shellEl = domRef<HTMLDivElement>()
    const measuredHostWidth = signal(390)

    const openModel = ctx.model<boolean>({
      prop: 'open',
      defaultValue: false,
      vueEvent: 'update:open',
      reactEvent: 'onOpenChange',
    })

    const rightOpenModel = ctx.model<boolean>({
      prop: 'rightOpen',
      defaultValue: false,
      vueEvent: 'update:rightOpen',
      reactEvent: 'onRightOpenChange',
    })

    const hasRight = () => ctx.hasSlot('right-drawer') || ctx.hasSlot('rightDrawer')
    const hasLeft = () => ctx.hasSlot('drawer') || !hasRight()

    function measureWidth() {
      if (ctx.props.contained && shellEl.current && shellEl.current.clientWidth > 0) {
        measuredHostWidth.value = shellEl.current.clientWidth
      } else if (typeof window !== 'undefined') {
        measuredHostWidth.value = window.innerWidth
      }
    }

    const isFullScreenMode = computed(
      () =>
        Boolean(ctx.props.fullScreen) &&
        !ctx.props.contained &&
        !(typeof ctx.props.drawerWidth === 'number' && ctx.props.drawerWidth > 0),
    )

    const resolvedDrawerWidth = computed(() => {
      if (typeof ctx.props.drawerWidth === 'number' && ctx.props.drawerWidth > 0) {
        return ctx.props.drawerWidth
      }
      if (isFullScreenMode.value) {
        return measuredHostWidth.value
      }
      if (ctx.props.contained) {
        return Math.min(340, Math.max(248, Math.round(measuredHostWidth.value * 0.84)))
      }
      return Math.min(400, Math.max(276, Math.round(measuredHostWidth.value * 0.86)))
    })

    const resolvedRightWidth = computed(() => {
      if (typeof ctx.props.rightDrawerWidth === 'number' && ctx.props.rightDrawerWidth > 0) {
        return ctx.props.rightDrawerWidth
      }
      return resolvedDrawerWidth.value
    })

    function closeDrawers() {
      if (openModel.value) openModel.set(false)
      if (rightOpenModel.value) rightOpenModel.set(false)
    }

    let unregisterBack: (() => void) | null = null
    ctx.watch(
      () => (openModel.value || rightOpenModel.value) && !ctx.props.contained && !ctx.props.disabled,
      (active) => {
        unregisterBack?.()
        unregisterBack = null
        if (active) {
          unregisterBack = registerBackHandler(() => {
            closeDrawers()
            return true
          }, 150)
        }
      },
      { immediate: true },
    )
    ctx.onCleanup(() => {
      unregisterBack?.()
      unregisterBack = null
    })

    const gesture = createPushDrawerController({
      isOpen: () => openModel.value,
      setOpen: (val) => {
        if (val && rightOpenModel.value) rightOpenModel.set(false)
        openModel.set(val)
      },
      drawerWidth: resolvedDrawerWidth,
      hasLeft,
      isRightOpen: () => rightOpenModel.value,
      setRightOpen: (val) => {
        if (val && openModel.value) openModel.set(false)
        rightOpenModel.set(val)
      },
      rightDrawerWidth: resolvedRightWidth,
      hasRight,
      enabled: () => !ctx.props.disabled,
      ignoreSelector: ctx.props.ignoreSelector,
    })

    ctx.onCleanup(() => gesture.dispose())

    ctx.watch(
      () => openModel.value || rightOpenModel.value,
      (anyOpen, prev) => {
        if (anyOpen && !prev) focusMem.capture()
        else if (!anyOpen && prev) focusMem.restore()
      },
    )

    ctx.watch(
      () =>
        `${gesture.progress.value}|${gesture.rightProgress.value}|${gesture.isDragging.value}|${gesture.velocity.value}`,
      () => {
        ctx.emit('drag-state', {
          progress: gesture.progress.value,
          rightProgress: gesture.rightProgress.value,
          isDragging: gesture.isDragging.value,
          velocity: gesture.velocity.value,
        })
      },
      { immediate: ctx.framework === 'react' },
    )

    ctx.onMount(() => {
      measureWidth()
      const onKeydown = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && (openModel.value || rightOpenModel.value) && !ctx.props.disabled) {
          closeDrawers()
        }
      }
      if (typeof window !== 'undefined') {
        window.addEventListener('resize', measureWidth, { passive: true })
        window.addEventListener('keydown', onKeydown)
      }
      let ro: ResizeObserver | null = null
      if (typeof ResizeObserver !== 'undefined' && shellEl.current) {
        ro = new ResizeObserver(measureWidth)
        ro.observe(shellEl.current)
      }
      return () => {
        ro?.disconnect()
        if (typeof window !== 'undefined') {
          window.removeEventListener('resize', measureWidth)
          window.removeEventListener('keydown', onKeydown)
        }
      }
    })

    ctx.expose({
      progress: gesture.progress,
      rightProgress: gesture.rightProgress,
      isDragging: gesture.isDragging,
      drawerWidth: resolvedDrawerWidth,
      rightDrawerWidth: resolvedRightWidth,
    })

    return () => {
      const messages = getVlMessages()
      const reduced = prefersReducedMotion()
      const backP = ctx.props.backProgress ?? 0
      const effectiveLeftProgress = Math.max(
        0,
        Math.min(1, gesture.progress.value * (1 - backP * 0.25)),
      )
      const rightP = gesture.rightProgress.value
      const leftW = resolvedDrawerWidth.value
      const rightW = resolvedRightWidth.value
      const fullMode = isFullScreenMode.value
      const contained = Boolean(ctx.props.contained)

      const drawerTransformStyle: VlStyle = (() => {
        const p = effectiveLeftProgress
        const scale = reduced ? 1 : 0.92 + 0.08 * p
        const opacity = reduced ? 1 : 0.65 + 0.35 * p
        const offset = (p - 1) * leftW * (reduced ? 1 : 0.28)
        return {
          width: `${leftW}px`,
          opacity: p > 0.001 ? opacity : 0,
          transform: `translate3d(${offset.toFixed(2)}px, 0, 0) scale(${scale.toFixed(4)})`,
          pointerEvents: p > 0.02 ? 'auto' : 'none',
        }
      })()

      const rightDrawerTransformStyle: VlStyle = (() => {
        const p = rightP
        const scale = reduced ? 1 : 0.92 + 0.08 * p
        const opacity = reduced ? 1 : 0.65 + 0.35 * p
        const offset = (1 - p) * rightW * (reduced ? 1 : 0.28)
        return {
          width: `${rightW}px`,
          opacity: p > 0.001 ? opacity : 0,
          transform: `translate3d(${offset.toFixed(2)}px, 0, 0) scale(${scale.toFixed(4)})`,
          pointerEvents: p > 0.02 ? 'auto' : 'none',
        }
      })()

      const pushedMainTransformStyle: VlStyle = (() => {
        const leftP = effectiveLeftProgress
        const parallax = (ctx.props.overlayParallaxProgress ?? 0) * -18
        const offset = leftP * leftW - rightP * rightW + parallax
        const activeP = Math.max(leftP, rightP)
        const cornerR = ctx.props.contentCornerRadius ?? 0
        const radius = cornerR > 0 && activeP > 0.001 ? cornerR * Math.min(1, activeP * 3) : 0
        const shadowStrength =
          activeP > 0.01 ? (fullMode ? Math.sin(activeP * Math.PI) : activeP) : 0
        const next: VlStyle = {
          transform: `translate3d(${offset.toFixed(2)}px, 0, 0)`,
          borderRadius: radius > 0 ? `${radius.toFixed(1)}px` : undefined,
        }
        if (shadowStrength > 0.01) {
          const dir = leftP >= rightP ? -1 : 1
          next.boxShadow = `${dir * 12}px 0 28px rgba(0, 0, 0, ${(shadowStrength * 0.2).toFixed(3)})`
        }
        return next
      })()

      const effectiveScrimOpacity = fullMode
        ? 0
        : Math.max(effectiveLeftProgress, rightP) * (ctx.props.scrimOpacity ?? 0.28)

      return (
        <div
          ref={shellEl}
          class={cx(
            'vl-push-shell shape-rect',
            contained && 'contained',
            fullMode && 'is-fullscreen-drawer',
            ctx.props.className,
          )}
          style={ctx.props.style}
          onPointerDown={gesture.onPointerDown}
          onClickCapture={gesture.onClickCapture}
        >
          {ctx.hasSlot('drawer-backdrop') ? (
            <div class="vl-drawer-backdrop-slot">{ctx.slot('drawer-backdrop')}</div>
          ) : null}

          {hasLeft() ? (
            <aside
              class={cx(
                'vl-push-drawer side-left shape-rect',
                gesture.isDragging.value && 'dragging',
                contained && 'contained',
                fullMode && 'fullscreen',
              )}
              style={drawerTransformStyle}
              aria-hidden={!openModel.value && !gesture.isDragging.value}
              aria-label={ctx.props.ariaLabel ?? messages.pushDrawer.leftAriaLabel}
            >
              <VlMotionOverlay className="vl-push-drawer-overlay">
                {ctx.slot('drawer')}
              </VlMotionOverlay>
            </aside>
          ) : null}

          {hasRight() ? (
            <aside
              class={cx(
                'vl-push-drawer side-right shape-rect',
                gesture.isDragging.value && 'dragging',
                contained && 'contained',
              )}
              style={rightDrawerTransformStyle}
              aria-hidden={!rightOpenModel.value && !gesture.isDragging.value}
              aria-label={ctx.props.rightAriaLabel ?? messages.pushDrawer.rightAriaLabel}
            >
              <VlMotionOverlay className="vl-push-drawer-overlay">
                {ctx.slot('right-drawer')}
              </VlMotionOverlay>
            </aside>
          ) : null}

          <div
            class={cx(
              'vl-push-stage vl-motion-shadow shape-rect',
              gesture.isDragging.value && 'dragging',
            )}
            style={pushedMainTransformStyle}
          >
            <VlMotionOverlay className="vl-push-stage-overlay">
              {ctx.slot('default')}
            </VlMotionOverlay>

            <div
              class={cx(
                'vl-drawer-scrim',
                Math.max(gesture.progress.value, rightP) > 0.02 && 'active',
                gesture.isDragging.value && 'dragging',
              )}
              style={{ opacity: effectiveScrimOpacity }}
              onClick={closeDrawers}
            />
          </div>

          {ctx.slot('overlay')}
        </div>
      )
    }
  },
})
