import { defineVlComponent, VlProp } from '../../kernel/component'
import { createVlContext } from '../../kernel/context'
import { signal } from '../../kernel/signal'
import {
  cx,
  domRef,
  rawEvent,
  vl,
  VlContextProvider,
  type VlStyle,
} from '../../kernel/vnode'
import { getVlMessages } from '../../stores/localeStore'
import { prefersReducedMotion, scaledDuration } from '../../styles/motion'
import type { IconName } from '../icons/iconRegistry'
import { VlIcon } from '../icons/VlIcon'
import {
  VlBadge,
  VlButton,
  VlElasticPress,
  VlIconButton,
  VlMotionOverlay,
} from '../primitives'
import { VlPushDrawer } from './VlPushDrawer'
import { VlScrollArea } from './VlScrollArea'
import { VlSplitPane } from './VlSplitPane'

export {
  VlScrollArea,
  type VlScrollAreaHandle,
  type VlScrollAreaProps,
} from './VlScrollArea'
export { VlSplitPane, type VlSplitPaneProps } from './VlSplitPane'
export { VlPushDrawer, type VlPushDrawerProps } from './VlPushDrawer'
export { VlPullRefresh, type VlPullRefreshProps } from './VlPullRefresh'
export { VlSnapPager, type VlSnapPagerProps } from './VlSnapPager'

// ─── VlCard ──────────────────────────────────────────────────────────
export interface VlCardProps {
  title?: string
  subtitle?: string
  surface?: 'surface' | 'elevated' | 'base' | 'activity'
  accentSide?: 'none' | 'left' | 'top'
  accentTone?: 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'info' | 'neutral'
  bordered?: boolean
  interactive?: boolean
  padding?: 'none' | 'sm' | 'md' | 'lg'
  header?: any
  extra?: any
  footer?: any
  onClick?: (e: MouseEvent) => void
  className?: string
  style?: VlStyle
  children?: any
}

export const VlCard = defineVlComponent<VlCardProps>({
  name: 'VlCard',
  props: {
    title: VlProp.optional<string>(),
    subtitle: VlProp.optional<string>(),
    surface: VlProp.def<'surface' | 'elevated' | 'base' | 'activity'>('surface'),
    accentSide: VlProp.def<'none' | 'left' | 'top'>('none'),
    accentTone: VlProp.def<'primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'info' | 'neutral'>('primary'),
    bordered: true,
    interactive: false,
    padding: VlProp.def<'none' | 'sm' | 'md' | 'lg'>('md'),
    className: '',
    style: VlProp.optional<VlStyle>(),
  },
  emits: ['click'],
  slots: ['header', 'extra', 'footer'],
  setup(ctx) {
    return () => {
      const surface = ctx.props.surface ?? 'surface'
      const accentSide = ctx.props.accentSide ?? 'none'
      const accentTone = ctx.props.accentTone ?? 'primary'
      const padding = ctx.props.padding ?? 'md'
      const hasHeader = ctx.hasSlot('header') || Boolean(ctx.props.title)

      return (
        <article
          class={cx(
            'vl-card shape-rect',
            `surf-${surface}`,
            `acc-${accentSide}`,
            `tone-${accentTone}`,
            `pad-${padding}`,
            ctx.props.bordered && 'bordered',
            ctx.props.interactive && 'interactive',
            ctx.props.className,
          )}
          style={ctx.props.style}
          onClick={
            ctx.rawProps.onClick
              ? (ev: MouseEvent) => ctx.emit('click', rawEvent<MouseEvent>(ev))
              : undefined
          }
        >
          {accentSide !== 'none' ? (
            <span class="vl-card-accent shape-rect" aria-hidden="true" />
          ) : null}

          {hasHeader ? (
            <header class="vl-card-head">
              {ctx.hasSlot('header') ? (
                ctx.slot('header')
              ) : (
                <div class="vl-card-titles">
                  {ctx.props.title ? <h3 class="vl-card-title">{ctx.props.title}</h3> : null}
                  {ctx.props.subtitle ? <p class="vl-card-sub">{ctx.props.subtitle}</p> : null}
                </div>
              )}
              {ctx.hasSlot('extra') ? <div class="vl-card-extra">{ctx.slot('extra')}</div> : null}
            </header>
          ) : null}

          <div class="vl-card-body">{ctx.slot('default')}</div>

          {ctx.hasSlot('footer') ? <footer class="vl-card-foot">{ctx.slot('footer')}</footer> : null}
        </article>
      )
    }
  },
})

// ─── VlPanel ─────────────────────────────────────────────────────────
export interface VlPanelProps {
  title?: string
  badge?: string
  badgeTone?: 'primary' | 'secondary' | 'neutral'
  hideHeader?: boolean
  scrollable?: boolean
  padded?: boolean
  headerBorder?: boolean
  surface?: 'surface' | 'base' | 'elevated' | 'sidebar'
  headerRight?: any
  toolbar?: any
  footer?: any
  className?: string
  style?: VlStyle
  children?: any
}

export const VlPanel = defineVlComponent<VlPanelProps>({
  name: 'VlPanel',
  props: {
    title: VlProp.optional<string>(),
    badge: VlProp.optional<string>(),
    badgeTone: VlProp.def<'primary' | 'secondary' | 'neutral'>('secondary'),
    hideHeader: false,
    scrollable: true,
    padded: false,
    headerBorder: false,
    surface: VlProp.def<'surface' | 'base' | 'elevated' | 'sidebar'>('surface'),
    className: '',
    style: VlProp.optional<VlStyle>(),
  },
  slots: ['header-right', 'headerRight', 'toolbar', 'footer'],
  setup(ctx) {
    return () => {
      const surface = ctx.props.surface ?? 'surface'
      const showHeader =
        !ctx.props.hideHeader &&
        (ctx.framework === 'vue' ||
          Boolean(ctx.props.title || ctx.props.badge || ctx.hasSlot('header-right')))

      return (
        <section
          class={cx('vl-panel shape-rect', `surf-${surface}`, ctx.props.className)}
          style={ctx.props.style}
        >
          {showHeader ? (
            <div class={cx('vl-panel-header shape-rect', ctx.props.headerBorder && 'bordered')}>
              <span class="vl-panel-title">{ctx.props.title}</span>
              <div class="vl-panel-header-right">
                {ctx.hasSlot('header-right') ? (
                  ctx.slot('header-right')
                ) : ctx.props.badge ? (
                  <VlBadge tone={ctx.props.badgeTone ?? 'secondary'} size="xs">
                    {ctx.props.badge}
                  </VlBadge>
                ) : null}
              </div>
            </div>
          ) : null}

          {ctx.slot('toolbar')}

          {ctx.props.scrollable ? (
            <VlScrollArea className="vl-panel-scroll">
              <div class={ctx.props.padded ? 'vl-panel-padded' : undefined}>
                {ctx.slot('default')}
              </div>
            </VlScrollArea>
          ) : (
            <div class={cx('vl-panel-static', ctx.props.padded && 'vl-panel-padded')}>
              {ctx.slot('default')}
            </div>
          )}

          {ctx.slot('footer')}
        </section>
      )
    }
  },
})

// ─── VlWorkbenchShell ────────────────────────────────────────────────
export interface VlWorkbenchShellProps {
  isMobile?: boolean
  mobileDrawerOpen?: boolean
  onMobileDrawerOpenChange?: (open: boolean) => void
  mobileDrawerFullScreen?: boolean
  mobileDrawerDisabled?: boolean
  mobileDrawerCornerRadius?: number
  mobileDockProgress?: number
  mobileOverlayProgress?: number
  mobileBackProgress?: number
  dualMode?: boolean
  leftVisible?: boolean
  rightVisible?: boolean
  leftWidth?: number
  rightWidth?: number
  onLeftWidthChange?: (w: number) => void
  onRightWidthChange?: (w: number) => void
  dualSideRatio?: number
  onDualSideRatioChange?: (ratio: number) => void
  hasLeft?: boolean
  hasRight?: boolean
  titlebar?: any
  statusbar?: any
  activity?: any
  activityBar?: any
  left?: any
  sidebar?: any
  center?: any
  right?: any
  inspector?: any
  mobileDrawer?: any
  mobileDrawerBackdrop?: any
  mobileDock?: any
  mobileOverlay?: any
  children?: any
  className?: string
  style?: VlStyle
}

