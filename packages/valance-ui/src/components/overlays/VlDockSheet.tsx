import { defineVlComponent, VlProp } from '../../kernel/component'
import { computed, signal, unwrapValue } from '../../kernel/signal'
import { cx, domRef, rawEvent, VlFragment, vl } from '../../kernel/vnode'
import { registerBackHandler } from '../../stores/backStackStore'
import { messagesSignal } from '../../stores/localeStore'
import { VlFocusMemory } from '../../styles/motion'
import { vlRubberBand } from '../../styles/vlSpring'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlScrollArea, type VlScrollAreaHandle } from '../layout/VlScrollArea'
import { VlBottomDock, type BottomDockItem } from '../navigation/VlBottomDock'
import { VlButton, VlMotionOverlay } from '../primitives'
import {
  DOCK_STYLE_CONTEXT,
  vlConcentricFloatingTopRadius,
  type VlDockStyle,
} from './vlDockSheetMetrics'

export type DockSheetDetent = 'docked' | 'half' | 'full'

export interface DockSheetMorphState {
  detent: DockSheetDetent
  height: number
  expandRatio: number
  morphFactor: number
  inset: number
  radius: number
  isDragging: boolean
}

const NAV_FRAME_PAD = 6

export interface VlDockSheetProps {
  detent?: DockSheetDetent
  onDetentChange?: (detent: DockSheetDetent) => void
  dockHeight?: number
  peekHeight?: number
  navHeight?: number
  dockMargin?: number
  halfRatio?: number
  fullRatio?: number
  floating?: boolean
  dockStyle?: VlDockStyle
  contained?: boolean
  title?: string
  badge?: string
  icon?: IconName
  ariaLabel?: string
  navItems?: BottomDockItem[]
  activeNav?: string
  onActiveNavChange?: (id: string) => void
  onNavSelect?: (id: string) => void
  onMorphState?: (state: DockSheetMorphState) => void
  onProgress?: (expandProgress: number) => void
  dockLeft?: any
  header?: any
  dockRight?: any
  children?: any
  className?: string
}

