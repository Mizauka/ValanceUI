import { createNavScrubController } from '../../controllers/navScrubController'
import { defineVlComponent, VlProp } from '../../kernel/component'
import { signal, unwrapValue } from '../../kernel/signal'
import { cx, domRef, VlFragment, vl } from '../../kernel/vnode'
import { messagesSignal } from '../../stores/localeStore'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlScrollArea } from '../layout/VlScrollArea'
import { VlIconButton } from '../primitives'

export {
  VlBottomDock,
  type BottomDockItem,
  type VlBottomDockProps,
} from './VlBottomDock'
export {
  VlNavRail,
  type NavRailItem,
  type VlNavRailProps,
} from './VlNavRail'
export {
  VlActivityBar,
  type ActivityBarItem,
  type ActivityBarGroup,
  type ActivityBarGroupAlign,
  type VlActivityBarProps,
} from './VlActivityBar'
export {
  VlSideNav,
  type SideNavItem,
  type SideNavGroup,
  type VlSideNavProps,
} from './VlSideNav'

// ─── VlTitleBar ──────────────────────────────────────────────────────
export interface VlTitleBarProps {
  mode?: 'desktop' | 'tablet' | 'mobile'
  brandName?: string
  title?: string
  brandTag?: string
  centerText?: string
  centerActive?: boolean
  showLeftToggle?: boolean
  showRightToggle?: boolean
  leftActive?: boolean
  rightActive?: boolean
  leftTitle?: string
  rightTitle?: string
  rightIcon?: IconName
  showScrollDivider?: boolean
  rightPadding?: string
  transparent?: boolean
  headerController?: { scrolled?: any }
  left?: any
  leading?: any
  center?: any
  right?: any
  trailing?: any
  onToggleLeft?: () => void
  onToggleRight?: () => void
  className?: string
  style?: Record<string, string | number | undefined>
}

export const VlTitleBar = defineVlComponent<VlTitleBarProps>({
  name: 'VlTitleBar',
  props: {
    mode: VlProp.def<'desktop' | 'tablet' | 'mobile'>('desktop'),
    brandName: VlProp.optional<string>(),
    title: VlProp.optional<string>(),
    brandTag: VlProp.optional<string>(),
    centerText: VlProp.optional<string>(),
    centerActive: false,
    showLeftToggle: true,
    showRightToggle: true,
    leftActive: false,
    rightActive: false,
    leftTitle: VlProp.optional<string>(),
    rightTitle: VlProp.optional<string>(),
    rightIcon: VlProp.optional<IconName>(),
    showScrollDivider: false,
    rightPadding: VlProp.optional<string>(),
    transparent: false,
    headerController: VlProp.optional<{ scrolled?: any }>(),
  },
  slots: ['left', 'leading', 'center', 'right', 'trailing'],
  emits: ['toggle-left', 'toggle-right'],
  setup(ctx) {
    return () => {
      const {
        mode = 'desktop',
        brandName,
        title,
        brandTag,
        centerText,
        centerActive,
        showLeftToggle = true,
        showRightToggle = true,
        leftActive,
        rightActive,
        leftTitle,
        rightTitle,
        rightIcon,
        showScrollDivider,
        rightPadding,
        transparent,
        headerController,
      } = ctx.props

      const messages = messagesSignal.value
      const resolvedBrand = brandName ?? title ?? 'VALENCE'
      const scrolled = headerController ? Boolean(unwrapValue(headerController.scrolled)) : false
      const hasLeftSlot = ctx.hasSlot('left') || ctx.hasSlot('leading')
      const hasCenterSlot = ctx.hasSlot('center')
      const hasRightSlot = ctx.hasSlot('right') || ctx.hasSlot('trailing')

      return (
        <header
          class={cx(
            'vl-titlebar shape-rect',
            `mode-${mode}`,
            transparent && 'is-transparent',
            showScrollDivider && scrolled && 'show-scroll-divider',
          )}
          style={rightPadding ? { paddingRight: rightPadding } : undefined}
        >
          <div class="vl-tb-left">
            {hasLeftSlot ? (
              ctx.hasSlot('left') ? (
                ctx.slot('left')
              ) : (
                ctx.slot('leading')
              )
            ) : mode === 'mobile' ? (
              showLeftToggle && (
                <button
                  type="button"
                  class={cx('vl-panel-toggle is-mobile-circle', leftActive && 'active')}
                  title={leftTitle ?? messages.nav.titleBarLeftTitle}
                  data-drawer-drag-handle="left"
                  onContextMenu={(e: MouseEvent) => e.preventDefault()}
                  onClick={() => ctx.emit('toggle-left')}
                >
                  <VlIcon name="panel-left" size={16} />
                </button>
              )
            ) : (
              <div class="vl-brand-mark">
                <span class="vl-brand-dot shape-circle" />
                <span class="vl-brand-name">{resolvedBrand}</span>
                {brandTag && mode === 'desktop' && (
                  <span class="vl-brand-tag shape-pill">{brandTag}</span>
                )}
              </div>
            )}
          </div>

          <div class="vl-tb-center">
            {hasCenterSlot
              ? ctx.slot('center')
              : centerText && (
                  <div class="vl-center-pill shape-pill">
                    <span class={cx('vl-center-dot shape-circle', centerActive && 'active')} />
                    <span class="vl-center-text">{centerText}</span>
                  </div>
                )}
          </div>

          <div class="vl-tb-right">
            {hasRightSlot ? (
              ctx.hasSlot('right') ? (
                ctx.slot('right')
              ) : (
                ctx.slot('trailing')
              )
            ) : (
              <VlFragment>
                {mode !== 'mobile' && showLeftToggle && (
                  <button
                    type="button"
                    class={cx('vl-panel-toggle', leftActive && 'active')}
                    title={leftTitle ?? messages.nav.titleBarLeftTitle}
                    onClick={() => ctx.emit('toggle-left')}
                  >
                    <VlIcon name="panel-left" size={15} />
                  </button>
                )}
                {showRightToggle && (
                  <button
                    type="button"
                    class={cx('vl-panel-toggle secondary', rightActive && 'active')}
                    title={rightTitle ?? messages.nav.titleBarRightTitle}
                    data-drawer-drag-handle={mode === 'mobile' ? 'right' : undefined}
                    onContextMenu={mode === 'mobile' ? (e: MouseEvent) => e.preventDefault() : undefined}
                    onClick={() => ctx.emit('toggle-right')}
                  >
                    <VlIcon
                      name={rightIcon ?? (mode === 'mobile' ? 'comment' : 'panel-right')}
                      size={15}
                    />
                  </button>
                )}
              </VlFragment>
            )}
          </div>
        </header>
      )
    }
  },
})