export const VlWorkbenchShell = defineVlComponent<VlWorkbenchShellProps>({
  name: 'VlWorkbenchShell',
  props: {
    isMobile: false,
    mobileDrawerOpen: false,
    mobileDrawerFullScreen: false,
    mobileDrawerDisabled: false,
    mobileDrawerCornerRadius: 0,
    mobileDockProgress: 0,
    mobileOverlayProgress: 0,
    mobileBackProgress: 0,
    dualMode: false,
    leftVisible: true,
    rightVisible: false,
    leftWidth: 288,
    rightWidth: 288,
    dualSideRatio: 0.4,
    hasLeft: VlProp.bool(),
    hasRight: VlProp.bool(),
    className: '',
    style: VlProp.optional<VlStyle>(),
  },
  emits: [
    'update:mobileDrawerOpen',
    'update:leftWidth',
    'update:rightWidth',
    'update:dualSideRatio',
  ],
  slots: [
    'titlebar',
    'statusbar',
    'activity',
    'activityBar',
    'left',
    'sidebar',
    'center',
    'right',
    'inspector',
    'mobile-drawer',
    'mobileDrawer',
    'mobile-drawer-backdrop',
    'mobileDrawerBackdrop',
    'mobile-dock',
    'mobileDock',
    'mobile-overlay',
    'mobileOverlay',
  ],
  setup(ctx) {
    const mobileDrawerModel = ctx.model<boolean>({
      prop: 'mobileDrawerOpen',
      defaultValue: false,
      vueEvent: 'update:mobileDrawerOpen',
      reactEvent: 'onMobileDrawerOpenChange',
    })
    const leftWidthModel = ctx.model<number>({
      prop: 'leftWidth',
      defaultValue: 288,
      vueEvent: 'update:leftWidth',
      reactEvent: 'onLeftWidthChange',
    })
    const rightWidthModel = ctx.model<number>({
      prop: 'rightWidth',
      defaultValue: 288,
      vueEvent: 'update:rightWidth',
      reactEvent: 'onRightWidthChange',
    })
    const dualRatioModel = ctx.model<number>({
      prop: 'dualSideRatio',
      defaultValue: 0.4,
      vueEvent: 'update:dualSideRatio',
      reactEvent: 'onDualSideRatioChange',
    })

    return () => {
      const activityNode = ctx.hasSlot('activity')
        ? ctx.slot('activity')
        : ctx.hasSlot('activityBar')
          ? ctx.slot('activityBar')
          : null
      const hasLeftSlot = ctx.hasSlot('left') || ctx.hasSlot('sidebar')
      const hasRightSlot = ctx.hasSlot('right') || ctx.hasSlot('inspector')
      const leftNode = ctx.hasSlot('left') ? ctx.slot('left') : ctx.slot('sidebar')
      const rightNode = ctx.hasSlot('right') ? ctx.slot('right') : ctx.slot('inspector')
      const centerNode = ctx.hasSlot('center') ? ctx.slot('center') : ctx.slot('default')

      const resolvedHasLeft =
        ctx.rawProps.hasLeft !== undefined
          ? Boolean(ctx.props.hasLeft)
          : ctx.framework === 'vue'
            ? true
            : hasLeftSlot
      const resolvedHasRight =
        ctx.rawProps.hasRight !== undefined
          ? Boolean(ctx.props.hasRight)
          : ctx.framework === 'vue'
            ? true
            : hasRightSlot

      if (ctx.props.isMobile) {
        const p = Math.max(0, Math.min(1, ctx.props.mobileDockProgress ?? 0))
        const recessStyle: VlStyle | undefined =
          p > 0.001 && !prefersReducedMotion()
            ? {
                transform: `scale(${(1 - 0.06 * p).toFixed(4)})`,
                borderRadius: `${(16 * p).toFixed(1)}px`,
                boxShadow: `0 12px 32px rgba(0, 0, 0, ${(0.18 * p).toFixed(3)})`,
              }
            : undefined

        const hasBackdrop = ctx.hasSlot('mobile-drawer-backdrop')

        return (
          <VlPushDrawer
            open={mobileDrawerModel.value}
            onOpenChange={(val) => mobileDrawerModel.set(val)}
            fullScreen={ctx.props.mobileDrawerFullScreen}
            disabled={ctx.props.mobileDrawerDisabled}
            contentCornerRadius={ctx.props.mobileDrawerCornerRadius}
            overlayParallaxProgress={ctx.props.mobileOverlayProgress}
            backProgress={ctx.props.mobileBackProgress}
            drawerBackdrop={hasBackdrop ? () => ctx.slot('mobile-drawer-backdrop') : undefined}
            drawer={() => ctx.slot('mobile-drawer')}
            overlay={() => ctx.slot('mobile-overlay')}
            className={ctx.props.className}
            style={ctx.props.style}
          >
            <div class={cx('vl-wb-mobile-stage-outer', p > 0.001 && 'recessed')}>
              <div class="vl-wb-mobile-recess vl-motion-shadow" style={recessStyle}>
                {ctx.slot('titlebar')}
                <div class="vl-wb-mobile-host shape-rect">{centerNode}</div>
              </div>
              {ctx.slot('mobile-dock')}
            </div>
          </VlPushDrawer>
        )
      }

      return (
        <VlMotionOverlay
          className={cx('vl-wb-shell shape-rect', ctx.props.className)}
          style={ctx.props.style}
        >
          {ctx.slot('titlebar')}

          <VlSplitPane
            activity={() => activityNode}
            left={resolvedHasLeft ? () => leftNode : undefined}
            center={() => centerNode}
            right={resolvedHasRight ? () => rightNode : undefined}
            leftVisible={ctx.props.leftVisible}
            rightVisible={ctx.props.rightVisible}
            leftWidth={leftWidthModel.value}
            rightWidth={rightWidthModel.value}
            onLeftWidthChange={(w) => leftWidthModel.set(w)}
            onRightWidthChange={(w) => rightWidthModel.set(w)}
            dualMode={ctx.props.dualMode}
            dualSideRatio={dualRatioModel.value}
            onDualSideRatioChange={(r) => dualRatioModel.set(r)}
            hasLeft={resolvedHasLeft}
            hasRight={resolvedHasRight}
          />

          {ctx.slot('statusbar')}
        </VlMotionOverlay>
      )
    }
  },
})

// ─── VlCollapse & VlAccordion ────────────────────────────────────────
export interface VlCollapseProps {
  open: boolean
  maintainState?: boolean
  durationMs?: number
  children?: any
  className?: string
}

export const VlCollapse = defineVlComponent<VlCollapseProps>({
  name: 'VlCollapse',
  props: {
    open: false,
    maintainState: true,
    durationMs: 320,
    className: '',
  },
  setup(ctx) {
    const animating = signal(false)
    const rendered = signal(Boolean(ctx.props.open || (ctx.props.maintainState ?? true)))
    let timer: ReturnType<typeof setTimeout> | null = null

    ctx.watch(
      () => Boolean(ctx.props.open),
      (isOpen) => {
        if (timer) clearTimeout(timer)
        if (isOpen) rendered.value = true
        animating.value = true
        const dur = ctx.props.durationMs ?? 320
        const delay = prefersReducedMotion() ? 160 : dur + 20
        timer = setTimeout(() => {
          timer = null
          animating.value = false
          if (!ctx.props.open && !(ctx.props.maintainState ?? true)) {
            rendered.value = false
          }
        }, delay)
      },
    )

    ctx.onCleanup(() => {
      if (timer) clearTimeout(timer)
    })

    return () => {
      const isOpen = Boolean(ctx.props.open)
      const dur = ctx.props.durationMs ?? 320
      return (
        <div
          class={cx(
            'vl-collapse',
            isOpen && 'is-open',
            animating.value && 'is-animating',
            ctx.props.className,
          )}
          style={{ '--vl-collapse-ms': `${dur}ms` }}
          aria-hidden={!isOpen || undefined}
        >
          <div class="vl-collapse-inner">
            {rendered.value || isOpen ? (
              <div class="vl-collapse-content">{ctx.slot('default')}</div>
            ) : null}
          </div>
        </div>
      )
    }
  },
})

export interface VlAccordionProps {
  modelValue?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  defaultOpen?: boolean
  title: string
  count?: string | number
  icon?: IconName
  bordered?: boolean
  surface?: 'surface' | 'elevated' | 'transparent'
  headerPadding?: string
  maintainState?: boolean
  headerRight?: any
  children?: any
  className?: string
}

