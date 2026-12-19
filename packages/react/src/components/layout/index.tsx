import {
  createContext,
  forwardRef,
  useContext,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlBadge, VlDivider } from '../primitives'
import { useSplitResize } from '../../hooks/useSplitResize'
import { useBackHandler } from '../../hooks/useBackNavigation'

// ─── Core Containers ─────────────────────────────────────────────────
export const VlCard = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function VlCard(
  { className = '', ...rest },
  ref,
) {
  return <div ref={ref} className={`vl-card ${className}`.trim()} {...rest} />
})

export const VlPanel = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function VlPanel(
  { className = '', ...rest },
  ref,
) {
  return <section ref={ref} className={`vl-panel ${className}`.trim()} {...rest} />
})

export const VlScrollArea = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function VlScrollArea({ className = '', style, ...rest }, ref) {
    return (
      <div
        ref={ref}
        className={className}
        style={{ overflowY: 'auto', minHeight: 0, flex: 1, ...style }}
        {...rest}
      />
    )
  },
)

export interface VlSplitPaneProps {
  left: ReactNode
  right: ReactNode
  initialWidth?: number
  minWidth?: number
  maxWidth?: number
  storageKey?: string
  className?: string
}

export function VlSplitPane({
  left,
  right,
  initialWidth = 280,
  minWidth = 180,
  maxWidth = 520,
  storageKey,
  className = '',
}: VlSplitPaneProps) {
  const { width, onHandlePointerDown } = useSplitResize({
    initialWidth,
    minWidth,
    maxWidth,
    storageKey,
  })
  return (
    <div className={className} style={{ display: 'flex', flex: 1, minHeight: 0, minWidth: 0 }}>
      <div style={{ width, flexShrink: 0, display: 'flex', flexDirection: 'column', minHeight: 0 }}>{left}</div>
      <div
        role="separator"
        aria-orientation="vertical"
        onPointerDown={onHandlePointerDown}
        style={{
          width: 4,
          cursor: 'col-resize',
          background: 'var(--divider-hairline)',
          flexShrink: 0,
        }}
      />
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', minHeight: 0 }}>{right}</div>
    </div>
  )
}

export interface VlPushDrawerProps {
  open: boolean
  onOpenChange?: (open: boolean) => void
  drawer: ReactNode
  drawerWidth?: number
  children: ReactNode
  className?: string
}

