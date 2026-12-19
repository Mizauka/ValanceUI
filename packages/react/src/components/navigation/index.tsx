import '../../styles/navigation.css'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlIconButton } from '../primitives'
import { useNavScrubGesture } from '../../hooks/useNavScrubGesture'
import { useLocale } from '../../hooks/useLocale'
import type { ExpandableHeaderController } from '../../hooks/useExpandableHeader'
import { VlScrollArea } from '../layout'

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
  /** Alias for `brandName` */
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
  headerController?: ExpandableHeaderController
  left?: ReactNode
  leading?: ReactNode
  center?: ReactNode
  right?: ReactNode
  trailing?: ReactNode
  onToggleLeft?: () => void
  onToggleRight?: () => void
  className?: string
  style?: CSSProperties
}

export function VlTitleBar({
  mode = 'desktop',
  brandName,
  title,
  brandTag,
  centerText,
  centerActive = false,
  showLeftToggle = true,
  showRightToggle = true,
  leftActive = false,
  rightActive = false,
  leftTitle,
  rightTitle,
  rightIcon,
  showScrollDivider = false,
  rightPadding,
  transparent = false,
  headerController,
  left,
  leading,
  center,
  right,
  trailing,
  onToggleLeft,
  onToggleRight,
  className = '',
  style,
}: VlTitleBarProps) {
  const { messages } = useLocale()
  const resolvedBrand = brandName ?? title ?? 'VALENCE'
  const leftSlot = left ?? leading
  const rightSlot = right ?? trailing

  return (
    <header
      className={`vl-titlebar shape-rect mode-${mode}${transparent ? ' is-transparent' : ''}${showScrollDivider && headerController?.scrolled ? ' show-scroll-divider' : ''} ${className}`.trim()}
      style={{ ...(rightPadding ? { paddingRight: rightPadding } : {}), ...style }}
    >
      <div className="vl-tb-left">
        {leftSlot !== undefined ? (
          leftSlot
        ) : mode === 'mobile' ? (
          showLeftToggle && (
            <button
              type="button"
              className={`vl-panel-toggle is-mobile-circle${leftActive ? ' active' : ''}`}
              title={leftTitle ?? messages.nav.titleBarLeftTitle}
              onClick={onToggleLeft}
            >
              <VlIcon name="panel-left" size={16} />
            </button>
          )
        ) : (
          <div className="vl-brand-mark">
            <span className="vl-brand-dot shape-circle" />
            <span className="vl-brand-name">{resolvedBrand}</span>
            {brandTag && mode === 'desktop' && (
              <span className="vl-brand-tag shape-pill">{brandTag}</span>
            )}
          </div>
        )}
      </div>

      <div className="vl-tb-center">
        {center !== undefined
          ? center
          : centerText && (
              <div className="vl-center-pill shape-pill">
                <span className={`vl-center-dot shape-circle${centerActive ? ' active' : ''}`} />
                <span className="vl-center-text">{centerText}</span>
              </div>
            )}
      </div>

      <div className="vl-tb-right">
        {rightSlot !== undefined ? (
          rightSlot
        ) : (
          <>
            {mode !== 'mobile' && showLeftToggle && (
              <button
                type="button"
                className={`vl-panel-toggle${leftActive ? ' active' : ''}`}
                title={leftTitle ?? messages.nav.titleBarLeftTitle}
                onClick={onToggleLeft}
              >
                <VlIcon name="panel-left" size={15} />
              </button>
            )}
            {showRightToggle && (
              <button
                type="button"
                className={`vl-panel-toggle secondary${rightActive ? ' active' : ''}`}
                title={rightTitle ?? messages.nav.titleBarRightTitle}
                onClick={onToggleRight}
              >
                <VlIcon name={rightIcon ?? (mode === 'mobile' ? 'comment' : 'panel-right')} size={15} />
              </button>
            )}
          </>
        )}
      </div>
    </header>
  )
}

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
  style?: CSSProperties
}

const BOX_PX_MAP = { xs: 20, sm: 28, md: 32, lg: 36 } as const