export const VlDockSheet = defineVlComponent<VlDockSheetProps>({
  name: 'VlDockSheet',
  props: {
    detent: VlProp.optional<DockSheetDetent>(),
    dockHeight: 58,
    peekHeight: 46,
    navHeight: VlProp.optional<number>(),
    dockMargin: 12,
    halfRatio: 0.58,
    fullRatio: 0.88,
    floating: VlProp.bool(),
    dockStyle: VlProp.optional<VlDockStyle>(),
    contained: false,
    title: VlProp.optional<string>(),
    badge: VlProp.optional<string>(),
    icon: VlProp.def<IconName>('comment'),
    ariaLabel: VlProp.optional<string>(),
    navItems: VlProp.optional<BottomDockItem[]>(),
    activeNav: VlProp.optional<string>(),
  },
  slots: ['dock-left', 'dockLeft', 'header', 'dock-right', 'dockRight'],
  emits: ['update:detent', 'update:activeNav', 'nav-select', 'morph-state', 'progress'],
  setup(ctx) {
    const detentModel = ctx.model<DockSheetDetent>({
      prop: 'detent',
      defaultValue: 'docked',
    })

    const activeNavModel = ctx.model<string>({
      prop: 'activeNav',
      defaultValue: '',
    })

    const injectedDockStyle = ctx.inject(DOCK_STYLE_CONTEXT)
    const focusMem = new VlFocusMemory()

    const sheetRef = domRef<HTMLElement>()
    const scrollAreaHandle = signal<VlScrollAreaHandle | null>(null)

    const hostHeight = signal(760)
    const hostWidth = signal(390)
    const isDragging = signal(false)
    const navPressed = signal(false)
    const navFollow = signal({ x: 0, y: 0, dragging: false })
    const dragHeight = signal<number | null>(null)

    let startY = 0
    let startHeight = 58
    let lastY = 0
    let lastTime = 0
    let velocityY = 0
    let movedBeyondTap = false
    let bodyStartX = 0
    let bodyStartY = 0
    let bodyStartTime = 0
    let bodyPullActive = false
    let bodyLockedInner = false
    let moveRaf: number | null = null
    let settleRaf: number | null = null
    let lastMoveApplyMs = 0
    let pendingDragHeight = 0

    const isFloating = computed(() => {
      if (ctx.props.dockStyle !== undefined) return ctx.props.dockStyle === 'floating'
      if (ctx.props.floating !== undefined) return ctx.props.floating
      const scoped = injectedDockStyle !== null ? unwrapValue(injectedDockStyle) : 'floating'
      return scoped === 'floating'
    })

    const hasNav = computed(() => Boolean(ctx.props.navItems && ctx.props.navItems.length > 0))

    const effectiveNavHeight = computed(() => {
      if (typeof ctx.props.navHeight === 'number' && ctx.props.navHeight > 0) {
        return ctx.props.navHeight
      }
      if (!isFloating.value) return 60
      return Math.round(Math.min(66, Math.max(58, hostWidth.value * 0.152)))
    })

    const effectiveDockedHeight = computed(() => {
      const dockH = ctx.props.dockHeight ?? 58
      const peekH = ctx.props.peekHeight ?? 46
      if (!hasNav.value) return dockH
      return isFloating.value
        ? peekH + effectiveNavHeight.value + NAV_FRAME_PAD + 2
        : peekH + effectiveNavHeight.value + 1
    })

    const dockRadius = computed(() => {
      if (!isFloating.value) return 0
      const dockH = ctx.props.dockHeight ?? 58
      return hasNav.value ? Math.round(effectiveNavHeight.value / 2 + NAV_FRAME_PAD + 1) : dockH / 2
    })

    const expandedFloatingTopRadius = vlConcentricFloatingTopRadius()

    const fullSheetHeight = computed(() =>
      Math.max(
        effectiveDockedHeight.value + 180,
        Math.round(hostHeight.value * (ctx.props.fullRatio ?? 0.88)),
      ),
    )

    const halfSheetHeight = computed(() =>
      Math.max(
        effectiveDockedHeight.value + 120,
        Math.round(hostHeight.value * (ctx.props.halfRatio ?? 0.58)),
      ),
    )

    function getDetentHeight(d: DockSheetDetent): number {
      if (d === 'docked') return effectiveDockedHeight.peek()
      if (d === 'half') return halfSheetHeight.peek()
      return fullSheetHeight.peek()
    }

    function measureHost() {
      const parent = sheetRef.current?.parentElement
      if (parent && parent.clientHeight > 0) {
        hostHeight.value = parent.clientHeight
        if (parent.clientWidth > 0) hostWidth.value = parent.clientWidth
      } else if (typeof window !== 'undefined') {
        hostHeight.value = Math.max(360, window.innerHeight - 50)
        hostWidth.value = window.innerWidth || 390
      }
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

    function clampHeightWithRubberBand(val: number): number {
      const minH = effectiveDockedHeight.peek()
      const maxH = fullSheetHeight.peek()
      if (val < minH) {
        return minH + vlRubberBand(val - minH, 28, 0.55)
      }
      if (val > maxH) {
        return maxH + vlRubberBand(val - maxH, 32, 0.55)
      }
      return val
    }

    function releaseDragHeightSmoothly() {
      cancelSettleRaf()
      if (typeof requestAnimationFrame === 'function') {
        settleRaf = requestAnimationFrame(() => {
          settleRaf = null
          dragHeight.value = null
        })
      } else {
        dragHeight.value = null
      }
    }

    function cleanupListeners() {
      if (typeof window === 'undefined') return
      window.removeEventListener('pointermove', onWindowMove)
      window.removeEventListener('pointerup', finishDrag)
      window.removeEventListener('pointercancel', finishDrag)
    }

    function finishDrag() {
      if (!isDragging.peek()) return
      if (moveRaf !== null) {
        cancelMoveRaf()
        dragHeight.value = pendingDragHeight
      }
      const finalH = dragHeight.peek() ?? startHeight
      isDragging.value = false
      cleanupListeners()

      if (!movedBeyondTap) {
        dragHeight.value = null
        return
      }

      const curDetent = detentModel.value
      const fullH = fullSheetHeight.peek()
      const halfH = halfSheetHeight.peek()
      const dockH = effectiveDockedHeight.peek()

      let nextDetent: DockSheetDetent = curDetent
      if (velocityY < -0.35) {
        nextDetent = curDetent === 'docked' ? 'half' : 'full'
      } else if (velocityY > 0.38) {
        nextDetent = curDetent === 'full' ? 'half' : 'docked'
      } else {
        const deltaFromStart = finalH - startHeight
        const halfFullSpan = Math.max(80, fullH - halfH)
        if (curDetent === 'half' && deltaFromStart > Math.min(72, halfFullSpan * 0.28)) {
          nextDetent = 'full'
        } else {
          const candidates: { detent: DockSheetDetent; dist: number }[] = [
            { detent: 'full', dist: Math.abs(finalH - fullH) },
            { detent: 'half', dist: Math.abs(finalH - halfH) },
            { detent: 'docked', dist: Math.abs(finalH - dockH) },
          ]
          candidates.sort((a, b) => a.dist - b.dist)
          if (candidates[0]) nextDetent = candidates[0].detent
        }
      }

      detentModel.set(nextDetent)
      releaseDragHeightSmoothly()
    }

    function onWindowMove(e: PointerEvent) {
      if (!isDragging.peek()) return
      const dy = e.clientY - startY
      if (Math.abs(dy) > 3) movedBeyondTap = true
      if (e.cancelable) e.preventDefault()

      const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
      const dt = Math.max(1, now - lastTime)
      velocityY = (e.clientY - lastY) / dt
      lastY = e.clientY
      lastTime = now

      pendingDragHeight = clampHeightWithRubberBand(startHeight - dy)
      if (
        !e.isTrusted ||
        lastMoveApplyMs === 0 ||
        now - lastMoveApplyMs >= 4 ||
        typeof requestAnimationFrame !== 'function'
      ) {
        cancelMoveRaf()
        lastMoveApplyMs = now
        dragHeight.value = pendingDragHeight
      } else if (moveRaf === null) {
        moveRaf = requestAnimationFrame(() => {
          moveRaf = null
          if (!isDragging.peek()) return
          lastMoveApplyMs = typeof performance !== 'undefined' ? performance.now() : Date.now()
          dragHeight.value = pendingDragHeight
        })
      }
    }

    function onHandlePointerDown(ev: PointerEvent | unknown) {
      const e = rawEvent<PointerEvent>(ev)
      if (e.button !== 0 || typeof window === 'undefined') return
      cancelMoveRaf()
      cancelSettleRaf()
      measureHost()
      isDragging.value = true
      movedBeyondTap = false
      lastMoveApplyMs = 0
      startY = e.clientY
      lastY = e.clientY
      lastTime = typeof performance !== 'undefined' ? performance.now() : Date.now()
      velocityY = 0
      const startH = getDetentHeight(detentModel.value)
      startHeight = startH
      dragHeight.value = startH

      ;(e.currentTarget as HTMLElement | null)?.setPointerCapture?.(e.pointerId)

      window.addEventListener('pointermove', onWindowMove, { passive: false })
      window.addEventListener('pointerup', finishDrag)
      window.addEventListener('pointercancel', finishDrag)
    }

    function onBodyTouchStart(ev: TouchEvent | unknown) {
      const e = rawEvent<TouchEvent>(ev)
      if (detentModel.value === 'docked' || !e.touches || e.touches.length !== 1) return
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
      const curDetent = detentModel.value
      if (curDetent === 'docked' || !e.touches || e.touches.length !== 1 || bodyLockedInner) return
      const t = e.touches[0]!
      const dx = t.clientX - bodyStartX
      const dy = t.clientY - bodyStartY

      if (!bodyPullActive) {
        if (Math.hypot(dx, dy) < 6) return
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

        const canPullDown = dy > 0 && atTop
        const canPullUp = dy < 0 && atBottom && curDetent !== 'full'

        if (canPullDown || canPullUp) {
          bodyPullActive = true
          measureHost()
          isDragging.value = true
          movedBeyondTap = true
          const engagedY = bodyStartY + Math.sign(dy) * Math.min(6, Math.abs(dy))
          startY = engagedY
          lastY = t.clientY
          lastTime = bodyStartTime
          velocityY = 0
          const startH = getDetentHeight(curDetent)
          startHeight = startH
          dragHeight.value = clampHeightWithRubberBand(startH - (t.clientY - engagedY))
        } else {
          bodyLockedInner = true
          return
        }
      }

      if (e.cancelable) e.preventDefault()
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
      const dt = Math.max(1, now - lastTime)
      velocityY = (t.clientY - lastY) / dt
      lastY = t.clientY
      lastTime = now
      dragHeight.value = clampHeightWithRubberBand(startHeight - (t.clientY - startY))
    }

    function onBodyTouchEnd() {
      if (!bodyPullActive) {
        bodyLockedInner = false
        return
      }
      bodyPullActive = false
      bodyLockedInner = false
      finishDrag()
    }

    let unregBack: (() => void) | null = null
    ctx.watch(
      () => !ctx.props.contained && detentModel.value !== 'docked',
      (active) => {
        if (active && !unregBack) {
          unregBack = registerBackHandler(() => {
            detentModel.set('docked')
            return true
          }, 200)
        } else if (!active && unregBack) {
          unregBack()
          unregBack = null
        }
      },
      { immediate: true },
    )

    let prevExpanded = detentModel.value !== 'docked'
    ctx.watch(
      () => detentModel.value !== 'docked',
      (exp) => {
        if (exp && !prevExpanded) focusMem.capture()
        else if (!exp && prevExpanded) focusMem.restore()
        prevExpanded = exp
      },
    )

    function emitMorphSnapshot() {
      const d = detentModel.value
      const dragging = isDragging.peek()
      const dh = dragHeight.peek()
      const dockH = effectiveDockedHeight.peek()
      const fullH = fullSheetHeight.peek()
      const curH = dragging && dh !== null ? dh : getDetentHeight(d)
      const span = Math.max(1, fullH - dockH)
      const expandRatio = Math.max(0, Math.min(1, (curH - dockH) / span))
      const morphFactor = Math.max(0, Math.min(1, expandRatio / 0.35))
      const floating = isFloating.peek()
      const hw = hostWidth.peek()
      const dm = ctx.props.dockMargin ?? 12
      const dockedTargetWidth = floating
        ? Math.min(380, Math.max(220, hw - Math.max(dm, 20) * 2))
        : hw
      const dockedInsetX = floating ? Math.max(dm, (hw - dockedTargetWidth) / 2) : 0
      const inset = floating ? Math.round((1 - morphFactor) * dockedInsetX * 10) / 10 : 0
      const radius = floating
        ? Math.round(
            ((1 - morphFactor) * dockRadius.peek() + morphFactor * expandedFloatingTopRadius) * 10,
          ) / 10
        : 0
      const ratio = Math.round(expandRatio * 1000) / 1000
      ctx.emit('progress', ratio)
      ctx.emit('morph-state', {
        detent: d,
        height: Math.round(curH),
        expandRatio: ratio,
        morphFactor: Math.round(morphFactor * 1000) / 1000,
        inset,
        radius,
        isDragging: dragging,
      } satisfies DockSheetMorphState)
    }

    ctx.watch(
      () =>
        `${detentModel.value}|${isDragging.value}|${dragHeight.value ?? 'null'}|${isFloating.value}|${hostHeight.value}|${hostWidth.value}`,
      () => emitMorphSnapshot(),
    )

    ctx.onMount(() => {
      measureHost()
      emitMorphSnapshot()
      const parent = sheetRef.current?.parentElement
      let ro: ResizeObserver | null = null
      if (typeof ResizeObserver !== 'undefined' && parent) {
        ro = new ResizeObserver(measureHost)
        ro.observe(parent)
      }
      return () => {
        unregBack?.()
        cancelMoveRaf()
        cancelSettleRaf()
        ro?.disconnect()
        cleanupListeners()
      }
    })

    return () => {
      const {
        dockHeight = 58,
        peekHeight = 46,
        dockMargin = 12,
        contained,
        title,
        badge,
        icon = 'comment',
        ariaLabel,
        navItems,
      } = ctx.props
      const messages = messagesSignal.value
      const d = detentModel.value
      const dragging = isDragging.value
      const dh = dragHeight.value
      const floating = isFloating.value
      const navPresent = hasNav.value
      const effNavH = effectiveNavHeight.value
      const effDockH = effectiveDockedHeight.value
      const fullH = fullSheetHeight.value
      const hw = hostWidth.value
      const dRad = dockRadius.value
      const nPressed = navPressed.value
      const nFollow = navFollow.value

      const curH = dragging && dh !== null ? dh : d === 'docked' ? effDockH : d === 'half' ? halfSheetHeight.value : fullH
      const span = Math.max(1, fullH - effDockH)
      const expandRatio = Math.max(0, Math.min(1, (curH - effDockH) / span))
      const morphFactor = Math.max(0, Math.min(1, expandRatio / 0.35))
      const isExpanded = d !== 'docked'

      const dockedTargetWidth = floating
        ? Math.min(380, Math.max(220, hw - Math.max(dockMargin, 20) * 2))
        : hw
      const dockedInsetX = floating ? Math.max(dockMargin, (hw - dockedTargetWidth) / 2) : 0

      const computedInset = floating ? Math.round((1 - morphFactor) * dockedInsetX * 10) / 10 : 0
      const computedBottom = floating ? Math.round((1 - morphFactor) * dockMargin * 10) / 10 : 0
      const computedTopRadius = floating
        ? Math.round(((1 - morphFactor) * dRad + morphFactor * expandedFloatingTopRadius) * 10) / 10
        : 0
      const computedBottomRadius = floating ? Math.round((1 - morphFactor) * dRad * 10) / 10 : 0

      const safeFactor = floating ? morphFactor : 1
      const bottomSafeFactor = floating ? 1 - morphFactor : 0
      const heightPx = Math.round(curH)
      const borderRadiusStr = floating
        ? computedBottomRadius === computedTopRadius
          ? `${computedTopRadius}px`
          : `${computedTopRadius}px ${computedTopRadius}px ${computedBottomRadius}px ${computedBottomRadius}px`
        : '0px'

      const applyFollow =
        navPresent &&
        floating &&
        !isExpanded &&
        !dragging &&
        (nPressed || nFollow.dragging || nFollow.x !== 0 || nFollow.y !== 0)
      const dockScale = nPressed || nFollow.dragging ? 1.03 : 1
      const followTransform = applyFollow
        ? `translate3d(${nFollow.x}px, ${nFollow.y}px, 0) scale(${dockScale})`
        : undefined
      const shadowStyle =
        morphFactor > 0.02
          ? { boxShadow: `0 -10px 30px rgba(0, 0, 0, ${(0.16 * morphFactor).toFixed(3)})` }
          : {}

      const sheetStyle: Record<string, string | number | undefined> = contained
        ? {
            height: `${heightPx}px`,
            left: `${computedInset}px`,
            right: `${computedInset}px`,
            bottom: `${computedBottom}px`,
            paddingBottom: '0px',
            borderRadius: borderRadiusStr,
            ...shadowStyle,
            ...(followTransform ? { transform: followTransform } : {}),
          }
        : {
            height: `calc(${heightPx}px + ${safeFactor.toFixed(3)} * var(--vl-safe-bottom, env(safe-area-inset-bottom, 0px)))`,
            left: `${computedInset}px`,
            right: `${computedInset}px`,
            bottom: `calc(${computedBottom}px + ${bottomSafeFactor.toFixed(3)} * var(--vl-safe-bottom, env(safe-area-inset-bottom, 0px)))`,
            paddingBottom: `calc(${safeFactor.toFixed(3)} * var(--vl-safe-bottom, env(safe-area-inset-bottom, 0px)))`,
            borderRadius: borderRadiusStr,
            ...shadowStyle,
            ...(followTransform ? { transform: followTransform } : {}),
          }

      const navPadX = floating ? Math.round((NAV_FRAME_PAD + morphFactor * dockedInsetX) * 10) / 10 : 0
      const navSlotStyle = {
        '--dock-capsule-height': `${effNavH}px`,
        paddingLeft: `${navPadX}px`,
        paddingRight: `${navPadX}px`,
      }

      const hasLeftSlot = ctx.hasSlot('dock-left') || ctx.hasSlot('header')
      const hasRightSlot = ctx.hasSlot('dock-right')

      return (
        <VlFragment>
          <div
            class={cx(
              'vl-dock-sheet-scrim',
              expandRatio > 0.02 && 'active',
              dragging && 'dragging',
              !navPresent && 'standalone',
            )}
            style={{ opacity: expandRatio * 0.36 }}
            onClick={() => detentModel.set('docked')}
          />

          <section
            ref={sheetRef}
            class={cx(
              'vl-dock-sheet vl-motion-shadow',
              dragging && 'dragging',
              isExpanded && 'expanded',
              navPresent ? 'unified' : 'standalone',
              !floating && 'flush',
              nPressed && 'nav-pressed',
              nFollow.dragging && !isExpanded && 'nav-dragging',
            )}
            style={sheetStyle}
            aria-label={ariaLabel ?? messages.dockSheet.ariaLabel}
          >
            <VlMotionOverlay className="vl-dock-sheet-overlay">
              <div
                class="vl-dock-header"
                style={{
                  height: `${navPresent ? peekHeight : dockHeight}px`,
                  minHeight: `${navPresent ? peekHeight : dockHeight}px`,
                }}
                onPointerDown={onHandlePointerDown}
                onClick={() => {
                  if (movedBeyondTap) {
                    movedBeyondTap = false
                    return
                  }
                  detentModel.set(d === 'docked' ? 'half' : 'docked')
                }}
              >
                <div class="vl-handle-zone" aria-hidden="true">
                  <span
                    class={cx(
                      'vl-sheet-handle',
                      dragging && 'active',
                      navPresent && 'unified',
                    )}
                  />
                </div>

                <div class="vl-dock-bar-row">
                  <div class="vl-dock-left">
                    {hasLeftSlot ? (
                      ctx.hasSlot('dock-left') ? (
                        ctx.slot('dock-left')
                      ) : (
                        ctx.slot('header')
                      )
                    ) : (
                      <VlFragment>
                        <span
                          class={cx(
                            'vl-dock-icon',
                            isExpanded && 'active',
                            navPresent && 'is-circle',
                          )}
                        >
                          <VlIcon name={icon} size={navPresent ? 15 : 14} />
                        </span>
                        <span class="vl-dock-title">
                          {title ?? messages.dockSheet.defaultTitle}
                        </span>
                        {badge && <span class="vl-dock-sheet-badge shape-pill">{badge}</span>}
                      </VlFragment>
                    )}
                  </div>

                  <div class="vl-dock-right">
                    {hasRightSlot && ctx.slot('dock-right')}
                    <VlButton
                      size="xs"
                      shape="pill"
                      variant={isExpanded ? 'primary' : 'neutral'}
                      className={cx('vl-dock-action-pill', isExpanded && 'expanded')}
                      title={
                        d === 'docked'
                          ? messages.dockSheet.expandTitle
                          : d === 'half'
                            ? messages.dockSheet.fullTitle
                            : messages.dockSheet.collapseTitle
                      }
                      onPointerDown={(e: PointerEvent) => e.stopPropagation()}
                      onClick={(e: MouseEvent) => {
                        e.stopPropagation()
                        if (d === 'full') detentModel.set('docked')
                        else if (d === 'half') detentModel.set('full')
                        else detentModel.set('half')
                      }}
                    >
                      {d === 'docked'
                        ? messages.dockSheet.expandPill
                        : d === 'half'
                          ? messages.dockSheet.fullPill
                          : messages.dockSheet.collapsePill}
                    </VlButton>
                  </div>
                </div>
              </div>

              <div
                class={cx(
                  'vl-dock-body-wrap',
                  !isExpanded && !dragging && expandRatio <= 0.01 && 'collapsed',
                )}
                onTouchStart={onBodyTouchStart}
                onTouchMove={onBodyTouchMove}
                onTouchEnd={onBodyTouchEnd}
                onTouchCancel={onBodyTouchEnd}
              >
                <VlScrollArea
                  onReady={(h: VlScrollAreaHandle | null) => {
                    scrollAreaHandle.value = h
                  }}
                  className="vl-dock-scroll"
                  style={{ opacity: morphFactor }}
                >
                  {ctx.slot('default')}
                </VlScrollArea>
              </div>

              {navPresent && navItems && (
                <div
                  class={cx('vl-dock-nav-slot', !floating && 'flush')}
                  style={navSlotStyle}
                >
                  <VlBottomDock
                    embedded
                    modelValue={activeNavModel.value || navItems[0]?.id || ''}
                    items={navItems}
                    variant={floating ? 'capsule' : 'bar'}
                    ariaLabel={messages.dockSheet.bottomNavAria}
                    onChange={(id: string) => {
                      activeNavModel.set(id)
                      ctx.emit('nav-select', id)
                      if (detentModel.value !== 'docked') detentModel.set('docked')
                    }}
                    onPressChange={(p: boolean) => {
                      navPressed.value = p
                    }}
                    onDragFollow={(f: { x: number; y: number; dragging: boolean }) => {
                      navFollow.value = f
                    }}
                  />
                </div>
              )}
            </VlMotionOverlay>
          </section>
        </VlFragment>
      )
    }
  },
})