export const VlAccordion = defineVlComponent<VlAccordionProps>({
  name: 'VlAccordion',
  props: {
    modelValue: VlProp.bool(),
    open: VlProp.bool(),
    defaultOpen: false,
    title: '',
    count: VlProp.optional<string | number>(),
    icon: VlProp.optional<IconName>(),
    bordered: false,
    surface: VlProp.def<'surface' | 'elevated' | 'transparent'>('surface'),
    headerPadding: VlProp.optional<string>(),
    maintainState: true,
    className: '',
  },
  emits: ['update:modelValue', 'update:open'],
  slots: ['header-right', 'headerRight'],
  setup(ctx) {
    const openModel = ctx.model<boolean>({
      prop: 'modelValue',
      aliases: ['open'],
      defaultProp: 'defaultOpen',
      defaultValue: false,
      vueEvent: 'update:modelValue',
      reactEvent: 'onOpenChange',
    })

    function toggle() {
      const next = !openModel.value
      openModel.set(next)
      if (ctx.framework === 'vue' && ctx.rawProps.open !== undefined) {
        ctx.emit('update:open', next)
      }
    }

    return () => {
      const isOpen = Boolean(openModel.value)
      const surface = ctx.props.surface ?? 'surface'
      return (
        <div
          class={cx(
            'vl-accordion shape-rect',
            `surf-${surface}`,
            ctx.props.bordered && 'bordered',
            ctx.props.className,
          )}
        >
          <button
            type="button"
            class="vl-accordion-head shape-rect"
            style={ctx.props.headerPadding ? { padding: ctx.props.headerPadding } : undefined}
            aria-expanded={isOpen}
            onClick={toggle}
          >
            <span class={cx('vl-accordion-chevron', isOpen && 'rotated')}>
              <VlIcon name="chevron-right" size={13} />
            </span>
            {ctx.props.icon ? (
              <VlIcon name={ctx.props.icon} size={14} className="vl-accordion-icon" />
            ) : null}
            <span class="vl-accordion-title">{ctx.props.title}</span>
            {ctx.hasSlot('header-right') ? (
              ctx.slot('header-right')
            ) : ctx.props.count !== undefined ? (
              <span class="vl-accordion-count shape-pill">{ctx.props.count}</span>
            ) : null}
          </button>

          <VlCollapse open={isOpen} maintainState={ctx.props.maintainState ?? true}>
            <div class="vl-accordion-content">{ctx.slot('default')}</div>
          </VlCollapse>
        </div>
      )
    }
  },
})

// ─── VlTransitionSwitcher ────────────────────────────────────────────
export type VlTransitionVariant =
  | 'fade-through'
  | 'fadeThrough'
  | 'panel-fade'
  | 'panelFade'
  | 'slide-fade-v'
  | 'slideFadeV'
  | 'slide-fade-h'
  | 'slideFadeH'
  | 'fade'
  | 'slide-h'
  | 'slide-v'
  | 'none'

export interface VlTransitionSwitcherProps {
  activeKey?: string | number
  variant?: VlTransitionVariant
  direction?: 1 | -1
  mode?: 'out-in' | 'in-out' | 'default'
  children?: any
  className?: string
}

export const VlTransitionSwitcher = defineVlComponent<VlTransitionSwitcherProps>({
  name: 'VlTransitionSwitcher',
  props: {
    activeKey: VlProp.optional<string | number>(),
    variant: VlProp.def<VlTransitionVariant>('fade-through'),
    direction: VlProp.def<1 | -1>(1),
    mode: VlProp.def<'out-in' | 'in-out' | 'default'>('out-in'),
    className: '',
  },
  setup(ctx) {
    return () => {
      const variant = ctx.props.variant ?? 'fade-through'
      const dir = ctx.props.direction ?? 1
      let animClass = ''
      if (variant !== 'none' && !prefersReducedMotion()) {
        if (variant === 'panel-fade' || variant === 'panelFade') animClass = 'vl-ts-view-panel-fade'
        else if (variant === 'slide-fade-v' || variant === 'slideFadeV' || variant === 'slide-v') {
          animClass = dir >= 0 ? 'vl-ts-view-slide-v' : 'vl-ts-view-slide-v-prev'
        } else if (variant === 'slide-fade-h' || variant === 'slideFadeH' || variant === 'slide-h') {
          animClass = dir >= 0 ? 'vl-ts-view-slide-h' : 'vl-ts-view-slide-h-prev'
        } else {
          animClass = 'vl-ts-view-fade-through'
        }
      }
      return (
        <div class={cx('vl-transition-switcher', ctx.props.className)}>
          <div
            key={ctx.props.activeKey !== undefined ? String(ctx.props.activeKey) : undefined}
            data-transition={variant}
            class={animClass || undefined}
          >
            {ctx.slot('default')}
          </div>
        </div>
      )
    }
  },
})

// ─── FLIP Scope & Tiles ──────────────────────────────────────────────
export interface VlFlipScopeContext {
  register: (id: string, getEl: () => HTMLElement | null) => void
  unregister: (id: string) => void
}

export const VL_FLIP_SCOPE_KEY = createVlContext<VlFlipScopeContext | null>('vl-flip-scope', null)

export interface VlFlipListScopeProps {
  filterKey?: string | number
  durationMs?: number
  children?: any
  className?: string
}

export interface VlFlipListScopeHandle {
  readonly scopeRef: HTMLDivElement | null
}

export const VlFlipListScope = defineVlComponent<VlFlipListScopeProps, VlFlipListScopeHandle>({
  name: 'VlFlipListScope',
  props: {
    filterKey: VlProp.optional<string | number>(),
    durationMs: 280,
    className: '',
  },
  setup(ctx) {
    const scopeEl = domRef<HTMLDivElement>()
    const entries = new Map<string, () => HTMLElement | null>()
    const lastTops = new Map<string, number>()

    const scopeCtx: VlFlipScopeContext = {
      register(id, getEl) {
        entries.set(id, getEl)
      },
      unregister(id) {
        entries.delete(id)
        lastTops.delete(id)
      },
    }

    function snapshotVisualPositions() {
      lastTops.clear()
      for (const [id, getEl] of entries) {
        const el = getEl()
        if (el) lastTops.set(id, el.getBoundingClientRect().top)
      }
    }

    ctx.watch(
      () => ctx.props.filterKey,
      () => {
        if (typeof window === 'undefined' || prefersReducedMotion()) {
          snapshotVisualPositions()
          return
        }
        const prevTops = new Map<string, number>()
        for (const [id, getEl] of entries) {
          const el = getEl()
          if (el) prevTops.set(id, el.getBoundingClientRect().top)
        }
        Promise.resolve().then(() => {
          const dur = scaledDuration(ctx.props.durationMs ?? 280)
          for (const [id, getEl] of entries) {
            const el = getEl()
            const oldTop = prevTops.get(id)
            if (!el || oldTop === undefined) continue
            const newTop = el.getBoundingClientRect().top
            const deltaY = oldTop - newTop
            if (Math.abs(deltaY) < 0.5) continue
            el.style.transition = 'none'
            el.style.transform = `translate3d(0, ${deltaY.toFixed(2)}px, 0)`
            void el.offsetHeight
            el.style.transition = `transform ${dur}ms cubic-bezier(0.16, 1, 0.3, 1)`
            el.style.transform = 'translate3d(0, 0, 0)'
          }
        })
      },
    )

    ctx.expose({
      get scopeRef() {
        return scopeEl.current
      },
    })

    return () => (
      <VlContextProvider context={VL_FLIP_SCOPE_KEY} value={scopeCtx}>
        <div ref={scopeEl} class={cx('vl-flip-list-scope', ctx.props.className)}>
          {ctx.slot('default')}
        </div>
      </VlContextProvider>
    )
  },
})

export interface VlFlipListTileProps {
  itemId?: string | number
  itemKey?: string | number
  children?: any
  className?: string
}

export const VlFlipListTile = defineVlComponent<VlFlipListTileProps>({
  name: 'VlFlipListTile',
  props: {
    itemId: VlProp.optional<string | number>(),
    itemKey: VlProp.optional<string | number>(),
    className: '',
  },
  setup(ctx) {
    const tileEl = domRef<HTMLDivElement>()
    const scope = ctx.inject(VL_FLIP_SCOPE_KEY)
    const getId = () => String(ctx.props.itemId ?? ctx.props.itemKey ?? '')

    ctx.onMount(() => {
      const id = getId()
      if (id) scope?.register(id, () => tileEl.current)
      return () => {
        const cur = getId()
        if (cur) scope?.unregister(cur)
      }
    })

    ctx.watch(getId, (next, prev) => {
      if (prev) scope?.unregister(prev)
      if (next) scope?.register(next, () => tileEl.current)
    })

    return () => (
      <div ref={tileEl} class={cx('vl-flip-list-tile', ctx.props.className)}>
        {ctx.slot('default')}
      </div>
    )
  },
})