export function VlWindowControls({
  maximized = false,
  size = 'sm',
  spacing = 6,
  fillHeight = false,
  edgeInsetLeft = 0,
  edgeInsetRight = 0,
  minimizeTooltip,
  maximizeTooltip,
  restoreTooltip,
  closeTooltip,
  onMinimize,
  onMaximize,
  onToggleMaximize,
  onClose,
  className = '',
  style,
}: VlWindowControlsProps) {
  const { messages } = useLocale()
  const hostRef = useRef<HTMLDivElement | null>(null)
  const [hostHeight, setHostHeight] = useState(0)

  const expandHits = fillHeight || edgeInsetLeft > 0 || edgeInsetRight > 0

  useEffect(() => {
    const el = hostRef.current
    if (!el) return
    const measure = () => setHostHeight(el.clientHeight)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const verticalPad = fillHeight && hostHeight > 0 ? Math.max(0, (hostHeight - BOX_PX_MAP[size]) / 2) : 0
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
      className={`vl-window-controls${fillHeight ? ' fill-height' : ''} ${className}`.trim()}
      style={{ ...(!expandHits ? { gap: `${spacing}px` } : {}), ...style }}
    >
      <VlIconButton
        icon="window-minimize"
        size={size}
        tone="primary"
        morphOnHover
        surface="transparent"
        hitPadding={minHitPad}
        title={minLabel}
        aria-label={minLabel}
        onClick={onMinimize}
      />
      <VlIconButton
        icon={maximized ? 'window-restore' : 'window-maximize'}
        size={size}
        tone="primary"
        morphOnHover
        surface="transparent"
        hitPadding={maxHitPad}
        title={maxLabel}
        aria-label={maxLabel}
        onClick={onToggleMaximize ?? onMaximize}
      />
      <VlIconButton
        icon="close"
        size={size}
        tone="danger"
        morphOnHover
        surface="transparent"
        hitPadding={closeHitPad}
        title={closeLabel}
        aria-label={closeLabel}
        onClick={onClose}
      />
    </div>
  )
}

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
  actions?: ReactNode
  onSelect?: (id: string) => void
  onClose?: (id: string) => void
  className?: string
  style?: CSSProperties
}

export function VlTabBar({
  tabs,
  activeId,
  emptyText,
  ariaLabel,
  actionsRightPadding,
  actions,
  onSelect,
  onClose,
  className = '',
  style,
}: VlTabBarProps) {
  const { messages } = useLocale()
  const tabElsRef = useRef(new Map<string, HTMLElement>())
  const [barState, setBarState] = useState({ left: 0, width: 0, secondary: false, visible: false })

  const measureBar = useCallback(() => {
    const activeTab = tabs.find((t) => t.id === activeId)
    const el = activeTab ? tabElsRef.current.get(activeTab.id) : null
    if (!el || el.offsetWidth <= 0) {
      setBarState((prev) => (prev.visible ? { ...prev, visible: false } : prev))
      return
    }
    setBarState({
      left: el.offsetLeft,
      width: el.offsetWidth,
      secondary: activeTab?.tone === 'secondary',
      visible: true,
    })
  }, [activeId, tabs])

  useLayoutEffect(() => {
    measureBar()
  }, [measureBar])

  return (
    <div
      className={`vl-tabbar-wrap shape-rect ${className}`.trim()}
      style={style}
      role="tablist"
      aria-label={ariaLabel ?? messages.nav.tabBarAria}
    >
      <VlScrollArea className="vl-tabs-scroll" orientation="horizontal" wheelHorizontal>
        <div className="vl-tabs-row">
          {barState.visible && (
            <span
              className={`vl-tab-shared-accent shape-rect${barState.secondary ? ' secondary' : ''}`}
              style={{
                width: `${barState.width}px`,
                transform: `translate3d(${barState.left}px, 0, 0)`,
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
                ref={(el) => {
                  if (el) tabElsRef.current.set(tab.id, el)
                  else tabElsRef.current.delete(tab.id)
                }}
                className={`vl-tab-item shape-rect${isActive ? ' active' : ''}${isSec ? ' secondary' : ''}`}
                role="tab"
                aria-selected={isActive}
                title={tab.title}
                onClick={() => onSelect?.(tab.id)}
                onAuxClick={(e) => {
                  if (e.button === 1 && !tab.pinned) {
                    e.preventDefault()
                    onClose?.(tab.id)
                  }
                }}
              >
                <span className="vl-tab-top-accent shape-rect" />
                {tab.icon && (
                  <span
                    className={`vl-tab-icon${isSec ? ' secondary' : ''}${isActive ? ' activeCircle' : ''}`}
                  >
                    <VlIcon name={tab.icon} size={12} />
                  </span>
                )}
                {tab.subtitle && <span className="vl-tab-sub">{tab.subtitle}</span>}
                <span className="vl-tab-title">{tab.title}</span>
                {!tab.pinned && (
                  <button
                    type="button"
                    className="vl-tab-close shape-circle"
                    title={messages.nav.closeTabTitle}
                    aria-label={messages.nav.closeTabTitle}
                    onClick={(e) => {
                      e.stopPropagation()
                      onClose?.(tab.id)
                    }}
                  >
                    <VlIcon name="close" size={10} />
                  </button>
                )}
              </div>
            )
          })}

          {tabs.length === 0 && (
            <div className="vl-tab-placeholder">{emptyText ?? messages.nav.tabBarEmpty}</div>
          )}
        </div>
      </VlScrollArea>

      {actions && (
        <div
          className="vl-tab-actions"
          style={actionsRightPadding ? { paddingRight: actionsRightPadding } : undefined}
        >
          {actions}
        </div>
      )}
    </div>
  )
}