// ─── VlWindowControls ────────────────────────────────────────────────
export interface VlWindowControlsProps {
  maximized?: boolean
  size?: 'xs' | 'sm' | 'md' | 'lg'
  spacing?: number
  fillHeight?: boolean
  edgeInsetLeft?: number
  edgeInsetRight?: number
  minimizeTooltip?: string
  maximizeTooltip?: string
  restoreTooltip?: string
  closeTooltip?: string
  onMinimize?: () => void
  onMaximize?: () => void
  onToggleMaximize?: () => void
  onClose?: () => void
  className?: string
  style?: Record<string, string | number | undefined>
}

const BOX_PX_MAP = { xs: 20, sm: 28, md: 32, lg: 36 } as const

export const VlWindowControls = defineVlComponent<VlWindowControlsProps>({
  name: 'VlWindowControls',
  props: {
    maximized: false,
    size: VlProp.def<'xs' | 'sm' | 'md' | 'lg'>('sm'),
    spacing: 6,
    fillHeight: false,
    edgeInsetLeft: 0,
    edgeInsetRight: 0,
    minimizeTooltip: VlProp.optional<string>(),
    maximizeTooltip: VlProp.optional<string>(),
    restoreTooltip: VlProp.optional<string>(),
    closeTooltip: VlProp.optional<string>(),
  },
  emits: ['minimize', 'maximize', 'toggle-maximize', 'close'],
  setup(ctx) {
    const hostRef = domRef<HTMLDivElement>()
    const hostHeight = signal(0)

    ctx.onMount(() => {
      const el = hostRef.current
      if (!el) return
      const measure = () => {
        hostHeight.value = el.clientHeight
      }
      measure()
      if (typeof ResizeObserver === 'undefined') return
      const ro = new ResizeObserver(measure)
      ro.observe(el)
      return () => ro.disconnect()
    })

    return () => {
      const {
        maximized,
        size = 'sm',
        spacing = 6,
        fillHeight,
        edgeInsetLeft = 0,
        edgeInsetRight = 0,
        minimizeTooltip,
        maximizeTooltip,
        restoreTooltip,
        closeTooltip,
      } = ctx.props
      const messages = messagesSignal.value
      const expandHits = Boolean(fillHeight || edgeInsetLeft > 0 || edgeInsetRight > 0)
      const h = hostHeight.value
      const verticalPad = fillHeight && h > 0 ? Math.max(0, (h - BOX_PX_MAP[size]) / 2) : 0
      const halfGap = spacing / 2

      const minHitPad = expandHits
        ? { top: verticalPad, bottom: verticalPad, left: edgeInsetLeft, right: halfGap }
        : undefined
      const maxHitPad = expandHits
        ? { top: verticalPad, bottom: verticalPad, left: halfGap, right: halfGap }
        : undefined
      const closeHitPad = expandHits
        ? { top: verticalPad, bottom: verticalPad, left: halfGap, right: edgeInsetRight }
        : undefined

      const minLabel = minimizeTooltip ?? messages.windowControls.minimize
      const maxLabel = maximized
        ? (restoreTooltip ?? messages.windowControls.restore)
        : (maximizeTooltip ?? messages.windowControls.maximize)
      const closeLabel = closeTooltip ?? messages.windowControls.close

      return (
        <div
          ref={hostRef}
          class={cx('vl-window-controls', fillHeight && 'fill-height')}
          style={!expandHits ? { gap: `${spacing}px` } : undefined}
        >
          <VlIconButton
            icon="window-minimize"
            size={size}
            tone="primary"
            morphOnHover
            surface="transparent"
            hitPadding={minHitPad}
            title={minLabel}
            ariaLabel={minLabel}
            onClick={() => ctx.emit('minimize')}
          />
          <VlIconButton
            icon={maximized ? 'window-restore' : 'window-maximize'}
            size={size}
            tone="primary"
            morphOnHover
            surface="transparent"
            hitPadding={maxHitPad}
            title={maxLabel}
            ariaLabel={maxLabel}
            onClick={() => {
              ctx.emit('toggle-maximize')
              ctx.emit('maximize')
            }}
          />
          <VlIconButton
            icon="close"
            size={size}
            tone="danger"
            morphOnHover
            surface="transparent"
            hitPadding={closeHitPad}
            title={closeLabel}
            ariaLabel={closeLabel}
            onClick={() => ctx.emit('close')}
          />
        </div>
      )
    }
  },
})

