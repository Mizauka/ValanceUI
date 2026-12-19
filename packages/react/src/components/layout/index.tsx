import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlBadge, VlDivider } from '../primitives'
import { useSplitResize } from '../../hooks/useSplitResize'
import { useBackHandler } from '../../hooks/useBackNavigation'
import { vlRubberBand } from '../../styles/vlSpring'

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
        className={`vl-scroll-area ${className}`.trim()}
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
  const { width, setWidth, dragging, onHandlePointerDown } = useSplitResize({
    initialWidth,
    minWidth,
    maxWidth,
    storageKey,
  })
  return (
    <div className={className} style={{ display: 'flex', flex: 1, minHeight: 0, minWidth: 0 }}>
      <div style={{ width, flexShrink: 0, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {left}
      </div>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-valuenow={Math.round(width)}
        aria-valuemin={minWidth}
        aria-valuemax={maxWidth}
        className={`vl-split-sash${dragging ? ' is-dragging' : ''}`}
        onPointerDown={onHandlePointerDown}
        onDoubleClick={() => setWidth(initialWidth)}
      />
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {right}
      </div>
    </div>
  )
}

// ─── VlPushDrawer (1:1 Interactive Gesture Push Drawer) ──────────────
export interface VlPushDrawerProps {
  open: boolean
  onOpenChange?: (open: boolean) => void
  drawer: ReactNode
  drawerWidth?: number
  fullScreen?: boolean
  edgeWidth?: number
  children: ReactNode
  className?: string
}

export function VlPushDrawer({
  open,
  onOpenChange,
  drawer,
  drawerWidth = 300,
  fullScreen = false,
  edgeWidth = 28,
  children,
  className = '',
}: VlPushDrawerProps) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const [dragProgress, setDragProgress] = useState<number | null>(null)
  const dragRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    lastX: number
    lastT: number
    vx: number
    baseProgress: number
    locked: boolean
    cancelled: boolean
    width: number
  } | null>(null)

  useBackHandler(open, () => {
    onOpenChange?.(false)
    return true
  }, 20)

  const resolvedWidth = () => {
    if (fullScreen && hostRef.current && hostRef.current.clientWidth > 0) {
      return hostRef.current.clientWidth
    }
    return drawerWidth
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null
    if (target?.closest('[data-no-drawer-gesture], [data-vl-gesture-ignore="true"]')) return
    const rect = hostRef.current?.getBoundingClientRect()
    if (!rect) return
    const localX = e.clientX - rect.left
    if (!open && localX > edgeWidth) return
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastT: performance.now(),
      vx: 0,
      baseProgress: open ? 1 : 0,
      locked: false,
      cancelled: false,
      width: Math.max(120, resolvedWidth()),
    }
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (!d || d.cancelled || d.pointerId !== e.pointerId) return
    const dx = e.clientX - d.startX
    const dy = e.clientY - d.startY
    if (!d.locked) {
      if (Math.hypot(dx, dy) < 8) return
      if (Math.abs(dy) > Math.abs(dx) * 1.15) {
        d.cancelled = true
        return
      }
      d.locked = true
    }
    const now = performance.now()
    const dt = Math.max(1, now - d.lastT)
    d.vx = ((e.clientX - d.lastX) / dt) * 1000
    d.lastX = e.clientX
    d.lastT = now

    const raw = d.baseProgress + dx / d.width
    const clamped =
      raw < 0
        ? vlRubberBand(raw, 0.06, 0.4)
        : raw > 1
          ? 1 + vlRubberBand(raw - 1, 0.06, 0.4)
          : raw
    setDragProgress(clamped)
  }

  const finishDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    dragRef.current = null
    if (!d.locked || dragProgress === null) {
      setDragProgress(null)
      return
    }
    const nextOpen =
      Math.abs(d.vx) > 360 ? d.vx > 0 : dragProgress >= 0.45
    setDragProgress(null)
    if (nextOpen !== open) onOpenChange?.(nextOpen)
  }

  const p = dragProgress ?? (open ? 1 : 0)
  const clampedP = Math.max(0, Math.min(1, p))
  const wCss = fullScreen ? '100%' : `${drawerWidth}px`
  const dragging = dragProgress !== null
  // Progressive veil fades down to 0 when fullScreen reaches 1
  const veilOpacity = fullScreen ? Math.max(0, Math.sin(clampedP * Math.PI) * 0.14) : clampedP * 0.22

  return (
    <div
      ref={hostRef}
      className={`vl-push-drawer ${className}`.trim()}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
    >
      <aside
        className="vl-push-drawer-pane"
        style={{
          width: wCss,
          transform: `translate3d(${((p - 1) * 100).toFixed(2)}%, 0, 0)`,
          transition: dragging ? 'none' : 'transform 260ms var(--ease-decel)',
        }}
      >
        {drawer}
      </aside>
      <div
        className="vl-push-drawer-main"
        style={{
          transform: fullScreen
            ? `translate3d(${(p * 100).toFixed(2)}%, 0, 0)`
            : `translate3d(${(p * drawerWidth).toFixed(1)}px, 0, 0)`,
          transition: dragging ? 'none' : 'transform 260ms var(--ease-decel)',
        }}
      >
        {children}
        {clampedP > 0.01 && (
          <div
            aria-hidden="true"
            className="vl-push-drawer-veil"
            style={{
              opacity: veilOpacity,
              pointerEvents: open && !fullScreen ? 'auto' : 'none',
            }}
            onClick={() => open && onOpenChange?.(false)}
          />
        )}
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
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        minHeight: 0,
        background: 'var(--bg-base)',
      }}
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
  return (
    <div className={`vl-collapse${open ? ' is-open' : ''} ${className}`.trim()} aria-hidden={!open}>
      <div className="vl-collapse-inner">{open && children}</div>
    </div>
  )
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
  threshold = 64,
  onRefresh,
  children,
  className = '',
}: {
  refreshing?: boolean
  threshold?: number
  onRefresh?: () => void
  children: ReactNode
  className?: string
}) {
  const [pullY, setPullY] = useState(0)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const startYRef = useRef<number | null>(null)

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (refreshing) return
    if (hostRef.current && hostRef.current.scrollTop > 0) return
    startYRef.current = e.clientY
  }

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (startYRef.current === null || refreshing) return
    const dy = e.clientY - startYRef.current
    if (dy <= 0) {
      setPullY(0)
      return
    }
    setPullY(vlRubberBand(dy * 0.55, threshold * 1.4, 0.55))
  }

  const onUp = () => {
    if (startYRef.current === null) return
    startYRef.current = null
    if (pullY >= threshold * 0.8) {
      onRefresh?.()
    }
    setPullY(0)
  }

  const indicatorH = refreshing ? 38 : pullY

  return (
    <div
      ref={hostRef}
      className={`vl-pull-refresh ${className}`.trim()}
      data-refreshing={refreshing || undefined}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onDoubleClick={() => onRefresh?.()}
    >
      {indicatorH > 4 && (
        <div className="vl-pull-indicator" style={{ height: indicatorH }}>
          <VlIcon
            name="refresh"
            size={16}
            spin={refreshing}
            style={{
              color: 'var(--accent-primary-text)',
              transform: refreshing ? undefined : `rotate(${Math.round((pullY / threshold) * 240)}deg)`,
            }}
          />
        </div>
      )}
      {children}
    </div>
  )
}