// ─── VlTabs ──────────────────────────────────────────────────────────
export interface TabOption<V extends string = string> {
  value: V
  label: string
  icon?: IconName
  badge?: string | number
}

export interface VlTabsProps<T extends string = string> {
  value: T
  items: TabOption<T>[]
  onChange?: (value: T) => void
  tone?: 'primary' | 'secondary'
  ariaLabel?: string
  extra?: ReactNode
  className?: string
  style?: CSSProperties
}

export function VlTabs<T extends string = string>({
  value,
  items,
  onChange,
  tone = 'secondary',
  ariaLabel,
  extra,
  className = '',
  style,
}: VlTabsProps<T>) {
  const { messages } = useLocale()
  const trackRef = useRef<HTMLDivElement | null>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [barX, setBarX] = useState(0)
  const [barW, setBarW] = useState(0)
  const [ready, setReady] = useState(false)
  const [animated, setAnimated] = useState(false)
  const readyRef = useRef(false)

  const measureBar = useCallback(
    (enableAnim: boolean) => {
      const idx = items.findIndex((i) => i.value === value)
      const el = tabRefs.current[idx] ?? null
      if (!el) return
      if (enableAnim && readyRef.current) setAnimated(true)
      setBarX(el.offsetLeft)
      setBarW(el.offsetWidth)
      if (!readyRef.current) {
        readyRef.current = true
        setReady(true)
      }
    },
    [items, value],
  )

  const scrub = useNavScrubGesture({
    axis: 'x',
    getContainer: () => trackRef.current,
    getItems: () => tabRefs.current,
    getActiveIndex: () => items.findIndex((i) => i.value === value),
    maxOvershoot: 8,
    onCommit: (idx) => {
      const item = items[idx]
      if (!item || item.value === value) return
      const el = tabRefs.current[idx] ?? null
      if (el) {
        setBarX(el.offsetLeft)
        setBarW(el.offsetWidth)
      }
      setAnimated(true)
      onChange?.(item.value)
    },
  })

  useLayoutEffect(() => {
    measureBar(true)
  }, [value, measureBar])

  useEffect(() => {
    let raf = 0
    measureBar(false)
    if (typeof requestAnimationFrame !== 'undefined') {
      raf = requestAnimationFrame(() => {
        measureBar(false)
        if (readyRef.current) setAnimated(true)
      })
    } else if (readyRef.current) {
      setAnimated(true)
    }
    const track = trackRef.current
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined' && track) {
      ro = new ResizeObserver(() => measureBar(false))
      ro.observe(track)
    }
    return () => {
      if (raf) cancelAnimationFrame(raf)
      ro?.disconnect()
    }
  }, [items, measureBar])

  const displayValue =
    scrub.dragging || (scrub.pressed && scrub.pressTargetPos !== null)
      ? scrub.coveredIndex !== null
        ? (items[scrub.coveredIndex]?.value ?? null)
        : null
      : value

  const resolvedX =
    scrub.dragging && scrub.dragStartPos !== null
      ? scrub.dragStartPos
      : scrub.pressed && scrub.pressTargetPos !== null
        ? scrub.pressTargetPos
        : barX

  const resolvedW =
    scrub.dragging && scrub.dragSize !== null
      ? scrub.dragSize
      : scrub.pressed && scrub.pressTargetSize !== null
        ? scrub.pressTargetSize
        : barW

  const indAnimated = (animated || (scrub.pressed && scrub.pressTargetPos !== null)) && !scrub.dragging

  return (
    <div
      className={`vl-tabs-bar shape-rect ${className}`.trim()}
      style={style}
      role="tablist"
      aria-label={ariaLabel ?? messages.nav.tabsAria}
    >
      <div
        ref={trackRef}
        className={`vl-tabs-items${scrub.pressed ? ' pressed' : ''}${scrub.dragging ? ' dragging' : ''}`}
      >
        <span
          className={`vl-tabs-indicator t-${tone}${indAnimated ? ' animated' : ''}${scrub.pressed ? ' pressed' : ''}${scrub.dragging ? ' dragging' : ''}`}
          style={{
            width: `${resolvedW}px`,
            transform: `translate3d(${resolvedX}px, 0, 0)`,
            display: ready && barW > 0 ? undefined : 'none',
          }}
          aria-hidden="true"
        />

        {items.map((item, idx) => (
          <button
            key={item.value}
            ref={(el) => {
              tabRefs.current[idx] = el
            }}
            type="button"
            role="tab"
            className={`vl-header-tab shape-rect t-${tone}${displayValue === item.value ? ' active' : ''}`}
            aria-selected={value === item.value}
            onPointerDown={(e) => scrub.onPointerDown(e, idx)}
            onClick={() => {
              if (scrub.consumeSuppressedClick()) return
              if (item.value === value) return
              setAnimated(true)
              onChange?.(item.value)
            }}
          >
            {item.icon && <VlIcon name={item.icon} size={13} />}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span className="vl-tab-count shape-pill">{item.badge}</span>
            )}
          </button>
        ))}
      </div>

      {extra && <div className="vl-tabs-extra">{extra}</div>}
    </div>
  )
}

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
  badge?: ReactNode
  trailing?: ReactNode
  onNavigate?: (item: BreadcrumbItem, index: number) => void
  className?: string
  style?: CSSProperties
}