// ─── VlTabBar ────────────────────────────────────────────────────────
export interface TabBarItem {
  id: string
  title: string
  subtitle?: string
  icon?: IconName
  tone?: 'primary' | 'secondary'
  pinned?: boolean
}

export interface VlTabBarProps {
  tabs: TabBarItem[]
  activeId: string
  emptyText?: string
  ariaLabel?: string
  actionsRightPadding?: string
  actions?: any
  onSelect?: (id: string) => void
  onClose?: (id: string) => void
  className?: string
  style?: Record<string, string | number | undefined>
}

export const VlTabBar = defineVlComponent<VlTabBarProps>({
  name: 'VlTabBar',
  props: {
    tabs: VlProp.def<TabBarItem[]>(() => []),
    activeId: '',
    emptyText: VlProp.optional<string>(),
    ariaLabel: VlProp.optional<string>(),
    actionsRightPadding: VlProp.optional<string>(),
  },
  slots: ['actions'],
  emits: ['select', 'close'],
  setup(ctx) {
    const tabEls = new Map<string, HTMLElement>()
    const barState = signal({ left: 0, width: 0, secondary: false, visible: false })

    function measureBar() {
      const tabs = ctx.props.tabs ?? []
      const activeTab = tabs.find((t) => t.id === ctx.props.activeId)
      const el = activeTab ? tabEls.get(activeTab.id) : null
      if (!el || el.offsetWidth <= 0) {
        if (barState.peek().visible) {
          barState.value = { ...barState.peek(), visible: false }
        }
        return
      }
      barState.value = {
        left: el.offsetLeft,
        width: el.offsetWidth,
        secondary: activeTab?.tone === 'secondary',
        visible: true,
      }
    }

    ctx.watch(
      () => `${ctx.props.activeId}|${(ctx.props.tabs ?? []).map((t) => t.id).join(',')}`,
      () => {
        Promise.resolve().then(measureBar)
      },
    )

    ctx.onMount(() => {
      measureBar()
    })

    return () => {
      const { tabs = [], activeId, emptyText, ariaLabel, actionsRightPadding } = ctx.props
      const messages = messagesSignal.value
      const bs = barState.value
      const hasActions = ctx.hasSlot('actions')

      return (
        <div
          class="vl-tabbar-wrap shape-rect"
          role="tablist"
          aria-label={ariaLabel ?? messages.nav.tabBarAria}
        >
          <VlScrollArea className="vl-tabs-scroll" orientation="horizontal" wheelHorizontal>
            <div class="vl-tabs-row">
              {bs.visible && (
                <span
                  class={cx('vl-tab-shared-accent shape-rect', bs.secondary && 'secondary')}
                  style={{
                    width: `${bs.width}px`,
                    transform: `translate3d(${bs.left}px, 0, 0)`,
                  }}
                  aria-hidden="true"
                />
              )}

              {tabs.map((tab) => {
                const isActive = activeId === tab.id
                const isSec = tab.tone === 'secondary'
                return (
                  <div
                    key={tab.id}
                    ref={(el: HTMLElement | null) => {
                      if (el) tabEls.set(tab.id, el)
                      else tabEls.delete(tab.id)
                    }}
                    class={cx(
                      'vl-tab-item shape-rect',
                      isActive && 'active',
                      isSec && 'secondary',
                    )}
                    role="tab"
                    aria-selected={isActive}
                    title={tab.title}
                    onClick={() => ctx.emit('select', tab.id)}
                    onMouseUp={(e) => {
                      if (e.button === 1 && !tab.pinned) {
                        e.preventDefault()
                        ctx.emit('close', tab.id)
                      }
                    }}
                  >
                    <span class="vl-tab-top-accent shape-rect" />
                    {tab.icon && (
                      <span
                        class={cx(
                          'vl-tab-icon',
                          isSec && 'secondary',
                          isActive && 'activeCircle',
                        )}
                      >
                        <VlIcon name={tab.icon} size={12} />
                      </span>
                    )}
                    {tab.subtitle && <span class="vl-tab-sub">{tab.subtitle}</span>}
                    <span class="vl-tab-title">{tab.title}</span>
                    {!tab.pinned && (
                      <button
                        type="button"
                        class="vl-tab-close shape-circle"
                        title={messages.nav.closeTabTitle}
                        aria-label={messages.nav.closeTabTitle}
                        onClick={(e) => {
                          e.stopPropagation()
                          ctx.emit('close', tab.id)
                        }}
                      >
                        <VlIcon name="close" size={10} />
                      </button>
                    )}
                  </div>
                )
              })}

              {tabs.length === 0 && (
                <div class="vl-tab-placeholder">{emptyText ?? messages.nav.tabBarEmpty}</div>
              )}
            </div>
          </VlScrollArea>

          {hasActions && (
            <div
              class="vl-tab-actions"
              style={actionsRightPadding ? { paddingRight: actionsRightPadding } : undefined}
            >
              {ctx.slot('actions')}
            </div>
          )}
        </div>
      )
    }
  },
})