export function VlPushDrawer({
  open,
  onOpenChange,
  drawer,
  drawerWidth = 300,
  children,
  className = '',
}: VlPushDrawerProps) {
  useBackHandler(open, () => {
    onOpenChange?.(false)
    return true
  }, 20)

  return (
    <div className={className} style={{ position: 'relative', overflow: 'hidden', display: 'flex', flex: 1, minHeight: 0 }}>
      <aside
        style={{
          position: 'absolute',
          inset: '0 auto 0 0',
          width: drawerWidth,
          background: 'var(--bg-sidebar)',
          borderRight: '1px solid var(--divider-hairline)',
          transform: `translate3d(${open ? 0 : -drawerWidth}px, 0, 0)`,
          transition: 'transform 260ms var(--ease-decel)',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {drawer}
      </aside>
      <div
        style={{
          flex: 1,
          minWidth: 0,
          transform: `translate3d(${open ? drawerWidth : 0}px, 0, 0)`,
          transition: 'transform 260ms var(--ease-decel)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {children}
      </div>
    </div>
  )
}

export interface VlWorkbenchShellProps {
  titleBar?: ReactNode
  activityBar?: ReactNode
  sidebar?: ReactNode
  rightPanel?: ReactNode
  statusBar?: ReactNode
  children: ReactNode
  className?: string
}

export function VlWorkbenchShell({
  titleBar,
  activityBar,
  sidebar,
  rightPanel,
  statusBar,
  children,
  className = '',
}: VlWorkbenchShellProps) {
  return (
    <div
      className={className}
      style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', minHeight: 0, background: 'var(--bg-base)' }}
    >
      {titleBar}
      <div style={{ display: 'flex', flex: 1, minHeight: 0, minWidth: 0 }}>
        {activityBar}
        {sidebar}
        <main style={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          {children}
        </main>
        {rightPanel}
      </div>
      {statusBar}
    </div>
  )
}

// ─── Collapse, Accordion, PullRefresh, SnapPager, TransitionSwitcher ─
export function VlCollapse({
  open,
  children,
  className = '',
}: {
  open: boolean
  children: ReactNode
  className?: string
}) {
  if (!open) return null
  return <div className={className}>{children}</div>
}

export interface VlAccordionProps {
  title: string
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  trailing?: ReactNode
  children: ReactNode
  className?: string
}

export function VlAccordion({
  title,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  trailing,
  children,
  className = '',
}: VlAccordionProps) {
  const [innerOpen, setInnerOpen] = useState(defaultOpen)
  const isOpen = controlledOpen ?? innerOpen
  const toggle = () => {
    const next = !isOpen
    setInnerOpen(next)
    onOpenChange?.(next)
  }
  return (
    <div className={className} style={{ borderBottom: '1px solid var(--divider-hairline)' }}>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={toggle}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 4px',
          border: 'none',
          background: 'transparent',
          color: 'var(--text-primary)',
          fontSize: 13.5,
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <VlIcon name={isOpen ? 'chevron-down' : 'chevron-right'} size={14} />
          <span>{title}</span>
        </span>
        {trailing}
      </button>
      {isOpen && <div style={{ paddingBottom: 12 }}>{children}</div>}
    </div>
  )
}

export function VlPullRefresh({
  refreshing = false,
  onRefresh,
  children,
  className = '',
}: {
  refreshing?: boolean
  onRefresh?: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <div className={className} data-refreshing={refreshing || undefined} onDoubleClick={() => onRefresh?.()}>
      {children}
    </div>
  )
}

export function VlSnapPager({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        overflowX: 'auto',
        scrollSnapType: 'x mandatory',
        width: '100%',
      }}
    >
      {children}
    </div>
  )
}

export type VlTransitionVariant = 'fade' | 'slide-h' | 'slide-v' | 'none'

export function VlTransitionSwitcher({
  activeKey,
  variant = 'fade',
  children,
  className = '',
}: {
  activeKey: string | number
  variant?: VlTransitionVariant
  children: ReactNode
  className?: string
}) {
  return (
    <div key={activeKey} data-transition={variant} className={className}>
      {children}
    </div>
  )
}

// ─── FLIP Scope & Tiles ──────────────────────────────────────────────
export interface VlFlipScopeContext {
  register: (id: string, el: HTMLElement | null) => void
}

const FlipScopeContext = createContext<VlFlipScopeContext | null>(null)
export const VL_FLIP_SCOPE_KEY = FlipScopeContext

export function VlFlipListScope({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ctx: VlFlipScopeContext = { register: () => {} }
  return (
    <FlipScopeContext.Provider value={ctx}>
      <div className={className}>{children}</div>
    </FlipScopeContext.Provider>
  )
}

export function VlFlipListTile({
  itemKey,
  children,
  className = '',
}: {
  itemKey: string
  children: ReactNode
  className?: string
}) {
  const ctx = useContext(FlipScopeContext)
  return (
    <div ref={(el) => ctx?.register(itemKey, el)} className={className}>
      {children}
    </div>
  )
}

// ─── Gesture Ignore Zones ────────────────────────────────────────────
export function VlGestureIgnoreZone({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div data-vl-gesture-ignore="true" className={className}>
      {children}
    </div>
  )
}

export function VlHeaderDragIgnoreZone({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div data-vl-header-drag-ignore="true" className={className}>
      {children}
    </div>
  )
}

// ─── Masonry & Dashboard ─────────────────────────────────────────────
export interface VlMasonryItemEntry {
  id: string
  span?: number
}

export interface VlMasonryGridContext {
  columns: number
}

const MasonryContext = createContext<VlMasonryGridContext>({ columns: 2 })
export const VL_MASONRY_KEY = MasonryContext

export function VlMasonryGrid({
  columns = 2,
  gap = 12,
  children,
  className = '',
}: {
  columns?: number
  gap?: number
  children: ReactNode
  className?: string
}) {
  return (
    <MasonryContext.Provider value={{ columns }}>
      <div
        className={className}
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          gap,
          alignItems: 'start',
        }}
      >
        {children}
      </div>
    </MasonryContext.Provider>
  )
}

export function VlMasonryItem({
  span = 1,
  children,
  className = '',
}: {
  span?: number
  children: ReactNode
  className?: string
}) {
  return (
    <div className={className} style={{ gridColumn: span > 1 ? `span ${span}` : undefined }}>
      {children}
    </div>
  )
}

export function VlDashboardCardFrame({
  title,
  trailing,
  children,
  className = '',
}: {
  title?: string
  trailing?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`vl-card ${className}`.trim()} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {(title || trailing) && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          {title && <strong style={{ fontSize: 14 }}>{title}</strong>}
          {trailing}
        </div>
      )}
      {children}
    </div>
  )
}

