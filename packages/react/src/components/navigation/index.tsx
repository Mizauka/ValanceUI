import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlIconButton } from '../primitives'
import { useDockStyle, type VlDockStyle } from '../overlays/vlDockSheetMetrics'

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
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {leading}
        {title && (
          <span style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: '0.1em' }}>{title}</span>
        )}
      </div>
      {center && <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{center}</div>}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>{trailing}</div>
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
      </button>
    )
  }

  return (
    <aside className={`vl-activity-bar ${className}`.trim()}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {topGroups.flatMap((g) => g.items.map(renderBtn))}
      </div>
      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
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
}

export interface SideNavGroup {
  id: string
  label: string
  items: SideNavItem[]
}

export interface VlSideNavProps {
  groups: SideNavGroup[]
  activeId?: string
  onSelect?: (id: string) => void
  className?: string
}

export function VlSideNav({ groups, activeId, onSelect, className = '' }: VlSideNavProps) {
  return (
    <nav className={className} style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 10 }}>
      {groups.map((group) => (
        <div key={group.id} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', padding: '4px 8px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {group.label}
          </div>
          {group.items.map((item) => {
            const active = item.id === activeId
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect?.(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '7px 10px',
                  border: 'none',
                  background: active ? 'var(--accent-primary-soft)' : 'transparent',
                  color: active ? 'var(--accent-primary-text)' : 'var(--text-secondary)',
                  fontWeight: active ? 600 : 500,
                  fontSize: 13,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  {item.icon && <VlIcon name={item.icon} size={15} />}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{item.badge}</span>
                )}
              </button>
            )
          })}
        </div>
      ))}
    </nav>
  )
}

// ─── VlNavRail ───────────────────────────────────────────────────────
export interface NavRailItem {
  id: string
  label: string
  icon: IconName
}

export interface VlNavRailProps {
  items: NavRailItem[]
  activeId?: string
  onSelect?: (id: string) => void
  className?: string
}

export function VlNavRail({ items, activeId, onSelect, className = '' }: VlNavRailProps) {
  return (
    <nav className={`vl-activity-bar ${className}`.trim()} aria-label="Navigation rail">
      {items.map((item) => {
        const active = item.id === activeId
        return (
          <button
            key={item.id}
            type="button"
            aria-label={item.label}
            aria-current={active ? 'page' : undefined}
            className={`vl-activity-btn${active ? ' is-active' : ''}`}
            onClick={() => onSelect?.(item.id)}
          >
            <VlIcon name={item.icon} size={18} />
          </button>
        )
      })}
    </nav>
  )
}

// ─── VlBottomDock ────────────────────────────────────────────────────
export interface BottomDockItem {
  id: string
  label: string
  icon: IconName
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
  return (
    <nav
      aria-label="Bottom navigation"
      className={`vl-bottom-dock is-${mode} ${className}`.trim()}
    >
      {items.map((item) => {
        const active = item.id === activeId
        return (
          <button
            key={item.id}
            type="button"
            aria-current={active ? 'page' : undefined}
            className={`vl-bottom-dock-btn${active ? ' is-active' : ''}`}
            onClick={() => onSelect?.(item.id)}
          >
            <VlIcon name={item.icon} size={18} />
            <span>{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

// ─── VlTabBar & VlTabs ───────────────────────────────────────────────
export interface TabBarItem {
  id: string
  title: string
  icon?: IconName
  closable?: boolean
}

export interface VlTabBarProps {
  tabs: TabBarItem[]
  activeId?: string
  onSelect?: (id: string) => void
  onClose?: (id: string) => void
  className?: string
}

export function VlTabBar({ tabs, activeId, onSelect, onClose, className = '' }: VlTabBarProps) {
  return (
    <div
      role="tablist"
      className={className}
      style={{
        display: 'flex',
        alignItems: 'stretch',
        height: 36,
        background: 'var(--bg-titlebar)',
        borderBottom: '1px solid var(--divider-hairline)',
        overflowX: 'auto',
      }}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId
        return (
          <div
            key={tab.id}
            role="tab"
            aria-selected={active}
            tabIndex={0}
            onClick={() => onSelect?.(tab.id)}
            onKeyDown={(e) => e.key === 'Enter' && onSelect?.(tab.id)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '0 12px',
              borderRight: '1px solid var(--divider-hairline)',
              borderBottom: active ? '2px solid var(--accent-primary)' : '2px solid transparent',
              background: active ? 'var(--bg-base)' : 'transparent',
              color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontSize: 12.5,
              fontWeight: active ? 600 : 500,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {tab.icon && <VlIcon name={tab.icon} size={13} />}
            <span>{tab.title}</span>
            {tab.closable && (
              <button
                type="button"
                aria-label="Close tab"
                onClick={(e) => {
                  e.stopPropagation()
                  onClose?.(tab.id)
                }}
                style={{ border: 'none', background: 'none', color: 'inherit', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
              >
                <VlIcon name="close" size={12} />
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}

export interface TabOption<V extends string = string> {
  value: V
  label: string
  icon?: IconName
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
            {opt.icon && <VlIcon name={opt.icon} size={14} style={{ marginRight: 5 }} />}
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

// ─── VlBreadcrumb ────────────────────────────────────────────────────
export interface BreadcrumbItem {
  label: string
  href?: string
  onClick?: () => void
}

export function VlBreadcrumb({ items, className = '' }: { items: BreadcrumbItem[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={className} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
      {items.map((item, idx) => (
        <span key={idx} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          {idx > 0 && <VlIcon name="chevron-right" size={12} style={{ color: 'var(--text-muted)' }} />}
          {item.href ? (
            <a href={item.href} style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>
              {item.label}
            </a>
          ) : (
            <span
              onClick={item.onClick}
              style={{
                color: idx === items.length - 1 ? 'var(--text-primary)' : 'var(--text-secondary)',
                fontWeight: idx === items.length - 1 ? 600 : 400,
                cursor: item.onClick ? 'pointer' : 'default',
              }}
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
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>{left}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>{right}</div>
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
  className?: string
}

export function VlSteps({ steps, current, className = '' }: VlStepsProps) {
  return (
    <ol className={className} style={{ display: 'flex', gap: 16, listStyle: 'none', margin: 0, padding: 0 }}>
      {steps.map((step, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={step.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12,
                fontWeight: 700,
                background: done || active ? 'var(--accent-primary)' : 'var(--bg-chip)',
                color: done || active ? 'var(--accent-primary-ink)' : 'var(--text-secondary)',
              }}
            >
              {done ? <VlIcon name="check" size={12} /> : i + 1}
            </span>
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
  className = '',
}: {
  title: string
  leading?: ReactNode
  trailing?: ReactNode
  collapsed?: boolean
  className?: string
}) {
  return (
    <header
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        height: collapsed ? 48 : 58,
        padding: '0 14px',
        background: 'var(--bg-titlebar)',
        borderBottom: '1px solid var(--divider-hairline)',
        transition: 'height 180ms var(--ease-standard)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {leading}
        <span style={{ fontSize: collapsed ? 15 : 18, fontWeight: 700, transition: 'font-size 180ms ease' }}>
          {title}
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{trailing}</div>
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