// ─── VlTabs ──────────────────────────────────────────────────────────
export interface TabOption<V extends string = string> {
  value: V
  label: string
  icon?: IconName
  badge?: string | number
}

export interface VlTabsProps<T extends string = string> {
  modelValue?: T
  value?: T
  items: TabOption<T>[]
  onChange?: (value: T) => void
  tone?: 'primary' | 'secondary'
  ariaLabel?: string
  extra?: any
  className?: string
  style?: Record<string, string | number | undefined>
}

export const VlTabs = defineVlComponent<VlTabsProps<any>>({
  name: 'VlTabs',
  props: {
    modelValue: VlProp.optional<string>(),
    value: VlProp.optional<string>(),
    items: VlProp.def<TabOption<any>[]>(() => []),
    tone: VlProp.def<'primary' | 'secondary'>('secondary'),
    ariaLabel: VlProp.optional<string>(),
  },
  slots: ['extra'],
  emits: ['update:modelValue', 'change'],
  setup(ctx) {
    const model = ctx.model<any>({
      prop: 'modelValue',
      aliases: ['value'],
      defaultValue: '',
    })

    const trackRef = domRef<HTMLDivElement>()
    const tabEls: Array<HTMLButtonElement | null> = []
    const barX = signal(0)
    const barW = signal(0)
    const ready = signal(false)
    const animated = signal(false)

    function measureBar(enableAnim: boolean) {
      const items = ctx.props.items ?? []
      const idx = items.findIndex((i) => i.value === model.value)
      const el = tabEls[idx] ?? null
      if (!el || el.offsetWidth <= 0) return
      if (enableAnim && ready.peek()) animated.value = true
      barX.value = el.offsetLeft
      barW.value = el.offsetWidth
      if (!ready.peek()) ready.value = true
    }

    const scrub = createNavScrubController({
      axis: 'x',
      getContainer: () => trackRef.current,
      getItems: () => tabEls,
      getActiveIndex: () => (ctx.props.items ?? []).findIndex((i) => i.value === model.value),
      maxOvershoot: 8,
      onCommit: (idx) => {
        const items = ctx.props.items ?? []
        const item = items[idx]
        if (!item || item.value === model.value) return
        const el = tabEls[idx] ?? null
        if (el && el.offsetWidth > 0) {
          barX.value = el.offsetLeft
          barW.value = el.offsetWidth
          ready.value = true
        }
        animated.value = true
        model.set(item.value)
      },
    })
    ctx.onCleanup(() => scrub.dispose())

    ctx.watch(
      () => `${model.value}|${(ctx.props.items ?? []).length}`,
      () => {
        Promise.resolve().then(() => measureBar(true))
      },
    )

    ctx.onMount(() => {
      let raf = 0
      measureBar(false)
      if (typeof requestAnimationFrame !== 'undefined') {
        raf = requestAnimationFrame(() => {
          measureBar(false)
          if (ready.peek()) animated.value = true
        })
      }
      let ro: ResizeObserver | null = null
      if (typeof ResizeObserver !== 'undefined' && trackRef.current) {
        ro = new ResizeObserver(() => measureBar(false))
        ro.observe(trackRef.current)
      }
      return () => {
        if (raf) cancelAnimationFrame(raf)
        ro?.disconnect()
      }
    })

    return () => {
      const { items = [], tone = 'secondary', ariaLabel } = ctx.props
      const messages = messagesSignal.value
      const curVal = model.value

      const isDragging = scrub.dragging.value
      const isPressed = scrub.pressed.value
      const pressPos = scrub.pressTargetPos.value
      const pressSz = scrub.pressTargetSize.value
      const dragPos = scrub.dragStartPos.value
      const dragSz = scrub.dragSize.value
      const covered = scrub.coveredIndex.value
      const isReady = ready.value
      const bX = barX.value
      const bW = barW.value
      const isAnim = animated.value

      const displayValue =
        isDragging || (isPressed && pressPos !== null)
          ? covered !== null
            ? (items[covered]?.value ?? null)
            : null
          : curVal

      const resolvedX =
        isDragging && dragPos !== null
          ? dragPos
          : isPressed && pressPos !== null
            ? pressPos
            : bX

      const resolvedW =
        isDragging && dragSz !== null
          ? dragSz
          : isPressed && pressSz !== null
            ? pressSz
            : bW

      const indAnimated = (isAnim || (isPressed && pressPos !== null)) && !isDragging
      tabEls.length = items.length

      return (
        <div
          class="vl-tabs-bar shape-rect"
          role="tablist"
          aria-label={ariaLabel ?? messages.nav.tabsAria}
        >
          <div
            ref={trackRef}
            class={cx('vl-tabs-items', isPressed && 'pressed', isDragging && 'dragging')}
          >
            <span
              class={cx(
                'vl-tabs-indicator',
                `t-${tone}`,
                indAnimated && 'animated',
                isPressed && 'pressed',
                isDragging && 'dragging',
              )}
              style={{
                width: `${resolvedW}px`,
                transform: `translate3d(${resolvedX}px, 0, 0)`,
                display: (isReady && bW > 0) || resolvedW > 0 ? undefined : 'none',
              }}
              aria-hidden="true"
            />

            {items.map((item, idx) => (
              <button
                key={item.value}
                ref={(el: HTMLButtonElement | null) => {
                  tabEls[idx] = el
                }}
                type="button"
                role="tab"
                class={cx(
                  'vl-header-tab shape-rect',
                  `t-${tone}`,
                  displayValue === item.value && 'active',
                )}
                aria-selected={curVal === item.value}
                onPointerDown={(e) => scrub.onPointerDown(e, idx)}
                onClick={() => {
                  if (scrub.consumeSuppressedClick()) return
                  if (item.value === curVal) return
                  animated.value = true
                  model.set(item.value)
                }}
              >
                {item.icon && <VlIcon name={item.icon} size={13} />}
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span class="vl-tab-count shape-pill">{item.badge}</span>
                )}
              </button>
            ))}
          </div>

          {ctx.hasSlot('extra') && <div class="vl-tabs-extra">{ctx.slot('extra')}</div>}
        </div>
      )
    }
  },
})