export function VlBreadcrumb({
  items,
  separator = '/',
  badge,
  trailing,
  onNavigate,
  className = '',
  style,
}: VlBreadcrumbProps) {
  const { messages } = useLocale()
  return (
    <div className={`vl-breadcrumb-bar shape-rect ${className}`.trim()} style={style}>
      <nav className="vl-breadcrumbs" aria-label={messages.nav.breadcrumbsAria}>
        {items.map((item, idx) => {
          const isLink = Boolean((item.to || item.href) && !item.active)
          const isLast = item.active || idx === items.length - 1
          return (
            <span
              key={`${item.label}-${idx}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}
            >
              {idx > 0 && <span className="vl-crumb-sep">{separator}</span>}
              {isLink ? (
                <button
                  type="button"
                  className="vl-crumb-link"
                  onClick={() => onNavigate?.(item, idx)}
                >
                  {item.label}
                </button>
              ) : (
                <span className={`vl-crumb-text${isLast ? ' active' : ''}`}>{item.label}</span>
              )}
            </span>
          )
        })}
        {badge}
      </nav>
      {trailing && <div className="vl-breadcrumb-trailing">{trailing}</div>}
    </div>
  )
}

// ─── VlPagination ────────────────────────────────────────────────────
export interface VlPaginationProps {
  page: number
  totalPages?: number
  total?: number
  pageSize?: number
  maxVisible?: number
  onChange?: (page: number) => void
  onPageChange?: (page: number) => void
  className?: string
  style?: CSSProperties
}

export function VlPagination({
  page,
  totalPages,
  total,
  pageSize = 10,
  maxVisible = 7,
  onChange,
  onPageChange,
  className = '',
  style,
}: VlPaginationProps) {
  const { messages } = useLocale()
  const resolvedTotal = Math.max(
    1,
    totalPages ?? (total !== undefined ? Math.ceil(total / Math.max(1, pageSize)) : 1),
  )

  const pages = useMemo<(number | 'ellipsis')[]>(() => {
    if (resolvedTotal <= maxVisible) {
      return Array.from({ length: resolvedTotal }, (_, i) => i + 1)
    }
    const curr = Math.max(1, Math.min(resolvedTotal, page))
    const list: (number | 'ellipsis')[] = [1]
    const start = Math.max(2, curr - 1)
    const end = Math.min(resolvedTotal - 1, curr + 1)
    if (start > 2) list.push('ellipsis')
    for (let i = start; i <= end; i++) list.push(i)
    if (end < resolvedTotal - 1) list.push('ellipsis')
    list.push(resolvedTotal)
    return list
  }, [resolvedTotal, maxVisible, page])

  const go = (p: number) => {
    const clamped = Math.max(1, Math.min(resolvedTotal, p))
    if (clamped !== page) {
      onChange?.(clamped)
      onPageChange?.(clamped)
    }
  }

  return (
    <nav
      className={`vl-pagination ${className}`.trim()}
      style={style}
      aria-label={messages.nav.paginationAria}
    >
      <button
        type="button"
        className="vl-page-nav shape-pill"
        disabled={page <= 1}
        onClick={() => go(page - 1)}
      >
        <VlIcon name="chevron-left" size={13} />
        <span>{messages.nav.prevPage}</span>
      </button>

      <div className="vl-page-nums">
        {pages.map((item, idx) =>
          item === 'ellipsis' ? (
            <span key={`e-${idx}`} className="vl-page-ellipsis">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              className={`vl-page-num${item === page ? ' active' : ''}`}
              aria-current={item === page ? 'page' : undefined}
              onClick={() => go(item)}
            >
              {item}
            </button>
          ),
        )}
      </div>

      <button
        type="button"
        className="vl-page-nav shape-pill"
        disabled={page >= resolvedTotal}
        onClick={() => go(page + 1)}
      >
        <span>{messages.nav.nextPage}</span>
        <VlIcon name="chevron-right" size={13} />
      </button>
    </nav>
  )
}

// ─── VlStatusBar ─────────────────────────────────────────────────────
export interface VlStatusBarProps {
  brand?: string
  brandTone?: 'primary' | 'secondary'
  left?: ReactNode
  right?: ReactNode
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function VlStatusBar({
  brand = 'VALENCE',
  brandTone = 'primary',
  left,
  right,
  children,
  className = '',
  style,
}: VlStatusBarProps) {
  return (
    <footer className={`vl-statusbar shape-rect ${className}`.trim()} style={style}>
      <div className="vl-status-left">
        {brand && <span className={`vl-status-brand shape-rect t-${brandTone}`}>{brand}</span>}
        {left}
        {children}
      </div>
      <div className="vl-status-right">{right}</div>
    </footer>
  )
}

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
  direction?: 'horizontal' | 'vertical'
  tone?: 'primary' | 'secondary'
  clickable?: boolean
  onChange?: (idx: number) => void
  className?: string
  style?: CSSProperties
}

export function VlSteps({
  items,
  current = 0,
  direction = 'horizontal',
  tone = 'primary',
  clickable = false,
  onChange,
  className = '',
  style,
}: VlStepsProps) {
  const resolveStatus = (item: StepItem, idx: number): 'wait' | 'process' | 'finish' | 'error' => {
    if (item.status) return item.status
    if (idx < current) return 'finish'
    if (idx === current) return 'process'
    return 'wait'
  }

  return (
    <ol className={`vl-steps dir-${direction} t-${tone} ${className}`.trim()} style={style}>
      {items.map((item, idx) => {
        const st = resolveStatus(item, idx)
        return (
          <li
            key={String(item.id)}
            className={`vl-step st-${st}${clickable ? ' clickable' : ''}`}
            onClick={() => clickable && onChange?.(idx)}
          >
            <div className="vl-step-head">
              <span className={`vl-step-node${st === 'process' ? ' is-process' : ''}`}>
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
              {idx < items.length - 1 && <span className="vl-step-rail" aria-hidden="true" />}
            </div>

            <div className="vl-step-body">
              <strong className="vl-step-title">{item.title}</strong>
              {item.description && <p className="vl-step-desc">{item.description}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

// ─── VlBackTop ───────────────────────────────────────────────────────
export interface VlBackTopProps {
  target?: HTMLElement | null
  threshold?: number
  tone?: 'primary' | 'secondary'
  bottomOffset?: number
  className?: string
}

export function VlBackTop({
  target = null,
  threshold = 240,
  tone = 'primary',
  bottomOffset = 24,
  className = '',
}: VlBackTopProps) {
  const { messages } = useLocale()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const getScrollTop = () => {
      if (target) return target.scrollTop
      if (typeof window !== 'undefined') {
        return window.scrollY || document.documentElement.scrollTop || 0
      }
      return 0
    }
    const update = () => setVisible(getScrollTop() >= threshold)
    const el: EventTarget | null = target ?? (typeof window !== 'undefined' ? window : null)
    el?.addEventListener('scroll', update, { passive: true } as AddEventListenerOptions)
    update()
    return () => el?.removeEventListener('scroll', update)
  }, [target, threshold])

  if (!visible) return null

  return (
    <button
      type="button"
      className={`vl-back-top t-${tone} ${className}`.trim()}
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

// ─── VlBlurredEdgeScrim ──────────────────────────────────────────────
export function VlBlurredEdgeScrim({
  edge = 'top',
  height = 28,
  color = 'var(--bg-base)',
  className = '',
}: {
  edge?: 'top' | 'bottom'
  height?: number
  color?: string
  className?: string
}) {
  return (
    <div
      className={`vl-edge-scrim edge-${edge} ${className}`.trim()}
      style={{ height: `${height}px`, ['--vl-scrim-color' as string]: color }}
      aria-hidden="true"
    />
  )
}

// ─── VlCollapsibleMobileBar ──────────────────────────────────────────
export function VlCollapsibleMobileBar({
  title,
  subtitle,
  controller,
  showScrollDivider = true,
  backgroundColor,
  collapsedHeight = 56,
  expandedHeight = 98,
  leading,
  trailing,
  bottom,
  className = '',
}: {
  title: string
  subtitle?: string
  controller?: ExpandableHeaderController
  showScrollDivider?: boolean
  backgroundColor?: string
  collapsedHeight?: number
  expandedHeight?: number
  leading?: ReactNode
  trailing?: ReactNode
  bottom?: ReactNode
  className?: string
}) {
  const progress = controller?.progress ?? 0
  const isScrolled = controller?.scrolled ?? false
  const barHeight = collapsedHeight + (expandedHeight - collapsedHeight) * progress

  return (
    <header
      className={`vl-collapsible-bar shape-rect${showScrollDivider && isScrolled && progress < 0.1 ? ' show-divider' : ''}${!leading ? ' no-leading' : ''} ${className}`.trim()}
      style={backgroundColor ? { backgroundColor } : undefined}
    >
      <div className="vl-cmb-main" style={{ height: `${barHeight.toFixed(1)}px` }}>
        <div className="vl-cmb-top-row" style={{ height: `${collapsedHeight}px` }}>
          {leading && <div className="vl-cmb-leading">{leading}</div>}
          <div
            className="vl-cmb-inline-title-wrap"
            style={{ opacity: Number((1 - Math.min(1, progress * 1.4)).toFixed(3)) }}
          >
            <span className="vl-cmb-inline-title">{title}</span>
          </div>
          {trailing && <div className="vl-cmb-trailing">{trailing}</div>}
        </div>

        {progress > 0.02 && (
          <div
            className="vl-cmb-hero"
            style={{
              opacity: Number(Math.max(0, (progress - 0.15) / 0.85).toFixed(3)),
              transform: `translate3d(0, ${((1 - progress) * -10).toFixed(1)}px, 0)`,
            }}
          >
            <div className="vl-cmb-hero-title">{title}</div>
            {subtitle && <div className="vl-cmb-hero-sub">{subtitle}</div>}
          </div>
        )}
      </div>

      {bottom && <div className="vl-cmb-bottom">{bottom}</div>}
    </header>
  )
}

// ─── VlTitleToggleButton ─────────────────────────────────────────────
export function VlTitleToggleButton({
  icon = 'panel-left',
  active = false,
  circular = true,
  tone = 'primary',
  size = 'md',
  title,
  onClick,
}: {
  icon?: IconName
  active?: boolean
  circular?: boolean
  tone?: 'primary' | 'secondary' | 'neutral'
  size?: 'sm' | 'md' | 'lg'
  title?: string
  onClick?: (e: ReactMouseEvent<HTMLButtonElement>) => void
}) {
  return (
    <VlIconButton
      icon={icon}
      active={active}
      circular={circular}
      tone={tone}
      size={size}
      title={title}
      aria-label={title}
      onClick={onClick}
    />
  )
}