// ─── Gesture Ignore Zones ────────────────────────────────────────────
export const VlGestureIgnoreZone = defineVlComponent<{ children?: any; className?: string }>({
  name: 'VlGestureIgnoreZone',
  props: { className: '' },
  setup(ctx) {
    return () => (
      <div
        data-vl-gesture-ignore="true"
        data-no-drawer-gesture=""
        class={ctx.props.className || undefined}
      >
        {ctx.slot('default')}
      </div>
    )
  },
})

export const VlHeaderDragIgnoreZone = defineVlComponent<{ children?: any; className?: string }>({
  name: 'VlHeaderDragIgnoreZone',
  props: { className: '' },
  setup(ctx) {
    return () => (
      <div
        data-vl-header-drag-ignore="true"
        data-no-header-drag=""
        class={ctx.props.className || undefined}
      >
        {ctx.slot('default')}
      </div>
    )
  },
})

// ─── Masonry & Dashboard ─────────────────────────────────────────────
export interface VlMasonryItemEntry {
  id: string
  el: HTMLElement
  getColSpan: () => number
  order: number
}

export interface VlMasonryGridContext {
  register: (entry: VlMasonryItemEntry) => void
  unregister: (id: string) => void
  requestLayout: (animate?: boolean) => void
}

export const VL_MASONRY_KEY = createVlContext<VlMasonryGridContext | null>('vl-masonry-grid', null)

export interface VlMasonryGridProps {
  totalCols?: number
  columns?: number
  mainAxisSpacing?: number
  crossAxisSpacing?: number
  gap?: number
  children?: any
  className?: string
}

export interface VlMasonryGridHandle {
  relayout: () => void
}