export function VlEmptyCardPlaceholder({
  label = 'Empty',
  icon = 'plus',
  onClick,
  className = '',
}: {
  label?: string
  icon?: IconName
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={className}
      style={{
        width: '100%',
        padding: 20,
        border: '1px dashed var(--divider-strong)',
        background: 'transparent',
        color: 'var(--text-muted)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        cursor: onClick ? 'pointer' : 'default',
      }}
    >
      <VlIcon name={icon} size={18} />
      <span style={{ fontSize: 12.5 }}>{label}</span>
    </button>
  )
}

export function VlDashboardEditBar({
  editing,
  onToggle,
  onReset,
  label = 'Edit Layout',
  className = '',
}: {
  editing: boolean
  onToggle?: () => void
  onReset?: () => void
  label?: string
  className?: string
}) {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '8px 12px',
        background: 'var(--bg-surface)',
        border: '1px solid var(--divider-hairline)',
      }}
    >
      <span style={{ fontSize: 12.5, fontWeight: 600 }}>{label}</span>
      <div style={{ display: 'flex', gap: 6 }}>
        {editing && onReset && (
          <button type="button" className="vl-btn v-outline s-sm sh-pill" onClick={onReset}>
            Reset
          </button>
        )}
        <button type="button" className={`vl-btn ${editing ? 'v-primary' : 'v-neutral'} s-sm sh-pill`} onClick={onToggle}>
          {editing ? 'Done' : 'Edit'}
        </button>
      </div>
    </div>
  )
}

export function VlEditableDashboardTile({
  editing = false,
  onRemove,
  children,
  className = '',
}: {
  editing?: boolean
  onRemove?: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <div className={className} style={{ position: 'relative', border: editing ? '1px dashed var(--accent-primary)' : undefined }}>
      {editing && onRemove && (
        <button
          type="button"
          aria-label="Remove tile"
          onClick={onRemove}
          className="vl-icon-btn v-danger s-sm sh-circle"
          style={{ position: 'absolute', top: 6, right: 6, zIndex: 2 }}
        >
          <VlIcon name="close" size={13} />
        </button>
      )}
      {children}
    </div>
  )
}

// ─── Flat Geometric Blocks & Headers ─────────────────────────────────
export function VlPanelHeader({
  title,
  leading,
  trailing,
  className = '',
}: {
  title: string
  leading?: ReactNode
  trailing?: ReactNode
  className?: string
}) {
  return (
    <div className={`vl-panel-header ${className}`.trim()}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {leading}
        <strong style={{ fontSize: 13.5 }}>{title}</strong>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{trailing}</div>
    </div>
  )
}

export function VlSectionHeader({
  title,
  trailing,
  className = '',
}: {
  title: string
  trailing?: ReactNode
  className?: string
}) {
  return (
    <div className={`vl-section-header ${className}`.trim()}>
      <span>{title}</span>
      {trailing}
    </div>
  )
}

export function VlSubHeader({ title, className = '' }: { title: string; className?: string }) {
  return (
    <div className={className} style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', padding: '6px 0' }}>
      {title}
    </div>
  )
}

export function VlSectionDivider({ className = '' }: { className?: string }) {
  return <VlDivider className={className} style={{ margin: '12px 0' }} />
}

export function VlWorkspaceHeader({
  title,
  subtitle,
  trailing,
  className = '',
}: {
  title: string
  subtitle?: string
  trailing?: ReactNode
  className?: string
}) {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '12px 16px',
        borderBottom: '1px solid var(--divider-hairline)',
      }}
    >
      <div>
        <div style={{ fontSize: 16, fontWeight: 700 }}>{title}</div>
        {subtitle && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{subtitle}</div>}
      </div>
      {trailing}
    </div>
  )
}

export function VlGroupSectionBar({
  title,
  count,
  trailing,
  className = '',
}: {
  title: string
  count?: number | string
  trailing?: ReactNode
  className?: string
}) {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '6px 10px',
        background: 'var(--bg-surface)',
        borderTop: '1px solid var(--divider-hairline)',
        borderBottom: '1px solid var(--divider-hairline)',
        fontSize: 12,
        fontWeight: 700,
      }}
    >
      <span>{title}</span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        {count !== undefined && <span style={{ color: 'var(--text-muted)' }}>{count}</span>}
        {trailing}
      </span>
    </div>
  )
}

