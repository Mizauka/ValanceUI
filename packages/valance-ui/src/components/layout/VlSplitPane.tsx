import { createSplitResizeController } from '../../controllers/splitResizeController'
import { defineVlComponent, VlProp } from '../../kernel/component'
import { signal } from '../../kernel/signal'
import { cx, domRef, rawEvent, vl, VlFragment, type VlStyle } from '../../kernel/vnode'
import { getVlMessages } from '../../stores/localeStore'

export interface VlSplitPaneProps {
  activity?: any
  left?: any
  center?: any
  right?: any
  children?: any
  leftVisible?: boolean
  rightVisible?: boolean
  leftWidth?: number
  rightWidth?: number
  onLeftWidthChange?: (width: number) => void
  onRightWidthChange?: (width: number) => void
  minLeftWidth?: number
  minRightWidth?: number
  maxLeftWidth?: number
  maxRightWidth?: number
  defaultLeftWidth?: number
  defaultRightWidth?: number
  minCenterWidth?: number
  activityBarWidth?: number
  dualMode?: boolean
  dualSideRatio?: number
  onDualSideRatioChange?: (ratio: number) => void
  minDualSidePx?: number
  maxDualSideRatio?: number
  defaultDualSideRatio?: number
  hasLeft?: boolean
  hasRight?: boolean
  leftSashTitle?: string
  rightSashTitle?: string
  initialLeftWidth?: number
  className?: string
  style?: VlStyle
}

const SASH_WIDTH = 10

export interface VlSplitPaneHandle {
  readonly containerRef: HTMLDivElement | null
}

