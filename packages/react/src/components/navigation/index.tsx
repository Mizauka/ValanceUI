import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlIconButton } from '../primitives'
import { useDockStyle, type VlDockStyle } from '../overlays/vlDockSheetMetrics'
import { vlRubberBand } from '../../styles/vlSpring'

// ─── VlTitleBar & VlWindowControls ───────────────────────────────────
export interface VlTitleBarProps {
  title?: string
  leading?: ReactNode
  center?: ReactNode
  trailing?: ReactNode
  className?: string
  style?: CSSProperties
}

export function VlTitleBar({ title, leading, center, trailing, className = '', style }: VlTitleBarProps) {
  return (
    <header className={`vl-titlebar ${className}`.trim()} style={style}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        {leading}
        {title && (
          <span style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: '0.1em', whiteSpace: 'nowrap' }}>
            {title}
          </span>
        )}
      </div>
      {center && <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{center}</div>}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>{trailing}</div>
    </header>
  )
}

export interface VlWindowControlsProps {
  maximized?: boolean
  onMinimize?: () => void
  onMaximize?: () => void
  onClose?: () => void
  className?: string
}

export function VlWindowControls({
  maximized = false,
  onMinimize,
  onMaximize,
  onClose,
  className = '',
}: VlWindowControlsProps) {
  return (
    <div className={className} style={{ display: 'inline-flex', alignItems: 'stretch', height: '100%' }}>
      <button
        type="button"
        aria-label="Minimize"
        onClick={onMinimize}
        className="vl-icon-btn s-sm sh-rect"
        style={{ width: 40, height: '100%' }}
      >
        <VlIcon name="window-minimize" size={14} />
      </button>
      <button
        type="button"
        aria-label={maximized ? 'Restore' : 'Maximize'}
        onClick={onMaximize}
        className="vl-icon-btn s-sm sh-rect"
        style={{ width: 40, height: '100%' }}
      >
        <VlIcon name={maximized ? 'window-restore' : 'window-maximize'} size={14} />
      </button>
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="vl-icon-btn s-sm sh-rect"
        style={{ width: 40, height: '100%' }}
      >
        <VlIcon name="close" size={14} />
      </button>
    </div>
  )
}

// ─── VlActivityBar ───────────────────────────────────────────────────
export type ActivityBarGroupAlign = 'top' | 'center' | 'bottom'

export interface ActivityBarItem {
  id: string
  label: string
  icon: IconName
  badge?: string | number
}

export interface ActivityBarGroup {
  id: string
  align?: ActivityBarGroupAlign
  items: ActivityBarItem[]
}

export interface VlActivityBarProps {
  activeId?: string
  items?: ActivityBarItem[]
  groups?: ActivityBarGroup[]
  onSelect?: (id: string) => void
  footer?: ReactNode
  className?: string
}

export function VlActivityBar({
  activeId,
  items,
  groups,
  onSelect,
  footer,
  className = '',
}: VlActivityBarProps) {
  const resolvedGroups: ActivityBarGroup[] = groups ?? [{ id: 'main', align: 'top', items: items ?? [] }]
  const topGroups = resolvedGroups.filter((g) => (g.align ?? 'top') === 'top')
  const centerGroups = resolvedGroups.filter((g) => g.align === 'center')
  const bottomGroups = resolvedGroups.filter((g) => g.align === 'bottom')

  const renderBtn = (item: ActivityBarItem) => {
    const active = item.id === activeId
    return (
      <button
        key={item.id}
        type="button"
        title={item.label}
        aria-label={item.label}
        aria-pressed={active}
        className={`vl-activity-btn${active ? ' is-active' : ''}`}
        onClick={() => onSelect?.(item.id)}
      >
        <VlIcon name={item.icon} size={18} />
        {item.badge !== undefined && <span className="vl-activity-badge">{item.badge}</span>}
      </button>
    )
  }

  return (
    <aside className={`vl-activity-bar ${className}`.trim()}>
      <div className="vl-activity-group">{topGroups.flatMap((g) => g.items.map(renderBtn))}</div>
      {centerGroups.length > 0 && (
        <div className="vl-activity-group" style={{ marginTop: 'auto', marginBottom: 'auto' }}>
          {centerGroups.flatMap((g) => g.items.map(renderBtn))}
        </div>
      )}
      <div className="vl-activity-group" style={{ marginTop: 'auto' }}>
        {bottomGroups.flatMap((g) => g.items.map(renderBtn))}
        {footer}
      </div>
    </aside>
  )
}