export function VlSnapPager({
  activeIndex,
  onIndexChange,
  children,
  className = '',
}: {
  activeIndex?: number
  onIndexChange?: (index: number) => void
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (activeIndex === undefined || !ref.current) return
    const el = ref.current
    const targetLeft = activeIndex * el.clientWidth
    if (Math.abs(el.scrollLeft - targetLeft) > 4 && typeof el.scrollTo === 'function') {
      el.scrollTo({ left: targetLeft, behavior: 'smooth' })
    }
  }, [activeIndex])

  return (
    <div
      ref={ref}
      className={`vl-snap-pager ${className}`.trim()}
      onScroll={(e) => {
        if (!onIndexChange) return
        const el = e.currentTarget
        if (el.clientWidth <= 0) return
        const idx = Math.round(el.scrollLeft / el.clientWidth)
        if (idx !== activeIndex) onIndexChange(idx)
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
    <div
      key={activeKey}
      data-transition={variant}
      className={`vl-transition-view tr-${variant} ${className}`.trim()}
    >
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
    <div data-vl-gesture-ignore="true" data-no-drawer-gesture="" className={className}>
      {children}
    </div>
  )
}

export function VlHeaderDragIgnoreZone({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div data-vl-header-drag-ignore="true" data-no-header-drag="" className={className}>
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
        <button
          type="button"
          className={`vl-btn ${editing ? 'v-primary' : 'v-neutral'} s-sm sh-pill`}
          onClick={onToggle}
        >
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
    <div
      className={className}
      style={{ position: 'relative', border: editing ? '1px dashed var(--accent-primary)' : undefined }}
    >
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
    <div
      className={className}
      style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', padding: '6px 0' }}
    >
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
    <div
      className={className}
      style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}
    >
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