// ─── VlBreadcrumb ────────────────────────────────────────────────────
export interface BreadcrumbItem {
  label: string
  to?: string
  href?: string
  active?: boolean
}

export interface VlBreadcrumbProps {
  items: BreadcrumbItem[]
  separator?: string
  badge?: any
  trailing?: any
  onNavigate?: (item: BreadcrumbItem, index: number) => void
  className?: string
  style?: Record<string, string | number | undefined>
}

export const VlBreadcrumb = defineVlComponent<VlBreadcrumbProps>({
  name: 'VlBreadcrumb',
  props: {
    items: VlProp.def<BreadcrumbItem[]>(() => []),
    separator: '/',
  },
  slots: ['badge', 'trailing'],
  emits: ['navigate'],
  setup(ctx) {
    return () => {
      const { items = [], separator = '/' } = ctx.props
      const messages = messagesSignal.value
      return (
        <div class="vl-breadcrumb-bar shape-rect">
          <nav class="vl-breadcrumbs" aria-label={messages.nav.breadcrumbsAria}>
            {items.map((item, idx) => {
              const isLink = Boolean((item.to || item.href) && !item.active)
              const isLast = item.active || idx === items.length - 1
              return (
                <span
                  key={`${item.label}-${idx}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0 }}
                >
                  {idx > 0 && <span class="vl-crumb-sep">{separator}</span>}
                  {isLink ? (
                    <button
                      type="button"
                      class="vl-crumb-link"
                      onClick={() => ctx.emit('navigate', item, idx)}
                    >
                      {item.label}
                    </button>
                  ) : (
                    <span class={cx('vl-crumb-text', isLast && 'active')}>{item.label}</span>
                  )}
                </span>
              )
            })}
            {ctx.hasSlot('badge') && ctx.slot('badge')}
          </nav>
          {ctx.hasSlot('trailing') && (
            <div class="vl-breadcrumb-trailing">{ctx.slot('trailing')}</div>
          )}
        </div>
      )
    }
  },
})

// ─── VlPagination ────────────────────────────────────────────────────
export interface VlPaginationProps {
  modelValue?: number
  page?: number
  value?: number
  totalPages?: number
  total?: number
  pageSize?: number
  maxVisible?: number
  onChange?: (page: number) => void
  onPageChange?: (page: number) => void
  className?: string
  style?: Record<string, string | number | undefined>
}

export const VlPagination = defineVlComponent<VlPaginationProps>({
  name: 'VlPagination',
  props: {
    modelValue: VlProp.optional<number>(),
    page: VlProp.optional<number>(),
    value: VlProp.optional<number>(),
    totalPages: VlProp.optional<number>(),
    total: VlProp.optional<number>(),
    pageSize: 10,
    maxVisible: 7,
  },
  emits: ['update:modelValue', 'update:page', 'change'],
  setup(ctx) {
    const model = ctx.model<number>({
      prop: 'modelValue',
      aliases: ['page', 'value'],
      defaultValue: 1,
    })

    function go(p: number, resolvedTotal: number) {
      const cur = Number(model.value ?? 1)
      const clamped = Math.max(1, Math.min(resolvedTotal, p))
      if (clamped !== cur) {
        model.set(clamped)
        if (ctx.framework === 'vue') {
          ctx.emit('update:page', clamped)
        } else if (typeof ctx.rawProps.onPageChange === 'function') {
          ctx.rawProps.onPageChange(clamped)
        }
      }
    }

    return () => {
      const { totalPages, total, pageSize = 10, maxVisible = 7 } = ctx.props
      const messages = messagesSignal.value
      const page = Number(model.value ?? 1)
      const resolvedTotal = Math.max(
        1,
        totalPages ?? (total !== undefined ? Math.ceil(total / Math.max(1, pageSize)) : 1),
      )

      let pages: (number | 'ellipsis')[]
      if (resolvedTotal <= maxVisible) {
        pages = Array.from({ length: resolvedTotal }, (_, i) => i + 1)
      } else {
        const curr = Math.max(1, Math.min(resolvedTotal, page))
        const list: (number | 'ellipsis')[] = [1]
        const start = Math.max(2, curr - 1)
        const end = Math.min(resolvedTotal - 1, curr + 1)
        if (start > 2) list.push('ellipsis')
        for (let i = start; i <= end; i++) list.push(i)
        if (end < resolvedTotal - 1) list.push('ellipsis')
        list.push(resolvedTotal)
        pages = list
      }

      return (
        <nav class="vl-pagination" aria-label={messages.nav.paginationAria}>
          <button
            type="button"
            class="vl-page-nav shape-pill"
            disabled={page <= 1}
            onClick={() => go(page - 1, resolvedTotal)}
          >
            <VlIcon name="chevron-left" size={13} />
            <span>{messages.nav.prevPage}</span>
          </button>

          <div class="vl-page-nums">
            {pages.map((item, idx) =>
              item === 'ellipsis' ? (
                <span key={`e-${idx}`} class="vl-page-ellipsis">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  class={cx('vl-page-num', item === page && 'active')}
                  aria-current={item === page ? 'page' : undefined}
                  onClick={() => go(item, resolvedTotal)}
                >
                  {item}
                </button>
              ),
            )}
          </div>

          <button
            type="button"
            class="vl-page-nav shape-pill"
            disabled={page >= resolvedTotal}
            onClick={() => go(page + 1, resolvedTotal)}
          >
            <span>{messages.nav.nextPage}</span>
            <VlIcon name="chevron-right" size={13} />
          </button>
        </nav>
      )
    }
  },
})

// ─── VlStatusBar ─────────────────────────────────────────────────────
export interface VlStatusBarProps {
  brand?: string
  brandTone?: 'primary' | 'secondary'
  left?: any
  right?: any
  children?: any
  className?: string
  style?: Record<string, string | number | undefined>
}

export const VlStatusBar = defineVlComponent<VlStatusBarProps>({
  name: 'VlStatusBar',
  props: {
    brand: 'VALENCE',
    brandTone: VlProp.def<'primary' | 'secondary'>('primary'),
  },
  slots: ['left', 'right'],
  setup(ctx) {
    return () => {
      const { brand = 'VALENCE', brandTone = 'primary' } = ctx.props
      return (
        <footer class="vl-statusbar shape-rect">
          <div class="vl-status-left">
            {brand && <span class={cx('vl-status-brand shape-rect', `t-${brandTone}`)}>{brand}</span>}
            {ctx.hasSlot('left') && ctx.slot('left')}
            {ctx.slot('default')}
          </div>
          <div class="vl-status-right">{ctx.slot('right')}</div>
        </footer>
      )
    }
  },
})

// ─── VlSteps ─────────────────────────────────────────────────────────
export interface StepItem {
  id: string | number
  title: string
  description?: string
  icon?: IconName
  status?: 'wait' | 'process' | 'finish' | 'error'
}

export interface VlStepsProps {
  items: StepItem[]
  current?: number
  modelValue?: number
  direction?: 'horizontal' | 'vertical'
  tone?: 'primary' | 'secondary'
  clickable?: boolean
  onChange?: (idx: number) => void
  onCurrentChange?: (idx: number) => void
  className?: string
  style?: Record<string, string | number | undefined>
}

export const VlSteps = defineVlComponent<VlStepsProps>({
  name: 'VlSteps',
  props: {
    items: VlProp.def<StepItem[]>(() => []),
    current: VlProp.optional<number>(),
    modelValue: VlProp.optional<number>(),
    direction: VlProp.def<'horizontal' | 'vertical'>('horizontal'),
    tone: VlProp.def<'primary' | 'secondary'>('primary'),
    clickable: false,
  },
  emits: ['update:current', 'update:modelValue', 'change'],
  setup(ctx) {
    const currentModel = ctx.model<number>({
      prop: 'current',
      aliases: ['modelValue'],
      defaultValue: 0,
      vueEvent: 'update:current',
      reactEvent: 'onChange',
    })

    return () => {
      const { items = [], direction = 'horizontal', tone = 'primary', clickable } = ctx.props
      const current = Number(currentModel.value ?? 0)

      return (
        <ol class={cx('vl-steps', `dir-${direction}`, `t-${tone}`)}>
          {items.map((item, idx) => {
            const st: 'wait' | 'process' | 'finish' | 'error' = item.status
              ? item.status
              : idx < current
                ? 'finish'
                : idx === current
                  ? 'process'
                  : 'wait'
            return (
              <li
                key={String(item.id)}
                class={cx('vl-step', `st-${st}`, clickable && 'clickable')}
                onClick={() => {
                  if (!clickable) return
                  currentModel.set(idx)
                  if (ctx.framework === 'vue') {
                    ctx.emit('update:modelValue', idx)
                  }
                }}
              >
                <div class="vl-step-head">
                  <span class={cx('vl-step-node', st === 'process' && 'is-process')}>
                    {st === 'finish' ? (
                      <VlIcon name="check" size={12} />
                    ) : st === 'error' ? (
                      <VlIcon name="close" size={12} />
                    ) : item.icon ? (
                      <VlIcon name={item.icon} size={12} />
                    ) : (
                      <span>{idx + 1}</span>
                    )}
                  </span>
                  {idx < items.length - 1 && <span class="vl-step-rail" aria-hidden="true" />}
                </div>

                <div class="vl-step-body">
                  <strong class="vl-step-title">{item.title}</strong>
                  {item.description && <p class="vl-step-desc">{item.description}</p>}
                </div>
              </li>
            )
          })}
        </ol>
      )
    }
  },
})

// ─── VlBackTop ───────────────────────────────────────────────────────
export interface VlBackTopProps {
  target?: HTMLElement | null
  threshold?: number
  tone?: 'primary' | 'secondary'
  bottomOffset?: number
  className?: string
}

export const VlBackTop = defineVlComponent<VlBackTopProps>({
  name: 'VlBackTop',
  props: {
    target: VlProp.def<HTMLElement | null>(null),
    threshold: 240,
    tone: VlProp.def<'primary' | 'secondary'>('primary'),
    bottomOffset: 24,
  },
  setup(ctx) {
    const visible = signal(false)
    let cleanupScroll: (() => void) | null = null

    function attachScroll() {
      cleanupScroll?.()
      cleanupScroll = null
      const tgt = ctx.props.target ?? null
      const thresh = ctx.props.threshold ?? 240
      const getScrollTop = () => {
        if (tgt) return tgt.scrollTop
        if (typeof window !== 'undefined') {
          return window.scrollY || document.documentElement.scrollTop || 0
        }
        return 0
      }
      const update = () => {
        visible.value = getScrollTop() >= thresh
      }
      const el: EventTarget | null = tgt ?? (typeof window !== 'undefined' ? window : null)
      el?.addEventListener('scroll', update, { passive: true } as AddEventListenerOptions)
      update()
      cleanupScroll = () => el?.removeEventListener('scroll', update)
    }

    ctx.watch(
      () => [ctx.props.target, ctx.props.threshold],
      () => attachScroll(),
    )

    ctx.onMount(() => {
      attachScroll()
      return () => cleanupScroll?.()
    })

    return () => {
      if (!visible.value) return null
      const { target, tone = 'primary', bottomOffset = 24 } = ctx.props
      const messages = messagesSignal.value
      return (
        <button
          type="button"
          class={cx('vl-back-top', `t-${tone}`)}
          style={{
            bottom: `calc(${bottomOffset}px + var(--vl-safe-bottom, env(safe-area-inset-bottom, 0px)))`,
          }}
          aria-label={messages.nav.backTopAria}
          title={messages.nav.backTopAria}
          onClick={() => {
            if (target) target.scrollTo({ top: 0, behavior: 'smooth' })
            else if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        >
          <VlIcon name="arrow-up" size={16} />
        </button>
      )
    }
  },
})

// ─── VlBlurredEdgeScrim ──────────────────────────────────────────────
export interface VlBlurredEdgeScrimProps {
  edge?: 'top' | 'bottom'
  height?: number
  color?: string
  className?: string
}

export const VlBlurredEdgeScrim = defineVlComponent<VlBlurredEdgeScrimProps>({
  name: 'VlBlurredEdgeScrim',
  props: {
    edge: VlProp.def<'top' | 'bottom'>('top'),
    height: 28,
    color: 'var(--bg-base)',
  },
  setup(ctx) {
    return () => {
      const { edge = 'top', height = 28, color = 'var(--bg-base)' } = ctx.props
      return (
        <div
          class={cx('vl-edge-scrim', `edge-${edge}`)}
          style={{ height: `${height}px`, '--vl-scrim-color': color }}
          aria-hidden="true"
        />
      )
    }
  },
})

// ─── VlCollapsibleMobileBar ──────────────────────────────────────────
export interface VlCollapsibleMobileBarProps {
  title: string
  subtitle?: string
  controller?: { progress?: any; scrolled?: any }
  showScrollDivider?: boolean
  backgroundColor?: string
  collapsedHeight?: number
  expandedHeight?: number
  leading?: any
  trailing?: any
  bottom?: any
  className?: string
}

export const VlCollapsibleMobileBar = defineVlComponent<VlCollapsibleMobileBarProps>({
  name: 'VlCollapsibleMobileBar',
  props: {
    title: '',
    subtitle: VlProp.optional<string>(),
    controller: VlProp.optional<{ progress?: any; scrolled?: any }>(),
    showScrollDivider: true,
    backgroundColor: VlProp.optional<string>(),
    collapsedHeight: 56,
    expandedHeight: 98,
  },
  slots: ['leading', 'trailing', 'bottom'],
  setup(ctx) {
    return () => {
      const {
        title,
        subtitle,
        controller,
        showScrollDivider = true,
        backgroundColor,
        collapsedHeight = 56,
        expandedHeight = 98,
      } = ctx.props

      const progress = controller ? Number(unwrapValue(controller.progress) ?? 0) : 0
      const isScrolled = controller ? Boolean(unwrapValue(controller.scrolled)) : false
      const barHeight = collapsedHeight + (expandedHeight - collapsedHeight) * progress
      const hasLeading = ctx.hasSlot('leading')
      const hasTrailing = ctx.hasSlot('trailing')
      const hasBottom = ctx.hasSlot('bottom')

      return (
        <header
          class={cx(
            'vl-collapsible-bar shape-rect',
            showScrollDivider && isScrolled && progress < 0.1 && 'show-divider',
            !hasLeading && 'no-leading',
          )}
          style={backgroundColor ? { backgroundColor } : undefined}
        >
          <div class="vl-cmb-main" style={{ height: `${barHeight.toFixed(1)}px` }}>
            <div class="vl-cmb-top-row" style={{ height: `${collapsedHeight}px` }}>
              {hasLeading && <div class="vl-cmb-leading">{ctx.slot('leading')}</div>}
              <div
                class="vl-cmb-inline-title-wrap"
                style={{ opacity: Number((1 - Math.min(1, progress * 1.4)).toFixed(3)) }}
              >
                <span class="vl-cmb-inline-title">{title}</span>
              </div>
              {hasTrailing && <div class="vl-cmb-trailing">{ctx.slot('trailing')}</div>}
            </div>

            {progress > 0.02 && (
              <div
                class="vl-cmb-hero"
                style={{
                  opacity: Number(Math.max(0, (progress - 0.15) / 0.85).toFixed(3)),
                  transform: `translate3d(0, ${((1 - progress) * -10).toFixed(1)}px, 0)`,
                }}
              >
                <div class="vl-cmb-hero-title">{title}</div>
                {subtitle && <div class="vl-cmb-hero-sub">{subtitle}</div>}
              </div>
            )}
          </div>

          {hasBottom && <div class="vl-cmb-bottom">{ctx.slot('bottom')}</div>}
        </header>
      )
    }
  },
})

// ─── VlTitleToggleButton ─────────────────────────────────────────────
export interface VlTitleToggleButtonProps {
  icon?: IconName
  active?: boolean
  circular?: boolean
  tone?: 'primary' | 'secondary' | 'neutral'
  size?: 'sm' | 'md' | 'lg'
  title?: string
  onClick?: (e: MouseEvent) => void
  className?: string
}

export const VlTitleToggleButton = defineVlComponent<VlTitleToggleButtonProps>({
  name: 'VlTitleToggleButton',
  props: {
    icon: VlProp.def<IconName>('panel-left'),
    active: false,
    circular: true,
    tone: VlProp.def<'primary' | 'secondary' | 'neutral'>('primary'),
    size: VlProp.def<'sm' | 'md' | 'lg'>('md'),
    title: VlProp.optional<string>(),
  },
  emits: ['click'],
  setup(ctx) {
    return () => {
      const {
        icon = 'panel-left',
        active,
        circular = true,
        tone = 'primary',
        size = 'md',
        title,
      } = ctx.props
      return (
        <VlIconButton
          icon={icon}
          active={active}
          circular={circular}
          tone={tone}
          size={size}
          title={title}
          ariaLabel={title}
          onClick={(e: MouseEvent) => ctx.emit('click', e)}
        />
      )
    }
  },
})