// ─── VlSideNav ───────────────────────────────────────────────────────
export interface SideNavItem {
  id: string
  label: string
  icon?: IconName
  badge?: string | number
  openDot?: boolean
  tone?: 'primary' | 'secondary'
}

export interface SideNavGroup {
  id: string
  label: string
  defaultOpen?: boolean
  collapsible?: boolean
  items: SideNavItem[]
}

export interface VlSideNavProps {
  groups: SideNavGroup[]
  activeId?: string
  onSelect?: (id: string) => void
  header?: ReactNode
  footer?: ReactNode
  className?: string
}

export function VlSideNav({ groups, activeId, onSelect, header, footer, className = '' }: VlSideNavProps) {
  const [collapsedMap, setCollapsedMap] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {}
    for (const g of groups) {
      if (g.defaultOpen === false) init[g.id] = true
    }
    return init
  })

  return (
    <nav className={`vl-sidenav ${className}`.trim()}>
      {header}
      {groups.map((group) => {
        const collapsible = group.collapsible !== false
        const isCollapsed = Boolean(collapsedMap[group.id])
        return (
          <div key={group.id} className="vl-sidenav-group">
            <button
              type="button"
              className="vl-sidenav-group-head"
              aria-expanded={!isCollapsed}
              onClick={() =>
                collapsible &&
                setCollapsedMap((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
              }
            >
              {collapsible && (
                <VlIcon name={isCollapsed ? 'chevron-right' : 'chevron-down'} size={12} />
              )}
              <span>{group.label}</span>
              <span className="vl-sidenav-group-count">{group.items.length}</span>
            </button>

            {!isCollapsed && (
              <div className="vl-sidenav-items">
                {group.items.map((item) => {
                  const active = item.id === activeId
                  const tone = item.tone ?? 'primary'
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      className={`vl-sidenav-item t-${tone}${active ? ' is-active' : ''}`}
                      onClick={() => onSelect?.(item.id)}
                    >
                      <span className="vl-sidenav-item-main">
                        {item.icon && <VlIcon name={item.icon} size={14} />}
                        <span className="vl-sidenav-item-label">{item.label}</span>
                      </span>
                      <span className="vl-sidenav-item-trail">
                        {item.openDot && <span className="vl-sidenav-dot" />}
                        {item.badge !== undefined && (
                          <span className="vl-sidenav-badge">{item.badge}</span>
                        )}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}
      {footer}
    </nav>
  )
}

// ─── VlNavRail (Vertical Scrubbable Pill Rail) ───────────────────────
export interface NavRailItem {
  id: string
  label: string
  icon: IconName
  badge?: string | number
}

export interface VlNavRailProps {
  items: NavRailItem[]
  activeId?: string
  onSelect?: (id: string) => void
  showLabels?: boolean
  footer?: ReactNode
  className?: string
}

export function VlNavRail({
  items,
  activeId,
  onSelect,
  showLabels = false,
  footer,
  className = '',
}: VlNavRailProps) {
  const listRef = useRef<HTMLDivElement | null>(null)
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])
  const [pill, setPill] = useState<{ y: number; h: number; ready: boolean }>({ y: 0, h: 0, ready: false })
  const [scrubY, setScrubY] = useState<number | null>(null)
  const [coveredIdx, setCoveredIdx] = useState<number | null>(null)
  const dragRef = useRef<{ pointerId: number; startY: number; originY: number; h: number; moved: boolean } | null>(null)

  const measure = useCallback(() => {
    const idx = items.findIndex((i) => i.id === activeId)
    const btn = itemRefs.current[idx]
    if (!btn) return
    setPill({ y: btn.offsetTop, h: btn.offsetHeight, ready: true })
  }, [activeId, items])

  useLayoutEffect(() => {
    measure()
  }, [measure])

  const resolveCovered = (cy: number) => {
    let best = 0
    let bestDist = Infinity
    for (let i = 0; i < items.length; i++) {
      const btn = itemRefs.current[i]
      if (!btn) continue
      const c = btn.offsetTop + btn.offsetHeight / 2
      const d = Math.abs(cy - c)
      if (d < bestDist) {
        bestDist = d
        best = i
      }
    }
    return best
  }

  const onDown = (e: ReactPointerEvent<HTMLButtonElement>, idx: number) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const btn = itemRefs.current[idx]
    if (!btn) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    dragRef.current = { pointerId: e.pointerId, startY: e.clientY, originY: btn.offsetTop, h: btn.offsetHeight, moved: false }
  }

  const onMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    const dy = e.clientY - d.startY
    if (!d.moved && Math.abs(dy) < 4) return
    d.moved = true
    const first = itemRefs.current[0]
    const last = itemRefs.current[items.length - 1]
    const minY = first ? first.offsetTop : 0
    const maxY = last ? last.offsetTop : minY
    const raw = d.originY + dy
    const clamped =
      raw < minY
        ? minY + vlRubberBand(raw - minY, 12, 0.5)
        : raw > maxY
          ? maxY + vlRubberBand(raw - maxY, 12, 0.5)
          : raw
    setScrubY(clamped)
    setCoveredIdx(resolveCovered(clamped + d.h / 2))
  }

  const finish = (e: ReactPointerEvent<HTMLButtonElement>, cancel: boolean) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    const moved = d.moved
    const target = coveredIdx
    dragRef.current = null
    setScrubY(null)
    setCoveredIdx(null)
    if (!cancel && moved && target !== null && items[target]) {
      onSelect?.(items[target]!.id)
    }
  }

  const activeDisplayId =
    scrubY !== null && coveredIdx !== null ? items[coveredIdx]?.id ?? activeId : activeId

  return (
    <nav
      className={`vl-nav-rail${showLabels ? ' has-labels' : ''} ${className}`.trim()}
      aria-label="Navigation rail"
      data-no-drawer-gesture=""
      data-no-header-drag=""
    >
      <div ref={listRef} className="vl-nav-rail-list">
        {pill.ready && pill.h > 0 && (
          <span
            className={`vl-nav-rail-pill${scrubY !== null ? ' is-dragging' : ''}`}
            style={{
              height: pill.h,
              transform: `translate3d(0, ${scrubY ?? pill.y}px, 0)`,
            }}
            aria-hidden="true"
          />
        )}
        {items.map((item, idx) => {
          const active = item.id === activeDisplayId
          return (
            <button
              key={item.id}
              ref={(el) => {
                itemRefs.current[idx] = el
              }}
              type="button"
              title={item.label}
              aria-label={item.label}
              aria-current={item.id === activeId ? 'page' : undefined}
              className={`vl-nav-rail-btn${active ? ' is-active' : ''}`}
              onPointerDown={(e) => onDown(e, idx)}
              onPointerMove={onMove}
              onPointerUp={(e) => finish(e, false)}
              onPointerCancel={(e) => finish(e, true)}
              onClick={() => onSelect?.(item.id)}
            >
              <VlIcon name={item.icon} size={18} />
              {showLabels && <span className="vl-nav-rail-label">{item.label}</span>}
            </button>
          )
        })}
      </div>
      {footer && <div style={{ marginTop: 'auto' }}>{footer}</div>}
    </nav>
  )
}

// ─── VlBottomDock (Floating Capsule & Flush Bar with Pointer Scrub) ──
export interface BottomDockItem {
  id: string
  label: string
  icon: IconName
  badge?: string | number
}

export interface VlBottomDockProps {
  items: BottomDockItem[]
  activeId: string
  onSelect?: (id: string) => void
  dockStyle?: VlDockStyle
  className?: string
}

export function VlBottomDock({
  items,
  activeId,
  onSelect,
  dockStyle,
  className = '',
}: VlBottomDockProps) {
  const inherited = useDockStyle('floating')
  const mode = dockStyle ?? inherited

  const railRef = useRef<HTMLDivElement | null>(null)
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([])
  const [pill, setPill] = useState<{ x: number; w: number; ready: boolean }>({ x: 0, w: 0, ready: false })
  const [scrub, setScrub] = useState<{
    pressed: boolean
    dragging: boolean
    x: number | null
    w: number | null
    coveredIdx: number | null
    containerDx: number
  }>({ pressed: false, dragging: false, x: null, w: null, coveredIdx: null, containerDx: 0 })

  const dragRef = useRef<{
    pointerId: number
    startX: number
    originX: number
    w: number
    moved: boolean
  } | null>(null)

  const measure = useCallback(() => {
    const idx = Math.max(0, items.findIndex((i) => i.id === activeId))
    const btn = btnRefs.current[idx]
    if (!btn || btn.offsetWidth <= 0) return
    setPill({ x: btn.offsetLeft, w: btn.offsetWidth, ready: true })
  }, [activeId, items])

  useLayoutEffect(() => {
    measure()
  }, [measure, mode])

  useEffect(() => {
    if (!railRef.current || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => measure())
    ro.observe(railRef.current)
    return () => ro.disconnect()
  }, [measure])

  const resolveCovered = (cx: number) => {
    let best = 0
    let bestDist = Infinity
    for (let i = 0; i < items.length; i++) {
      const btn = btnRefs.current[i]
      if (!btn) continue
      const c = btn.offsetLeft + btn.offsetWidth / 2
      const d = Math.abs(cx - c)
      if (d < bestDist) {
        bestDist = d
        best = i
      }
    }
    return best
  }

  const onDown = (e: ReactPointerEvent<HTMLButtonElement>, idx: number) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const btn = btnRefs.current[idx]
    if (!btn) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      originX: btn.offsetLeft,
      w: btn.offsetWidth,
      moved: false,
    }
    setScrub({
      pressed: true,
      dragging: false,
      x: btn.offsetLeft,
      w: btn.offsetWidth,
      coveredIdx: idx,
      containerDx: 0,
    })
  }

  const onMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    const dx = e.clientX - d.startX
    if (!d.moved && Math.abs(dx) < 5) return
    d.moved = true

    const first = btnRefs.current[0]
    const last = btnRefs.current[items.length - 1]
    const minX = first ? first.offsetLeft : 0
    const maxX = last ? last.offsetLeft : minX
    const rawX = d.originX + dx
    let nextX = rawX
    let cDx = 0
    if (rawX < minX) {
      nextX = minX + vlRubberBand(rawX - minX, 14, 0.5)
      cDx = vlRubberBand(rawX - minX, 6, 0.45)
    } else if (rawX > maxX) {
      nextX = maxX + vlRubberBand(rawX - maxX, 14, 0.5)
      cDx = vlRubberBand(rawX - maxX, 6, 0.45)
    }
    const cov = resolveCovered(nextX + d.w / 2)
    const targetBtn = btnRefs.current[cov]
    setScrub({
      pressed: true,
      dragging: true,
      x: nextX,
      w: targetBtn ? targetBtn.offsetWidth : d.w,
      coveredIdx: cov,
      containerDx: cDx,
    })
  }

  const finish = (e: ReactPointerEvent<HTMLButtonElement>, cancel: boolean) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    const moved = d.moved
    const target = scrub.coveredIdx
    dragRef.current = null
    setScrub({ pressed: false, dragging: false, x: null, w: null, coveredIdx: null, containerDx: 0 })
    if (!cancel && moved && target !== null && items[target]) {
      onSelect?.(items[target]!.id)
    }
  }

  const activeIdx = Math.max(0, items.findIndex((i) => i.id === activeId))
  const count = Math.max(1, items.length)
  const displayId =
    scrub.dragging && scrub.coveredIdx !== null ? items[scrub.coveredIdx]?.id ?? activeId : activeId

  const pillStyle: CSSProperties =
    pill.ready && pill.w > 0
      ? {
          width: `${scrub.w ?? pill.w}px`,
          transform: `translate3d(${scrub.x ?? pill.x}px, 0, 0) scale(${scrub.pressed ? (mode === 'flush' ? 1.06 : 1.03) : 1})`,
          transition: scrub.dragging
            ? 'width 160ms var(--ease-decel)'
            : 'transform 260ms var(--ease-decel), width 240ms var(--ease-decel)',
        }
      : {
          left: `calc(${activeIdx} * (100% / ${count}))`,
          width: `calc(100% / ${count})`,
        }

  return (
    <nav
      aria-label="Bottom navigation"
      data-no-drawer-gesture=""
      data-no-header-drag=""
      className={`vl-bottom-dock is-${mode}${scrub.pressed ? ' is-pressed' : ''}${scrub.dragging ? ' is-dragging' : ''} ${className}`.trim()}
      style={
        scrub.containerDx !== 0
          ? { transform: `translate3d(${scrub.containerDx.toFixed(2)}px, 0, 0)` }
          : undefined
      }
    >
      <div ref={railRef} className="vl-bottom-dock-rail">
        <span className="vl-bottom-dock-pill" style={pillStyle} aria-hidden="true" />
        {items.map((item, idx) => {
          const active = item.id === displayId
          return (
            <button
              key={item.id}
              ref={(el) => {
                btnRefs.current[idx] = el
              }}
              type="button"
              aria-current={item.id === activeId ? 'page' : undefined}
              className={`vl-bottom-dock-btn${active ? ' is-active' : ''}`}
              onPointerDown={(e) => onDown(e, idx)}
              onPointerMove={onMove}
              onPointerUp={(e) => finish(e, false)}
              onPointerCancel={(e) => finish(e, true)}
              onClick={() => onSelect?.(item.id)}
            >
              <span className="vl-bottom-dock-icon">
                <VlIcon name={item.icon} size={18} />
                {item.badge !== undefined && <span className="vl-dock-badge">{item.badge}</span>}
              </span>
              <span className="vl-bottom-dock-label">{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

// ─── VlTabBar & VlTabs ───────────────────────────────────────────────
export interface TabBarItem {
  id: string
  title: string
  subtitle?: string
  icon?: IconName
  closable?: boolean
  pinned?: boolean
  tone?: 'primary' | 'secondary'
}

export interface VlTabBarProps {
  tabs: TabBarItem[]
  activeId?: string
  onSelect?: (id: string) => void
  onClose?: (id: string) => void
  trailing?: ReactNode
  className?: string
}

export function VlTabBar({
  tabs,
  activeId,
  onSelect,
  onClose,
  trailing,
  className = '',
}: VlTabBarProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null)
  return (
    <div className={`vl-tabbar ${className}`.trim()}>
      <div
        ref={scrollerRef}
        role="tablist"
        className="vl-tabbar-scroll"
        onWheel={(e) => {
          if (scrollerRef.current && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            scrollerRef.current.scrollLeft += e.deltaY
          }
        }}
      >
        {tabs.map((tab) => {
          const active = tab.id === activeId
          const tone = tab.tone ?? 'primary'
          const canClose = tab.closable && !tab.pinned
          return (
            <div
              key={tab.id}
              role="tab"
              aria-selected={active}
              tabIndex={0}
              className={`vl-tabbar-item t-${tone}${active ? ' is-active' : ''}${tab.pinned ? ' is-pinned' : ''}`}
              onClick={() => onSelect?.(tab.id)}
              onMouseDown={(e) => {
                if (e.button === 1 && canClose) {
                  e.preventDefault()
                  onClose?.(tab.id)
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelect?.(tab.id)
                }
              }}
            >
              {tab.icon && <VlIcon name={tab.icon} size={13} />}
              <span className="vl-tabbar-title">{tab.title}</span>
              {tab.subtitle && <span className="vl-tabbar-sub">{tab.subtitle}</span>}
              {canClose && (
                <button
                  type="button"
                  aria-label="Close tab"
                  className="vl-tabbar-close"
                  onClick={(e) => {
                    e.stopPropagation()
                    onClose?.(tab.id)
                  }}
                >
                  <VlIcon name="close" size={11} />
                </button>
              )}
            </div>
          )
        })}
      </div>
      {trailing && <div className="vl-tabbar-trailing">{trailing}</div>}
    </div>
  )
}

export interface TabOption<V extends string = string> {
  value: V
  label: string
  icon?: IconName
  badge?: string | number
}

export interface VlTabsProps<V extends string = string> {
  value: V
  options: TabOption<V>[]
  onChange?: (value: V) => void
  className?: string
}

export function VlTabs<V extends string = string>({
  value,
  options,
  onChange,
  className = '',
}: VlTabsProps<V>) {
  return (
    <div role="tablist" className={`vl-tabs ${className}`.trim()}>
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            className={`vl-tab-btn${active ? ' is-active' : ''}`}
            onClick={() => onChange?.(opt.value)}
          >
            {opt.icon && <VlIcon name={opt.icon} size={14} />}
            <span>{opt.label}</span>
            {opt.badge !== undefined && <span className="vl-tab-badge">{opt.badge}</span>}
          </button>
        )
      })}
    </div>
  )
}

// ─── VlBreadcrumb ────────────────────────────────────────────────────
export interface BreadcrumbItem {
  label: string
  icon?: IconName
  href?: string
  onClick?: () => void
}

export function VlBreadcrumb({ items, className = '' }: { items: BreadcrumbItem[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={`vl-breadcrumb ${className}`.trim()}>
      {items.map((item, idx) => (
        <span key={idx} className="vl-breadcrumb-seg">
          {idx > 0 && <VlIcon name="chevron-right" size={12} style={{ color: 'var(--text-muted)' }} />}
          {item.icon && <VlIcon name={item.icon} size={12} style={{ color: 'var(--text-muted)' }} />}
          {item.href ? (
            <a href={item.href} className="vl-breadcrumb-link">
              {item.label}
            </a>
          ) : (
            <span
              onClick={item.onClick}
              className={idx === items.length - 1 ? 'vl-breadcrumb-current' : 'vl-breadcrumb-link'}
              style={{ cursor: item.onClick ? 'pointer' : 'default' }}
            >
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  )
}

// ─── VlPagination ────────────────────────────────────────────────────
export interface VlPaginationProps {
  page: number
  totalPages: number
  onChange?: (page: number) => void
  className?: string
}

export function VlPagination({ page, totalPages, onChange, className = '' }: VlPaginationProps) {
  return (
    <div className={className} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <VlIconButton
        icon="chevron-left"
        size="sm"
        variant="outline"
        disabled={page <= 1}
        onClick={() => onChange?.(Math.max(1, page - 1))}
      />
      <span style={{ fontSize: 12.5, fontFamily: 'var(--font-mono)', padding: '0 6px' }}>
        {page} / {Math.max(1, totalPages)}
      </span>
      <VlIconButton
        icon="chevron-right"
        size="sm"
        variant="outline"
        disabled={page >= totalPages}
        onClick={() => onChange?.(Math.min(totalPages, page + 1))}
      />
    </div>
  )
}

// ─── VlStatusBar ─────────────────────────────────────────────────────
export interface VlStatusBarProps {
  left?: ReactNode
  right?: ReactNode
  className?: string
}

export function VlStatusBar({ left, right, className = '' }: VlStatusBarProps) {
  return (
    <footer className={`vl-statusbar ${className}`.trim()}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>{left}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>{right}</div>
    </footer>
  )
}

// ─── VlSteps ─────────────────────────────────────────────────────────
export interface StepItem {
  id: string
  title: string
  description?: string
}

export interface VlStepsProps {
  steps: StepItem[]
  current: number
  onStepClick?: (index: number) => void
  className?: string
}

export function VlSteps({ steps, current, onStepClick, className = '' }: VlStepsProps) {
  return (
    <ol className={`vl-steps ${className}`.trim()}>
      {steps.map((step, i) => {
        const done = i < current
        const active = i === current
        return (
          <li
            key={step.id}
            className={`vl-step-item${done ? ' is-done' : ''}${active ? ' is-active' : ''}`}
            style={{ cursor: onStepClick ? 'pointer' : 'default' }}
            onClick={() => onStepClick?.(i)}
          >
            <span className="vl-step-dot">{done ? <VlIcon name="check" size={12} /> : i + 1}</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: active ? 700 : 500 }}>{step.title}</div>
              {step.description && (
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{step.description}</div>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

// ─── VlBackTop ───────────────────────────────────────────────────────
export interface VlBackTopProps {
  threshold?: number
  className?: string
}

export function VlBackTop({ threshold = 240, className = '' }: VlBackTopProps) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const onScroll = () => setVisible(window.scrollY > threshold)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [threshold])

  if (!visible) return null
  return (
    <VlIconButton
      icon="arrow-up"
      variant="primary"
      size="md"
      aria-label="Back to top"
      className={className}
      style={{ position: 'fixed', right: 20, bottom: 20, zIndex: 80 }}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
    />
  )
}

// ─── VlBlurredEdgeScrim, VlCollapsibleMobileBar, VlTitleToggleButton ─
export function VlBlurredEdgeScrim({
  position = 'bottom',
  height = 48,
  className = '',
}: {
  position?: 'top' | 'bottom'
  height?: number
  className?: string
}) {
  return (
    <div
      aria-hidden="true"
      className={className}
      style={{
        position: 'sticky',
        [position]: 0,
        height,
        pointerEvents: 'none',
        background:
          position === 'top'
            ? 'linear-gradient(to bottom, var(--bg-base), transparent)'
            : 'linear-gradient(to top, var(--bg-base), transparent)',
      }}
    />
  )
}

export function VlCollapsibleMobileBar({
  title,
  leading,
  trailing,
  collapsed = false,
  noDivider = false,
  className = '',
}: {
  title: string
  leading?: ReactNode
  trailing?: ReactNode
  collapsed?: boolean
  noDivider?: boolean
  className?: string
}) {
  return (
    <header
      className={`vl-mobile-bar${collapsed ? ' is-collapsed' : ''}${noDivider ? ' no-divider' : ''} ${className}`.trim()}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        {leading}
        <span
          style={{
            fontSize: collapsed ? 15 : 18,
            fontWeight: 700,
            transition: 'font-size 180ms ease',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {title}
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>{trailing}</div>
    </header>
  )
}

export function VlTitleToggleButton({
  active = false,
  icon = 'panel-left',
  label,
  onClick,
  className = '',
}: {
  active?: boolean
  icon?: IconName
  label?: string
  onClick?: () => void
  className?: string
}) {
  return (
    <VlIconButton
      icon={icon}
      variant="neutral"
      size="sm"
      active={active}
      aria-label={label ?? 'Toggle panel'}
      className={className}
      onClick={onClick}
    />
  )
}