export function VlContextBar({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 12px',
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--divider-hairline)',
      }}
    >
      {children}
    </div>
  )
}

export function VlFieldLabel({
  label,
  required = false,
  hint,
  className = '',
}: {
  label: string
  required?: boolean
  hint?: string
  className?: string
}) {
  return (
    <div className={className} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>
      <span>
        {label}
        {required && <span style={{ color: 'var(--accent-danger)', marginLeft: 3 }}>*</span>}
      </span>
      {hint && <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>{hint}</span>}
    </div>
  )
}

export function VlPillBadge({
  label,
  tone = 'primary',
  className = '',
}: {
  label: string
  tone?: 'neutral' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info'
  className?: string
}) {
  return (
    <VlBadge tone={tone} className={className}>
      {label}
    </VlBadge>
  )
}

export function VlSeverityDots({
  level,
  max = 4,
  color = 'var(--accent-primary)',
  className = '',
}: {
  level: number
  max?: number
  color?: string
  className?: string
}) {
  return (
    <span className={className} style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
      {Array.from({ length: max }).map((_, i) => (
        <span
          key={i}
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: i < level ? color : 'var(--divider-strong)',
          }}
        />
      ))}
    </span>
  )
}

export function VlTimelineDateRow({
  date,
  trailing,
  onClick,
  className = '',
}: {
  date: string
  trailing?: ReactNode
  onClick?: () => void
  className?: string
}) {
  return (
    <div
      onClick={onClick}
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '8px 0',
        fontWeight: 700,
        fontSize: 13.5,
        cursor: onClick ? 'pointer' : 'default',
      }}
    >
      <span>{date}</span>
      {trailing}
    </div>
  )
}

export function VlTimelineEntryRow({
  time,
  title,
  subtitle,
  color = 'var(--accent-primary)',
  trailing,
  onClick,
  className = '',
}: {
  time: string
  title: string
  subtitle?: string
  color?: string
  trailing?: ReactNode
  onClick?: () => void
  className?: string
}) {
  return (
    <div
      onClick={onClick}
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '8px 10px',
        borderLeft: `3px solid ${color}`,
        background: 'var(--bg-surface)',
        cursor: onClick ? 'pointer' : 'default',
      }}
    >
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--accent-info-text)', minWidth: 42 }}>
        {time}
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600 }}>{title}</div>
        {subtitle && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{subtitle}</div>}
      </div>
      {trailing}
    </div>
  )
}

export function VlFolderRow({
  name,
  open = false,
  count,
  onClick,
  className = '',
}: {
  name: string
  open?: boolean
  count?: number
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={className}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '8px 10px',
        border: 'none',
        background: 'var(--bg-surface)',
        color: 'var(--text-primary)',
        fontWeight: 600,
        fontSize: 13,
        cursor: 'pointer',
      }}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        <VlIcon name={open ? 'chevron-down' : 'chevron-right'} size={13} />
        <VlIcon name={open ? 'folder-open' : 'folder'} size={15} />
        <span>{name}</span>
      </span>
      {count !== undefined && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{count}</span>}
    </button>
  )
}

export function VlFolderSection({
  name,
  defaultOpen = true,
  count,
  children,
  className = '',
}: {
  name: string
  defaultOpen?: boolean
  count?: number
  children: ReactNode
  className?: string
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className={className}>
      <VlFolderRow name={name} open={open} count={count} onClick={() => setOpen((v) => !v)} />
      {open && <div style={{ paddingLeft: 12 }}>{children}</div>}
    </div>
  )
}

export function VlTreeFileRow({
  label,
  subtitle,
  icon,
  trailing,
  active = false,
  onClick,
  style,
  className = '',
}: {
  label: string
  subtitle?: string
  icon?: IconName
  trailing?: ReactNode
  active?: boolean
  onClick?: () => void
  style?: CSSProperties
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={className}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        padding: '7px 10px',
        border: 'none',
        background: active ? 'var(--accent-primary-soft)' : 'transparent',
        color: active ? 'var(--accent-primary-text)' : 'var(--text-primary)',
        fontSize: 13,
        cursor: 'pointer',
        textAlign: 'left',
        ...style,
      }}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        {icon && <VlIcon name={icon} size={14} />}
        <span style={{ fontWeight: 500 }}>{label}</span>
        {subtitle && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{subtitle}</span>}
      </span>
      {trailing}
    </button>
  )
}