export const VlSplitPane = defineVlComponent<VlSplitPaneProps, VlSplitPaneHandle>({
  name: 'VlSplitPane',
  props: {
    leftVisible: true,
    rightVisible: VlProp.bool(),
    leftWidth: VlProp.optional<number>(),
    rightWidth: VlProp.optional<number>(),
    minLeftWidth: 236,
    minRightWidth: 224,
    maxLeftWidth: 520,
    maxRightWidth: 520,
    defaultLeftWidth: 288,
    defaultRightWidth: 288,
    minCenterWidth: 280,
    activityBarWidth: 50,
    dualMode: false,
    dualSideRatio: 0.4,
    minDualSidePx: 210,
    maxDualSideRatio: 0.62,
    defaultDualSideRatio: 0.4,
    hasLeft: VlProp.bool(),
    hasRight: VlProp.bool(),
    leftSashTitle: VlProp.optional<string>(),
    rightSashTitle: VlProp.optional<string>(),
    initialLeftWidth: VlProp.optional<number>(),
    className: '',
    style: VlProp.optional<VlStyle>(),
  },
  emits: ['update:leftWidth', 'update:rightWidth', 'update:dualSideRatio'],
  slots: ['activity', 'left', 'center', 'right'],
  setup(ctx) {
    const containerEl = domRef<HTMLDivElement>()
    const containerWidth = signal(1280)

    const leftWidthModel = ctx.model<number>({
      prop: 'leftWidth',
      defaultProp: 'initialLeftWidth',
      defaultValue: ctx.props.defaultLeftWidth ?? 288,
      vueEvent: 'update:leftWidth',
      reactEvent: 'onLeftWidthChange',
    })

    const rightWidthModel = ctx.model<number>({
      prop: 'rightWidth',
      defaultValue: ctx.props.defaultRightWidth ?? 288,
      vueEvent: 'update:rightWidth',
      reactEvent: 'onRightWidthChange',
    })

    const dualRatioModel = ctx.model<number>({
      prop: 'dualSideRatio',
      defaultValue: ctx.props.defaultDualSideRatio ?? 0.4,
      vueEvent: 'update:dualSideRatio',
      reactEvent: 'onDualSideRatioChange',
    })

    function measureContainer() {
      if (containerEl.current?.clientWidth) {
        containerWidth.value = containerEl.current.clientWidth
      } else if (typeof window !== 'undefined') {
        containerWidth.value = window.innerWidth
      }
    }

    ctx.onMount(() => {
      measureContainer()
      if (typeof window !== 'undefined') {
        window.addEventListener('resize', measureContainer, { passive: true })
      }
      let ro: ResizeObserver | null = null
      if (typeof ResizeObserver !== 'undefined' && containerEl.current) {
        ro = new ResizeObserver(measureContainer)
        ro.observe(containerEl.current)
      }
      return () => {
        ro?.disconnect()
        if (typeof window !== 'undefined') {
          window.removeEventListener('resize', measureContainer)
        }
      }
    })

    const getContainerWidth = () => containerEl.current?.clientWidth || containerWidth.value
    const getDualAvailableWidth = () =>
      Math.max(460, getContainerWidth() - (ctx.props.activityBarWidth ?? 50) - SASH_WIDTH)

    const getDualSidePx = () => {
      const avail = getDualAvailableWidth()
      const minDual = ctx.props.minDualSidePx ?? 210
      const minCenter = ctx.props.minCenterWidth ?? 280
      const raw = Math.round(avail * dualRatioModel.value)
      const maxPx = Math.max(minDual, avail - minCenter)
      return Math.max(minDual, Math.min(maxPx, raw))
    }

    const getEffectiveLeftWidth = () => (ctx.props.dualMode ? getDualSidePx() : leftWidthModel.value)
    const getEffectiveRightWidth = () => (ctx.props.dualMode ? getDualSidePx() : rightWidthModel.value)

    function resolvePaneFlags() {
      const isTwoPaneReactShorthand =
        ctx.framework === 'react' &&
        !ctx.hasSlot('center') &&
        !ctx.hasSlot('default') &&
        ctx.hasSlot('left') &&
        ctx.hasSlot('right') &&
        ctx.rawProps.hasRight === undefined
      const resolvedHasLeft =
        ctx.rawProps.hasLeft !== undefined
          ? Boolean(ctx.props.hasLeft)
          : ctx.framework === 'vue'
            ? true
            : ctx.hasSlot('left')
      const resolvedHasRight =
        ctx.rawProps.hasRight !== undefined
          ? Boolean(ctx.props.hasRight)
          : isTwoPaneReactShorthand
            ? false
            : ctx.framework === 'vue'
              ? true
              : ctx.hasSlot('right')
      const resolvedRightVisible =
        ctx.rawProps.rightVisible !== undefined
          ? Boolean(ctx.props.rightVisible)
          : ctx.framework === 'vue'
            ? false
            : resolvedHasRight
      return { isTwoPaneReactShorthand, resolvedHasLeft, resolvedHasRight, resolvedRightVisible }
    }

    const leftSash = createSplitResizeController({
      side: 'left',
      getWidth: getEffectiveLeftWidth,
      setWidth: (nextPx) => {
        const minDual = ctx.props.minDualSidePx ?? 210
        const minL = ctx.props.minLeftWidth ?? 236
        const activeMin = ctx.props.dualMode ? minDual : minL
        const clampedPx = Math.max(activeMin, nextPx)
        if (ctx.props.dualMode) {
          const maxRatio = ctx.props.maxDualSideRatio ?? 0.62
          const ratio = Math.max(0.28, Math.min(maxRatio, clampedPx / getDualAvailableWidth()))
          dualRatioModel.set(Math.round(ratio * 1000) / 1000)
        } else {
          leftWidthModel.set(clampedPx)
        }
      },
      minWidth: Math.min(ctx.props.minLeftWidth ?? 236, ctx.props.minDualSidePx ?? 210),
      maxWidth: Math.max(ctx.props.maxLeftWidth ?? 520, 680),
      defaultWidth: ctx.props.defaultLeftWidth ?? 288,
      getMaxAllowed: () => {
        const minDual = ctx.props.minDualSidePx ?? 210
        const minCenter = ctx.props.minCenterWidth ?? 280
        if (ctx.props.dualMode) return Math.max(minDual, getDualAvailableWidth() - minCenter)
        const { resolvedHasRight, resolvedRightVisible } = resolvePaneFlags()
        const total = getContainerWidth()
        const occupiedRight =
          resolvedHasRight && resolvedRightVisible ? rightWidthModel.value + SASH_WIDTH : 0
        return Math.min(
          ctx.props.maxLeftWidth ?? 520,
          total - (ctx.props.activityBarWidth ?? 50) - SASH_WIDTH - occupiedRight - minCenter,
        )
      },
    })

    const rightSash = createSplitResizeController({
      side: 'right',
      getWidth: getEffectiveRightWidth,
      setWidth: (nextPx) => {
        const minDual = ctx.props.minDualSidePx ?? 210
        const minR = ctx.props.minRightWidth ?? 224
        const activeMin = ctx.props.dualMode ? minDual : minR
        const clampedPx = Math.max(activeMin, nextPx)
        if (ctx.props.dualMode) {
          const maxRatio = ctx.props.maxDualSideRatio ?? 0.62
          const ratio = Math.max(0.28, Math.min(maxRatio, clampedPx / getDualAvailableWidth()))
          dualRatioModel.set(Math.round(ratio * 1000) / 1000)
        } else {
          rightWidthModel.set(clampedPx)
        }
      },
      minWidth: Math.min(ctx.props.minRightWidth ?? 224, ctx.props.minDualSidePx ?? 210),
      maxWidth: Math.max(ctx.props.maxRightWidth ?? 520, 680),
      defaultWidth: ctx.props.defaultRightWidth ?? 288,
      getMaxAllowed: () => {
        const minDual = ctx.props.minDualSidePx ?? 210
        const minCenter = ctx.props.minCenterWidth ?? 280
        if (ctx.props.dualMode) return Math.max(minDual, getDualAvailableWidth() - minCenter)
        const { resolvedHasLeft } = resolvePaneFlags()
        const total = getContainerWidth()
        const occupiedLeft =
          resolvedHasLeft && (ctx.props.leftVisible ?? true) ? leftWidthModel.value + SASH_WIDTH : 0
        return Math.min(
          ctx.props.maxRightWidth ?? 520,
          total - (ctx.props.activityBarWidth ?? 50) - SASH_WIDTH - occupiedLeft - minCenter,
        )
      },
    })

    ctx.onCleanup(() => {
      leftSash.dispose()
      rightSash.dispose()
    })

    ctx.expose({
      get containerRef() {
        return containerEl.current
      },
    })

    return () => {
      const messages = getVlMessages()
      const { isTwoPaneReactShorthand, resolvedHasLeft, resolvedHasRight, resolvedRightVisible } =
        resolvePaneFlags()
      const leftVisible = ctx.props.leftVisible ?? true
      const effectiveLeftWidth = getEffectiveLeftWidth()
      const effectiveRightWidth = getEffectiveRightWidth()
      const effectiveMinLeft = ctx.props.dualMode
        ? (ctx.props.minDualSidePx ?? 210)
        : (ctx.props.minLeftWidth ?? 236)
      const effectiveMinRight = ctx.props.dualMode
        ? (ctx.props.minDualSidePx ?? 210)
        : (ctx.props.minRightWidth ?? 224)

      const centerContent = isTwoPaneReactShorthand
        ? ctx.slot('right')
        : ctx.hasSlot('center')
          ? ctx.slot('center')
          : ctx.slot('default')

      return (
        <div
          ref={containerEl}
          class={cx('vl-split-main shape-rect', ctx.props.className)}
          style={ctx.props.style}
        >
          {ctx.slot('activity')}

          {resolvedHasLeft ? (
            <VlFragment>
              <div
                class={cx(
                  'vl-split-pane vl-left-pane shape-rect',
                  !leftVisible && 'collapsed',
                  leftSash.isDragging.value && 'no-transition',
                )}
                style={
                  leftVisible
                    ? { width: `${effectiveLeftWidth}px`, minWidth: `${effectiveMinLeft}px` }
                    : undefined
                }
                aria-hidden={!leftVisible}
              >
                <div
                  class="vl-pane-inner vl-left-inner"
                  style={{ width: `${effectiveLeftWidth}px`, minWidth: `${effectiveMinLeft}px` }}
                >
                  {ctx.slot('left')}
                </div>
              </div>

              <div
                class={cx(
                  'vl-split-sash shape-rect',
                  !leftVisible && 'collapsed',
                  leftSash.isDragging.value && 'dragging',
                )}
                data-no-drawer-gesture=""
                role="separator"
                aria-orientation="vertical"
                aria-label={ctx.props.leftSashTitle ?? messages.splitPane.leftSashTitle}
                title={ctx.props.leftSashTitle ?? messages.splitPane.leftSashTitle}
                onPointerDown={(ev: PointerEvent) => {
                  rawEvent<PointerEvent>(ev).stopPropagation()
                  leftSash.startDrag(ev)
                }}
                onDblclick={() => {
                  if (ctx.props.dualMode) dualRatioModel.set(ctx.props.defaultDualSideRatio ?? 0.4)
                  else leftSash.resetWidth()
                }}
              >
                <span class="vl-sash-handle" />
              </div>
            </VlFragment>
          ) : null}

          <div class="vl-split-center shape-rect">{centerContent}</div>

          {resolvedHasRight ? (
            <VlFragment>
              <div
                class={cx(
                  'vl-split-sash shape-rect',
                  !resolvedRightVisible && 'collapsed',
                  rightSash.isDragging.value && 'dragging',
                )}
                data-no-drawer-gesture=""
                role="separator"
                aria-orientation="vertical"
                aria-label={ctx.props.rightSashTitle ?? messages.splitPane.rightSashTitle}
                title={ctx.props.rightSashTitle ?? messages.splitPane.rightSashTitle}
                onPointerDown={(ev: PointerEvent) => {
                  rawEvent<PointerEvent>(ev).stopPropagation()
                  rightSash.startDrag(ev)
                }}
                onDblclick={() => {
                  if (ctx.props.dualMode) dualRatioModel.set(ctx.props.defaultDualSideRatio ?? 0.4)
                  else rightSash.resetWidth()
                }}
              >
                <span class="vl-sash-handle" />
              </div>

              <div
                class={cx(
                  'vl-split-pane vl-right-pane shape-rect',
                  !resolvedRightVisible && 'collapsed',
                  rightSash.isDragging.value && 'no-transition',
                )}
                style={
                  resolvedRightVisible
                    ? { width: `${effectiveRightWidth}px`, minWidth: `${effectiveMinRight}px` }
                    : undefined
                }
                aria-hidden={!resolvedRightVisible}
              >
                <div
                  class="vl-pane-inner vl-right-inner"
                  style={{ width: `${effectiveRightWidth}px`, minWidth: `${effectiveMinRight}px` }}
                >
                  {ctx.slot('right')}
                </div>
              </div>
            </VlFragment>
          ) : null}
        </div>
      )
    }
  },
})