export const VlMasonryGrid = defineVlComponent<VlMasonryGridProps, VlMasonryGridHandle>({
  name: 'VlMasonryGrid',
  props: {
    totalCols: VlProp.optional<number>(),
    columns: VlProp.optional<number>(),
    mainAxisSpacing: VlProp.optional<number>(),
    crossAxisSpacing: VlProp.optional<number>(),
    gap: VlProp.optional<number>(),
    className: '',
  },
  setup(ctx) {
    const containerEl = domRef<HTMLDivElement>()
    const totalHeight = signal(0)
    const measured = signal(false)

    const entries = new Map<string, VlMasonryItemEntry>()
    const lastPositions = new Map<string, { x: number; y: number }>()
    let lastContainerWidth = -1
    let lastCols = -1
    let layoutPending = false
    let resizeObserver: ResizeObserver | null = null
    let itemObserver: ResizeObserver | null = null

    const getCols = () => Math.max(1, ctx.props.totalCols ?? ctx.props.columns ?? 2)
    const getMainGap = () => ctx.props.mainAxisSpacing ?? ctx.props.gap ?? 12
    const getCrossGap = () => ctx.props.crossAxisSpacing ?? ctx.props.gap ?? 12

    function computeLayout(allowFlip: boolean): void {
      const host = containerEl.current
      if (!host) return
      const maxWidth = host.clientWidth
      if (maxWidth <= 0) return
      measured.value = true

      const cols = getCols()
      const crossGap = getCrossGap()
      const mainGap = getMainGap()
      const colWidth = Math.max(0, (maxWidth - crossGap * (cols - 1)) / cols)

      const widthOrColsChanged =
        lastContainerWidth >= 0 &&
        (Math.abs(lastContainerWidth - maxWidth) > 1 || lastCols !== cols)
      const shouldFlip =
        allowFlip && !widthOrColsChanged && lastContainerWidth >= 0 && !prefersReducedMotion()

      const domOrder = Array.from(host.children)
      const ordered = Array.from(entries.values()).sort(
        (a, b) => domOrder.indexOf(a.el) - domOrder.indexOf(b.el),
      )

      const colHeights = new Array<number>(cols).fill(0)
      const nextPositions = new Map<string, { x: number; y: number }>()

      for (const item of ordered) {
        const span = Math.max(1, Math.min(cols, Math.round(item.getColSpan())))
        const itemW = colWidth * span + crossGap * (span - 1)
        item.el.style.width = `${itemW.toFixed(2)}px`

        let bestCol = 0
        let bestY = Infinity
        for (let c = 0; c <= cols - span; c++) {
          let peak = 0
          for (let k = c; k < c + span; k++) {
            if (colHeights[k]! > peak) peak = colHeights[k]!
          }
          if (peak < bestY - 0.5) {
            bestY = peak
            bestCol = c
          }
        }

        const x = bestCol * (colWidth + crossGap)
        const y = bestY
        nextPositions.set(item.id, { x, y })

        const measuredH = item.el.offsetHeight
        const nextBottom = y + measuredH + mainGap
        for (let k = bestCol; k < bestCol + span; k++) {
          colHeights[k] = nextBottom
        }
      }

      const maxH = colHeights.reduce((acc, h) => Math.max(acc, h), 0)
      totalHeight.value = maxH > 0 ? Math.max(0, maxH - mainGap) : 0

      const flipDur = scaledDuration(300)
      for (const item of ordered) {
        const pos = nextPositions.get(item.id)
        if (!pos) continue
        const prev = lastPositions.get(item.id)
        if (
          shouldFlip &&
          prev &&
          (Math.abs(prev.x - pos.x) > 0.5 || Math.abs(prev.y - pos.y) > 0.5)
        ) {
          item.el.style.transition = `transform ${flipDur}ms cubic-bezier(0.16, 1, 0.3, 1)`
        } else if (shouldFlip && !prev) {
          item.el.style.transition = 'none'
          item.el.style.opacity = '0'
          item.el.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${(pos.y + 10).toFixed(2)}px, 0)`
          void item.el.offsetHeight
          item.el.style.transition = `transform ${flipDur}ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms cubic-bezier(0.16, 1, 0.3, 1)`
          item.el.style.opacity = '1'
          item.el.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`
          continue
        } else {
          item.el.style.transition = 'none'
        }
        item.el.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`
      }

      lastPositions.clear()
      for (const [id, pos] of nextPositions) lastPositions.set(id, pos)
      lastContainerWidth = maxWidth
      lastCols = cols
    }

    function scheduleLayout(animate = true): void {
      if (layoutPending) return
      layoutPending = true
      Promise.resolve().then(() => {
        layoutPending = false
        computeLayout(animate)
      })
    }

    const gridCtx: VlMasonryGridContext = {
      register(entry) {
        entries.set(entry.id, entry)
        itemObserver?.observe(entry.el)
        scheduleLayout(true)
      },
      unregister(id) {
        const prev = entries.get(id)
        if (prev) itemObserver?.unobserve(prev.el)
        entries.delete(id)
        lastPositions.delete(id)
        scheduleLayout(true)
      },
      requestLayout(animate = true) {
        scheduleLayout(animate)
      },
    }

    ctx.watch(
      () => `${getCols()}|${getMainGap()}|${getCrossGap()}`,
      () => scheduleLayout(false),
    )

    ctx.onMount(() => {
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => computeLayout(false))
        if (containerEl.current) resizeObserver.observe(containerEl.current)
        itemObserver = new ResizeObserver(() => scheduleLayout(false))
        for (const entry of entries.values()) itemObserver.observe(entry.el)
      }
      scheduleLayout(false)
      return () => {
        resizeObserver?.disconnect()
        itemObserver?.disconnect()
        entries.clear()
        lastPositions.clear()
      }
    })

    ctx.expose({
      relayout: () => computeLayout(false),
    })

    return () => {
      const cols = getCols()
      const crossGap = getCrossGap()
      const mainGap = getMainGap()
      const isFallback = !measured.value
      return (
        <VlContextProvider context={VL_MASONRY_KEY} value={gridCtx}>
          <div
            ref={containerEl}
            class={cx(
              'vl-masonry-grid',
              isFallback && 'vl-masonry-fallback-grid',
              ctx.props.className,
            )}
            style={
              isFallback
                ? {
                    gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                    columnGap: `${crossGap}px`,
                    rowGap: `${mainGap}px`,
                  }
                : { height: totalHeight.value > 0 ? `${totalHeight.value}px` : undefined }
            }
          >
            {ctx.slot('default')}
          </div>
        </VlContextProvider>
      )
    }
  },
})

let masonryAutoId = 0

export interface VlMasonryItemProps {
  colSpan?: number
  span?: number
  itemId?: string | number
  children?: any
  className?: string
}

export const VlMasonryItem = defineVlComponent<VlMasonryItemProps>({
  name: 'VlMasonryItem',
  props: {
    colSpan: VlProp.optional<number>(),
    span: VlProp.optional<number>(),
    itemId: VlProp.optional<string | number>(),
    className: '',
  },
  setup(ctx) {
    const elRef = domRef<HTMLDivElement>()
    const grid = ctx.inject(VL_MASONRY_KEY)
    const fallbackId = `vl-mi-${++masonryAutoId}`
    const getId = () =>
      ctx.props.itemId !== undefined ? String(ctx.props.itemId) : fallbackId
    const getSpan = () => ctx.props.colSpan ?? ctx.props.span ?? 1

    ctx.onMount(() => {
      const id = getId()
      if (grid && elRef.current) {
        grid.register({
          id,
          el: elRef.current,
          getColSpan: getSpan,
          order: 0,
        })
      }
      return () => {
        grid?.unregister(id)
      }
    })

    ctx.watch(getSpan, () => {
      grid?.requestLayout(true)
    })

    return () => {
      const s = getSpan()
      return (
        <div
          ref={elRef}
          class={cx('vl-masonry-item', ctx.props.className)}
          style={s > 1 ? { gridColumn: `span ${s}` } : undefined}
        >
          {ctx.slot('default')}
        </div>
      )
    }
  },
})

// ─── Flat Geometric Headers (defined before VlDashboardCardFrame) ────
export interface VlSectionHeaderProps {
  title: string
  meta?: string
  action?: any
  trailing?: any
  className?: string
}

export const VlSectionHeader = defineVlComponent<VlSectionHeaderProps>({
  name: 'VlSectionHeader',
  props: {
    title: '',
    meta: VlProp.optional<string>(),
    className: '',
  },
  slots: ['action', 'trailing'],
  setup(ctx) {
    return () => {
      const hasAction = ctx.hasSlot('action') || ctx.hasSlot('trailing')
      return (
        <div class={cx('vl-section-header', ctx.props.className)}>
          <h3 class="vl-sh-title">{ctx.props.title}</h3>
          {ctx.props.meta ? <span class="vl-sh-meta">{ctx.props.meta}</span> : null}
          {hasAction ? (
            <div class="vl-sh-action">
              {ctx.hasSlot('action') ? ctx.slot('action') : ctx.slot('trailing')}
            </div>
          ) : null}
        </div>
      )
    }
  },
})

export interface VlPillBadgeProps {
  label?: string
  tone?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  backgroundColor?: string
  textColor?: string
  fontSize?: string
  children?: any
  className?: string
}

export const VlPillBadge = defineVlComponent<VlPillBadgeProps>({
  name: 'VlPillBadge',
  props: {
    label: VlProp.optional<string>(),
    tone: VlProp.def<
      'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
    >('neutral'),
    backgroundColor: VlProp.optional<string>(),
    textColor: VlProp.optional<string>(),
    fontSize: VlProp.optional<string>(),
    className: '',
  },
  setup(ctx) {
    return () => (
      <span
        class={cx('vl-pill-badge shape-pill', `t-${ctx.props.tone ?? 'neutral'}`, ctx.props.className)}
        style={{
          backgroundColor: ctx.props.backgroundColor || undefined,
          color: ctx.props.textColor || undefined,
          fontSize: ctx.props.fontSize || undefined,
        }}
      >
        {ctx.hasSlot('default') ? ctx.slot('default') : ctx.props.label}
      </span>
    )
  },
})

export interface VlDashboardCardFrameProps {
  editing?: boolean
  title?: string
  meta?: string
  action?: any
  trailing?: any
  children?: any
  className?: string
}

export const VlDashboardCardFrame = defineVlComponent<VlDashboardCardFrameProps>({
  name: 'VlDashboardCardFrame',
  props: {
    editing: false,
    title: '',
    meta: VlProp.optional<string>(),
    className: '',
  },
  slots: ['action', 'trailing'],
  setup(ctx) {
    return () => {
      if (ctx.props.editing) return ctx.slot('default')
      const hasAction = ctx.hasSlot('action') || ctx.hasSlot('trailing')
      return (
        <div class={cx('vl-dash-card-frame', ctx.props.className)}>
          <VlSectionHeader
            title={ctx.props.title ?? ''}
            meta={ctx.props.meta}
            action={
              hasAction
                ? () => (ctx.hasSlot('action') ? ctx.slot('action') : ctx.slot('trailing'))
                : undefined
            }
          />
          {ctx.slot('default')}
        </div>
      )
    }
  },
})

export interface VlEmptyCardPlaceholderProps {
  title?: string
  label?: string
  hint?: string
  icon?: IconName
  onClick?: (e: MouseEvent) => void
  className?: string
}

export const VlEmptyCardPlaceholder = defineVlComponent<VlEmptyCardPlaceholderProps>({
  name: 'VlEmptyCardPlaceholder',
  props: {
    title: VlProp.optional<string>(),
    label: VlProp.optional<string>(),
    hint: VlProp.optional<string>(),
    icon: VlProp.def<IconName>('layout'),
    className: '',
  },
  emits: ['click'],
  setup(ctx) {
    return () => {
      const messages = getVlMessages()
      const resolvedTitle = ctx.props.title ?? ctx.props.label ?? messages.dashboard.emptyTitle
      const resolvedHint = ctx.props.hint ?? (ctx.props.label ? undefined : messages.dashboard.emptyHint)
      const isClickable = typeof ctx.rawProps.onClick === 'function'

      if (isClickable) {
        return (
          <button
            type="button"
            class={cx('vl-empty-card-placeholder shape-rect interactive', ctx.props.className)}
            onClick={(ev: MouseEvent) => ctx.emit('click', rawEvent<MouseEvent>(ev))}
          >
            <VlIcon name={ctx.props.icon ?? 'layout'} size={18} className="vl-ecp-icon" />
            <div class="vl-ecp-title">{resolvedTitle}</div>
            {resolvedHint ? <div class="vl-ecp-hint">{resolvedHint}</div> : null}
          </button>
        )
      }

      return (
        <div class={cx('vl-empty-card-placeholder shape-rect', ctx.props.className)}>
          <VlIcon name={ctx.props.icon ?? 'layout'} size={18} className="vl-ecp-icon" />
          <div class="vl-ecp-title">{resolvedTitle}</div>
          {resolvedHint ? <div class="vl-ecp-hint">{resolvedHint}</div> : null}
        </div>
      )
    }
  },
})

export interface VlDashboardEditBarProps<T = any> {
  title?: string
  label?: string
  breakpointLabel?: string
  editing?: boolean
  resetLabel?: string
  doneLabel?: string
  addCardsLabel?: string
  hiddenItems?: T[]
  itemTitle?: (item: T) => string
  onAddItem?: (item: T) => void
  onReset?: () => void
  onDone?: () => void
  onToggle?: () => void
  className?: string
}

export const VlDashboardEditBar = defineVlComponent<VlDashboardEditBarProps>({
  name: 'VlDashboardEditBar',
  props: {
    title: VlProp.optional<string>(),
    label: VlProp.optional<string>(),
    breakpointLabel: VlProp.optional<string>(),
    editing: true,
    resetLabel: VlProp.optional<string>(),
    doneLabel: VlProp.optional<string>(),
    addCardsLabel: VlProp.optional<string>(),
    hiddenItems: VlProp.def<any[]>(() => []),
    itemTitle: VlProp.def<(item: any) => string>(() => (item: any) => String(item)),
    className: '',
  },
  emits: ['add-item', 'reset', 'done', 'toggle'],
  setup(ctx) {
    return () => {
      const messages = getVlMessages()
      const hidden = ctx.props.hiddenItems ?? []
      const formatItem = ctx.props.itemTitle ?? ((item: any) => String(item))
      const isEditing = ctx.rawProps.editing !== undefined ? Boolean(ctx.props.editing) : true
      const resolvedTitle =
        ctx.props.title ?? ctx.props.label ?? messages.dashboard.editLayoutTitle

      return (
        <div class={cx('vl-dash-edit-bar shape-rect', ctx.props.className)}>
          <div class="vl-deb-top">
            <div class="vl-deb-left">
              <VlIcon name="layout" size={14} className="vl-deb-icon" />
              <span class="vl-deb-title">{resolvedTitle}</span>
              {ctx.props.breakpointLabel ? (
                <VlPillBadge label={ctx.props.breakpointLabel} tone="primary" />
              ) : null}
            </div>
            <div class="vl-deb-actions">
              {isEditing ? (
                <VlButton
                  size="sm"
                  variant="ghost"
                  icon="reset"
                  onClick={() => ctx.emit('reset')}
                >
                  {ctx.props.resetLabel ?? messages.dashboard.reset}
                </VlButton>
              ) : null}
              <VlButton
                size="sm"
                variant={isEditing ? 'primary' : 'neutral'}
                shape="pill"
                icon={isEditing ? 'check' : 'edit'}
                onClick={() => {
                  ctx.emit('done')
                  ctx.emit('toggle')
                }}
              >
                {isEditing ? (ctx.props.doneLabel ?? messages.dashboard.done) : 'Edit'}
              </VlButton>
            </div>
          </div>

          {hidden.length > 0 ? (
            <div>
              <div class="vl-deb-divider" style={{ marginBottom: '8px' }} />
              <div class="vl-deb-hidden">
                <span class="vl-deb-add-lbl">
                  {ctx.props.addCardsLabel ?? messages.dashboard.addCards}
                </span>
                {hidden.map((item, idx) => (
                  <VlElasticPress key={idx}>
                    <button
                      type="button"
                      class="vl-deb-chip shape-pill"
                      onClick={() => ctx.emit('add-item', item)}
                    >
                      <VlIcon name="plus" size={11} />
                      <span>{formatItem(item)}</span>
                    </button>
                  </VlElasticPress>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      )
    }
  },
})

export interface VlEditableDashboardTileProps<T extends string | number = string> {
  id?: T
  title?: string
  subtitle?: string
  editing?: boolean
  isMultiCol?: boolean
  canMovePrev?: boolean
  canMoveNext?: boolean
  canResize?: boolean
  canHide?: boolean
  spanLabel?: string
  onMovePrev?: () => void
  onMoveNext?: () => void
  onCycleSpan?: () => void
  onHide?: () => void
  onRemove?: () => void
  onDropReorder?: (draggedId: T) => void
  children?: any
  className?: string
}

export const VlEditableDashboardTile = defineVlComponent<VlEditableDashboardTileProps>({
  name: 'VlEditableDashboardTile',
  props: {
    id: VlProp.def<string | number>(''),
    title: '',
    subtitle: VlProp.optional<string>(),
    editing: false,
    isMultiCol: true,
    canMovePrev: true,
    canMoveNext: true,
    canResize: true,
    canHide: true,
    spanLabel: '1/2',
    className: '',
  },
  emits: ['move-prev', 'move-next', 'cycle-span', 'hide', 'remove', 'drop-reorder'],
  setup(ctx) {
    const dragOver = signal(false)
    const dragging = signal(false)

    function onDragStart(ev: DragEvent) {
      const e = rawEvent<DragEvent>(ev)
      dragging.value = true
      e.dataTransfer?.setData('text/vl-dashboard-tile', String(ctx.props.id ?? ''))
      if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
    }

    function onDragEnd() {
      dragging.value = false
      dragOver.value = false
    }

    function onDragOver(ev: DragEvent) {
      if (!ctx.props.editing) return
      const e = rawEvent<DragEvent>(ev)
      e.preventDefault()
      dragOver.value = true
    }

    function onDragLeave() {
      dragOver.value = false
    }

    function onDrop(ev: DragEvent) {
      const e = rawEvent<DragEvent>(ev)
      e.preventDefault()
      dragOver.value = false
      const raw = e.dataTransfer?.getData('text/vl-dashboard-tile')
      if (!raw || raw === String(ctx.props.id ?? '')) return
      const coerced = typeof ctx.props.id === 'number' ? Number(raw) : raw
      ctx.emit('drop-reorder', coerced)
    }

    return () => {
      if (!ctx.props.editing) return ctx.slot('default')
      const multi = ctx.props.isMultiCol ?? true
      const titleText = ctx.props.subtitle
        ? `${ctx.props.title ?? ''} · ${ctx.props.subtitle}`
        : (ctx.props.title ?? '')

      return (
        <div
          class={cx(
            'vl-edit-tile shape-rect',
            dragOver.value && 'is-hovered',
            dragging.value && 'is-dragging',
            ctx.props.className,
          )}
          draggable="true"
          onDragstart={onDragStart}
          onDragend={onDragEnd}
          onDragover={onDragOver}
          onDragleave={onDragLeave}
          onDrop={onDrop}
        >
          <div class="vl-edit-tile-head">
            <VlIcon name="tiles" size={13} className="vl-et-icon" />
            <span class="vl-et-title">{titleText}</span>
            <VlIconButton
              icon={multi ? 'arrow-left' : 'arrow-up'}
              size="sm"
              tone="neutral"
              disabled={!(ctx.props.canMovePrev ?? true)}
              onClick={() => ctx.emit('move-prev')}
            />
            <VlIconButton
              icon={multi ? 'arrow-right' : 'arrow-down'}
              size="sm"
              tone="neutral"
              disabled={!(ctx.props.canMoveNext ?? true)}
              onClick={() => ctx.emit('move-next')}
            />
            {(ctx.props.canResize ?? true) ? (
              <VlElasticPress>
                <button
                  type="button"
                  class="vl-et-span shape-pill"
                  onClick={() => ctx.emit('cycle-span')}
                >
                  {ctx.props.spanLabel ?? '1/2'}
                </button>
              </VlElasticPress>
            ) : null}
            {(ctx.props.canHide ?? true) ? (
              <VlIconButton
                icon="close"
                size="sm"
                tone="neutral"
                label="Remove tile"
                onClick={() => {
                  ctx.emit('hide')
                  ctx.emit('remove')
                }}
              />
            ) : null}
          </div>
          <div class="vl-edit-tile-body">{ctx.slot('default')}</div>
        </div>
      )
    }
  },
})

// ─── Remaining Flat Geometric Headers, Badges, Timeline Rows & Trees ─
export interface VlPanelHeaderProps {
  title: string
  badge?: string
  meta?: string
  padding?: string
  leading?: any
  action?: any
  trailing?: any
  className?: string
}

export const VlPanelHeader = defineVlComponent<VlPanelHeaderProps>({
  name: 'VlPanelHeader',
  props: {
    title: '',
    badge: VlProp.optional<string>(),
    meta: VlProp.optional<string>(),
    padding: VlProp.optional<string>(),
    className: '',
  },
  slots: ['leading', 'action', 'trailing'],
  setup(ctx) {
    return () => {
      const hasAction = ctx.hasSlot('action') || ctx.hasSlot('trailing')
      return (
        <div
          class={cx('vl-panel-header-bar', ctx.props.className)}
          style={ctx.props.padding ? { padding: ctx.props.padding } : undefined}
        >
          {ctx.slot('leading')}
          <h2 class="vl-ph-title">{ctx.props.title}</h2>
          {ctx.props.meta ? <span class="vl-ph-meta">{ctx.props.meta}</span> : null}
          {ctx.props.badge ? <span class="vl-ph-badge shape-pill">{ctx.props.badge}</span> : null}
          {hasAction ? (
            <div class="vl-ph-action">
              {ctx.hasSlot('action') ? ctx.slot('action') : ctx.slot('trailing')}
            </div>
          ) : null}
        </div>
      )
    }
  },
})

export interface VlSubHeaderProps {
  title: string
  trailing?: any
  className?: string
}

export const VlSubHeader = defineVlComponent<VlSubHeaderProps>({
  name: 'VlSubHeader',
  props: {
    title: '',
    className: '',
  },
  slots: ['trailing'],
  setup(ctx) {
    return () => (
      <div class={cx('vl-sub-header', ctx.props.className)}>
        <h4 class="vl-sub-title">{ctx.props.title}</h4>
        {ctx.hasSlot('trailing') ? (
          <div class="vl-sub-trailing">{ctx.slot('trailing')}</div>
        ) : null}
      </div>
    )
  },
})

export interface VlSectionDividerProps {
  top?: number
  bottom?: number
  className?: string
}

export const VlSectionDivider = defineVlComponent<VlSectionDividerProps>({
  name: 'VlSectionDivider',
  props: {
    top: 18,
    bottom: 16,
    className: '',
  },
  setup(ctx) {
    return () => (
      <div
        class={cx('vl-section-divider', ctx.props.className)}
        role="separator"
        style={{
          paddingTop: `${ctx.props.top ?? 18}px`,
          paddingBottom: `${ctx.props.bottom ?? 16}px`,
        }}
      >
        <div class="vl-sd-line" />
      </div>
    )
  },
})

export interface VlWorkspaceHeaderProps {
  title: string
  subtitle?: string
  badge?: string
  secondaryAccent?: boolean
  trailing?: any
  className?: string
}

export const VlWorkspaceHeader = defineVlComponent<VlWorkspaceHeaderProps>({
  name: 'VlWorkspaceHeader',
  props: {
    title: '',
    subtitle: VlProp.optional<string>(),
    badge: VlProp.optional<string>(),
    secondaryAccent: false,
    className: '',
  },
  slots: ['trailing'],
  setup(ctx) {
    return () => (
      <div class={cx('vl-workspace-header', ctx.props.className)}>
        <span
          class={cx('vl-wh-bar shape-rect', ctx.props.secondaryAccent && 'secondary')}
          aria-hidden="true"
        />
        <h1 class="vl-wh-title">
          {ctx.props.title}
          {ctx.props.subtitle ? (
            <span style={{ marginLeft: '8px', fontSize: 'var(--ui-font-sm)', fontWeight: 500, color: 'var(--text-muted)' }}>
              {ctx.props.subtitle}
            </span>
          ) : null}
        </h1>
        {ctx.props.badge ? <span class="vl-wh-badge shape-pill">{ctx.props.badge}</span> : null}
        {ctx.hasSlot('trailing') ? (
          <div class="vl-wh-trailing">{ctx.slot('trailing')}</div>
        ) : null}
      </div>
    )
  },
})

export interface VlGroupSectionBarProps {
  title: string
  count?: number | string
  trailing?: any
  className?: string
}

export const VlGroupSectionBar = defineVlComponent<VlGroupSectionBarProps>({
  name: 'VlGroupSectionBar',
  props: {
    title: '',
    count: VlProp.optional<number | string>(),
    className: '',
  },
  slots: ['trailing'],
  setup(ctx) {
    return () => (
      <div class={cx('vl-group-section-bar shape-rect', ctx.props.className)}>
        <span class="vl-gsb-bar" aria-hidden="true" />
        <span class="vl-gsb-title">{ctx.props.title}</span>
        {ctx.props.count !== undefined ? (
          <span class="vl-gsb-count shape-pill">{ctx.props.count}</span>
        ) : null}
        {ctx.slot('trailing')}
      </div>
    )
  },
})

export interface VlContextBarProps {
  label?: string
  meta?: string
  children?: any
  className?: string
}

export const VlContextBar = defineVlComponent<VlContextBarProps>({
  name: 'VlContextBar',
  props: {
    label: VlProp.optional<string>(),
    meta: VlProp.optional<string>(),
    className: '',
  },
  setup(ctx) {
    return () => (
      <div class={cx('vl-context-bar', ctx.props.className)}>
        {ctx.hasSlot('default') ? (
          ctx.slot('default')
        ) : (
          <div style={{ display: 'flex', width: '100%', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            {ctx.props.label ? <span class="vl-cb-label">{ctx.props.label}</span> : null}
            {ctx.props.meta ? <span class="vl-cb-meta">{ctx.props.meta}</span> : null}
          </div>
        )}
      </div>
    )
  },
})

export interface VlFieldLabelProps {
  label?: string
  required?: boolean
  hint?: string
  paddingBottom?: number
  children?: any
  className?: string
}

export const VlFieldLabel = defineVlComponent<VlFieldLabelProps>({
  name: 'VlFieldLabel',
  props: {
    label: VlProp.optional<string>(),
    required: false,
    hint: VlProp.optional<string>(),
    paddingBottom: 6,
    className: '',
  },
  setup(ctx) {
    return () => (
      <label
        class={cx('vl-field-label-block', ctx.props.className)}
        style={{
          paddingBottom: `${ctx.props.paddingBottom ?? 6}px`,
          ...(ctx.props.hint
            ? { display: 'flex', alignItems: 'center', justifyContent: 'space-between' }
            : {}),
        }}
      >
        <span>
          {ctx.hasSlot('default') ? ctx.slot('default') : ctx.props.label}
          {ctx.props.required ? (
            <span style={{ color: 'var(--accent-danger)', marginLeft: '3px' }}>*</span>
          ) : null}
        </span>
        {ctx.props.hint ? (
          <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: 'var(--ui-font-xs)' }}>
            {ctx.props.hint}
          </span>
        ) : null}
      </label>
    )
  },
})

export interface VlSeverityDotsProps {
  dots?: number
  level?: number
  max?: number
  color?: string
  label?: string
  overflowDots?: number
  trailingText?: string
  className?: string
}

export const VlSeverityDots = defineVlComponent<VlSeverityDotsProps>({
  name: 'VlSeverityDots',
  props: {
    dots: VlProp.optional<number>(),
    level: VlProp.optional<number>(),
    max: VlProp.optional<number>(),
    color: 'var(--accent-primary)',
    label: VlProp.optional<string>(),
    overflowDots: 0,
    trailingText: VlProp.optional<string>(),
    className: '',
  },
  setup(ctx) {
    return () => {
      const color = ctx.props.color ?? 'var(--accent-primary)'
      const overflow = ctx.props.overflowDots ?? 0
      // Canonical Vue mode: `dots` filled circles + optional `+overflow` + `label`
      // React shorthand mode: `level` out of `max` circles
      const isLevelMode = ctx.rawProps.dots === undefined && ctx.rawProps.level !== undefined
      const totalCount = isLevelMode
        ? Math.max(0, ctx.props.max ?? 4)
        : Math.max(0, ctx.props.dots ?? 0)
      const filledCount = isLevelMode ? Math.max(0, ctx.props.level ?? 0) : totalCount

      return (
        <div class={cx('vl-severity-dots', ctx.props.className)}>
          <div class="vl-sd-left">
            {Array.from({ length: totalCount }).map((_, idx) => (
              <span
                key={idx}
                class="vl-sd-dot shape-circle"
                style={{
                  backgroundColor: idx < filledCount ? color : 'var(--divider-strong)',
                }}
                aria-hidden="true"
              />
            ))}
            {overflow > 0 ? (
              <span class="vl-sd-overflow" style={{ color }}>
                +{overflow}
              </span>
            ) : null}
            {ctx.props.label ? (
              <span class="vl-sd-label" style={{ color }}>
                {ctx.props.label}
              </span>
            ) : null}
          </div>
          {ctx.props.trailingText ? (
            <span class="vl-sd-trailing">{ctx.props.trailingText}</span>
          ) : null}
        </div>
      )
    }
  },
})

export interface VlTimelineDateRowProps {
  date: string
  count?: number
  isFirst?: boolean
  isLast?: boolean
  accentColor?: string
  trailing?: any
  onClick?: (e: MouseEvent) => void
  className?: string
}

export const VlTimelineDateRow = defineVlComponent<VlTimelineDateRowProps>({
  name: 'VlTimelineDateRow',
  props: {
    date: '',
    count: VlProp.optional<number>(),
    isFirst: false,
    isLast: false,
    accentColor: VlProp.optional<string>(),
    className: '',
  },
  emits: ['click'],
  slots: ['trailing'],
  setup(ctx) {
    return () => (
      <div
        class={cx('vl-tl-date-row', ctx.props.className)}
        onClick={
          ctx.rawProps.onClick
            ? (ev: MouseEvent) => ctx.emit('click', rawEvent<MouseEvent>(ev))
            : undefined
        }
      >
        <div class="vl-tl-rail" aria-hidden="true">
          <span class={cx('vl-tl-rail-seg', ctx.props.isFirst && 'hidden')} />
          <span
            class="vl-tl-date-mark shape-rect"
            style={
              ctx.props.accentColor ? { backgroundColor: ctx.props.accentColor } : undefined
            }
          />
          <span class={cx('vl-tl-rail-seg', ctx.props.isLast && 'hidden')} />
        </div>
        <div class={cx('vl-tl-date-body', ctx.props.isFirst && 'first')}>
          <span class="vl-tl-date-text">{ctx.props.date}</span>
          {ctx.hasSlot('trailing') ? (
            ctx.slot('trailing')
          ) : ctx.props.count !== undefined ? (
            <span class="vl-tl-date-count">{ctx.props.count}</span>
          ) : null}
        </div>
      </div>
    )
  },
})

export interface VlTimelineEntryRowProps {
  timeText?: string
  time?: string
  dotColor?: string
  color?: string
  title: string
  subtitle?: string
  active?: boolean
  isLast?: boolean
  badge?: any
  trailing?: any
  onClick?: (e: MouseEvent) => void
  className?: string
}

export const VlTimelineEntryRow = defineVlComponent<VlTimelineEntryRowProps>({
  name: 'VlTimelineEntryRow',
  props: {
    timeText: VlProp.optional<string>(),
    time: VlProp.optional<string>(),
    dotColor: VlProp.optional<string>(),
    color: VlProp.optional<string>(),
    title: '',
    subtitle: VlProp.optional<string>(),
    active: false,
    isLast: false,
    className: '',
  },
  emits: ['click'],
  slots: ['badge', 'trailing'],
  setup(ctx) {
    return () => {
      const resolvedTime = ctx.props.timeText ?? ctx.props.time ?? ''
      const resolvedDotColor =
        ctx.props.dotColor ?? ctx.props.color ?? 'var(--accent-primary)'
      return (
        <div class={cx('vl-tl-entry-row', ctx.props.className)}>
          <div class="vl-tl-rail" aria-hidden="true">
            <span class="vl-tl-rail-seg" />
            <span
              class={cx('vl-tl-entry-dot shape-circle', ctx.props.active && 'active')}
              style={{ backgroundColor: resolvedDotColor }}
            />
            <span class={cx('vl-tl-rail-seg', ctx.props.isLast && 'hidden')} />
          </div>

          <button
            type="button"
            class={cx('vl-tl-entry-card shape-rect', ctx.props.active && 'active')}
            onClick={(ev: MouseEvent) => ctx.emit('click', rawEvent<MouseEvent>(ev))}
          >
            <span class="vl-tl-entry-time">{resolvedTime}</span>
            <span class="vl-tl-entry-main">
              <span class="vl-tl-entry-head">
                <span class="vl-tl-entry-title">{ctx.props.title}</span>
                {ctx.slot('badge')}
              </span>
              {ctx.props.subtitle ? (
                <span class="vl-tl-entry-sub">{ctx.props.subtitle}</span>
              ) : null}
            </span>
            <span class="vl-tl-entry-trail">
              {ctx.hasSlot('trailing') ? (
                ctx.slot('trailing')
              ) : (
                <VlIcon name="chevron-right" size={12} />
              )}
            </span>
          </button>
        </div>
      )
    }
  },
})

export interface VlFolderRowProps {
  label?: string
  name?: string
  expanded?: boolean
  open?: boolean
  count?: number
  meta?: string
  closedIcon?: IconName
  openIcon?: IconName
  height?: number
  horizontalPadding?: number
  onClick?: (e: MouseEvent) => void
  className?: string
}

export const VlFolderRow = defineVlComponent<VlFolderRowProps>({
  name: 'VlFolderRow',
  props: {
    label: VlProp.optional<string>(),
    name: VlProp.optional<string>(),
    expanded: VlProp.bool(),
    open: VlProp.bool(),
    count: VlProp.optional<number>(),
    meta: VlProp.optional<string>(),
    closedIcon: VlProp.def<IconName>('folder'),
    openIcon: VlProp.def<IconName>('folder-open'),
    height: VlProp.optional<number>(),
    horizontalPadding: 8,
    className: '',
  },
  emits: ['click'],
  setup(ctx) {
    return () => {
      const isExpanded = Boolean(ctx.props.expanded ?? ctx.props.open ?? false)
      const padX = ctx.props.horizontalPadding ?? 8
      const resolvedLabel = ctx.props.label ?? ctx.props.name ?? ''
      return (
        <button
          type="button"
          class={cx('vl-folder-row shape-rect', isExpanded && 'expanded', ctx.props.className)}
          style={{
            height: ctx.props.height ? `${ctx.props.height}px` : undefined,
            paddingLeft: `${padX}px`,
            paddingRight: `${padX}px`,
          }}
          aria-expanded={isExpanded}
          onClick={(ev: MouseEvent) => ctx.emit('click', rawEvent<MouseEvent>(ev))}
        >
          <span class={cx('vl-fr-chevron', isExpanded && 'rotated')}>
            <VlIcon name="chevron-right" size={13} />
          </span>
          <VlIcon
            name={isExpanded ? (ctx.props.openIcon ?? 'folder-open') : (ctx.props.closedIcon ?? 'folder')}
            size={14}
            className="vl-fr-icon"
          />
          <span class="vl-fr-label">{resolvedLabel}</span>
          {ctx.props.meta ? <span class="vl-fr-meta">{ctx.props.meta}</span> : null}
          {ctx.props.count !== undefined ? (
            <VlPillBadge label={String(ctx.props.count)} tone="secondary" />
          ) : null}
        </button>
      )
    }
  },
})

export interface VlFolderSectionProps {
  label?: string
  name?: string
  expanded?: boolean
  onExpandedChange?: (open: boolean) => void
  defaultOpen?: boolean
  count?: number
  meta?: string
  closedIcon?: IconName
  openIcon?: IconName
  headerHeight?: number
  headerHorizontalPadding?: number
  showDivider?: boolean
  topPadding?: number
  children?: any
  className?: string
}

export const VlFolderSection = defineVlComponent<VlFolderSectionProps>({
  name: 'VlFolderSection',
  props: {
    label: VlProp.optional<string>(),
    name: VlProp.optional<string>(),
    expanded: VlProp.bool(),
    defaultOpen: false,
    count: VlProp.optional<number>(),
    meta: VlProp.optional<string>(),
    closedIcon: VlProp.def<IconName>('folder'),
    openIcon: VlProp.def<IconName>('folder-open'),
    headerHeight: VlProp.optional<number>(),
    headerHorizontalPadding: 8,
    showDivider: false,
    topPadding: 0,
    className: '',
  },
  emits: ['update:expanded'],
  setup(ctx) {
    const expandedModel = ctx.model<boolean>({
      prop: 'expanded',
      defaultProp: 'defaultOpen',
      defaultValue: false,
      vueEvent: 'update:expanded',
      reactEvent: 'onExpandedChange',
    })

    return () => {
      const isOpen = Boolean(expandedModel.value)
      const resolvedLabel = ctx.props.label ?? ctx.props.name ?? ''
      return (
        <div
          class={cx('vl-folder-section', ctx.props.className)}
          style={ctx.props.topPadding ? { paddingTop: `${ctx.props.topPadding}px` } : undefined}
        >
          <VlFolderRow
            label={resolvedLabel}
            expanded={isOpen}
            count={ctx.props.count}
            meta={ctx.props.meta}
            closedIcon={ctx.props.closedIcon}
            openIcon={ctx.props.openIcon}
            height={ctx.props.headerHeight}
            horizontalPadding={ctx.props.headerHorizontalPadding}
            onClick={() => expandedModel.set(!isOpen)}
          />
          <VlCollapse open={isOpen}>
            <div class="vl-folder-section-body">{ctx.slot('default')}</div>
          </VlCollapse>
          {ctx.props.showDivider ? <div class="vl-folder-section-divider" /> : null}
        </div>
      )
    }
  },
})

export interface VlTreeFileRowProps {
  title?: string
  label?: string
  subtitle?: string
  icon?: IconName
  iconColor?: string
  active?: boolean
  indent?: number
  trailing?: any
  onClick?: (e: MouseEvent, titleRect?: DOMRect) => void
  style?: VlStyle
  className?: string
}

export const VlTreeFileRow = defineVlComponent<VlTreeFileRowProps>({
  name: 'VlTreeFileRow',
  props: {
    title: VlProp.optional<string>(),
    label: VlProp.optional<string>(),
    subtitle: VlProp.optional<string>(),
    icon: VlProp.def<IconName>('doc'),
    iconColor: VlProp.optional<string>(),
    active: false,
    indent: 22,
    style: VlProp.optional<VlStyle>(),
    className: '',
  },
  emits: ['click'],
  slots: ['trailing'],
  setup(ctx) {
    const titleEl = domRef<HTMLSpanElement>()
    return () => {
      const resolvedTitle = ctx.props.title ?? ctx.props.label ?? ''
      const active = Boolean(ctx.props.active)
      const indent = ctx.props.indent ?? 22
      return (
        <button
          type="button"
          class={cx('vl-tree-file-row shape-rect', active && 'active', ctx.props.className)}
          style={{ paddingLeft: `${indent}px`, ...(ctx.props.style ?? {}) }}
          onClick={(ev: MouseEvent) => {
            const rect = titleEl.current?.getBoundingClientRect()
            ctx.emit('click', rawEvent<MouseEvent>(ev), rect)
          }}
        >
          <span class={cx('vl-tfr-bar', active && 'active')} aria-hidden="true" />
          <VlIcon
            name={ctx.props.icon ?? 'doc'}
            size={13}
            color={ctx.props.iconColor}
            className="vl-tfr-icon"
          />
          <span ref={titleEl} class="vl-tfr-text">
            <span class="vl-tfr-title">{resolvedTitle}</span>
            {ctx.props.subtitle ? <span class="vl-tfr-sub"> · {ctx.props.subtitle}</span> : null}
          </span>
          {ctx.hasSlot('trailing') ? (
            <span class="vl-tfr-trailing">{ctx.slot('trailing')}</span>
          ) : null}
        </button>
      )
    }
  },
})
