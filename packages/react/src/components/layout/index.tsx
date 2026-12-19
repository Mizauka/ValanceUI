import '../../styles/layout.css'
import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlBadge, VlDivider, VlMotionOverlay } from '../primitives'
import { prefersReducedMotion } from '../../styles/motion'
import { VlScrollArea } from './VlScrollArea'
import { VlSplitPane } from './VlSplitPane'
import { VlPushDrawer } from './VlPushDrawer'

export {
  VlScrollArea,
  type VlScrollAreaHandle,
  type VlScrollAreaProps,
} from './VlScrollArea'
export { VlSplitPane, type VlSplitPaneProps } from './VlSplitPane'
export { VlPushDrawer, type VlPushDrawerProps } from './VlPushDrawer'
export { VlPullRefresh, type VlPullRefreshProps } from './VlPullRefresh'
export { VlSnapPager, type VlSnapPagerProps } from './VlSnapPager'

// ─── VlCard (1:1 Vue Parity) ─────────────────────────────────────────
export interface VlCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: string
  subtitle?: string
  surface?: 'surface' | 'elevated' | 'base' | 'activity'
  accentSide?: 'none' | 'left' | 'top'
  accentTone?: 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'info' | 'neutral'
  bordered?: boolean
  interactive?: boolean
  padding?: 'none' | 'sm' | 'md' | 'lg'
  header?: ReactNode
  extra?: ReactNode
  footer?: ReactNode
}

export const VlCard = forwardRef<HTMLElement, VlCardProps>(function VlCard(
  {
    title,
    subtitle,
    surface = 'surface',
    accentSide = 'none',
    accentTone = 'primary',
    bordered = true,
    interactive = false,
    padding = 'md',
    header,
    extra,
    footer,
    children,
    className = '',
    ...rest
  },
  ref,
) {
  return (
    <article
      ref={ref}
      className={`vl-card shape-rect surf-${surface} acc-${accentSide} tone-${accentTone} pad-${padding}${bordered ? ' bordered' : ''}${interactive ? ' interactive' : ''} ${className}`.trim()}
      {...rest}
    >
      {accentSide !== 'none' && <span className="vl-card-accent shape-rect" aria-hidden="true" />}

      {(header !== undefined || title) && (
        <header className="vl-card-head">
          {header !== undefined ? (
            header
          ) : (
            <div className="vl-card-titles">
              {title && <h3 className="vl-card-title">{title}</h3>}
              {subtitle && <p className="vl-card-sub">{subtitle}</p>}
            </div>
          )}
          {extra && <div className="vl-card-extra">{extra}</div>}
        </header>
      )}

      <div className="vl-card-body">{children}</div>

      {footer && <footer className="vl-card-foot">{footer}</footer>}
    </article>
  )
})

// ─── VlPanel (1:1 Vue Parity) ────────────────────────────────────────
export interface VlPanelProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: string
  badge?: string
  badgeTone?: 'primary' | 'secondary' | 'neutral'
  hideHeader?: boolean
  scrollable?: boolean
  padded?: boolean
  headerBorder?: boolean
  surface?: 'surface' | 'base' | 'elevated' | 'sidebar'
  headerRight?: ReactNode
  toolbar?: ReactNode
  footer?: ReactNode
}

export const VlPanel = forwardRef<HTMLElement, VlPanelProps>(function VlPanel(
  {
    title,
    badge,
    badgeTone = 'secondary',
    hideHeader = false,
    scrollable = true,
    padded = false,
    headerBorder = false,
    surface = 'surface',
    headerRight,
    toolbar,
    footer,
    children,
    className = '',
    ...rest
  },
  ref,
) {
  const showHeader = !hideHeader && Boolean(title || badge || headerRight)
  return (
    <section
      ref={ref}
      className={`vl-panel shape-rect surf-${surface} ${className}`.trim()}
      {...rest}
    >
      {showHeader && (
        <div className={`vl-panel-header shape-rect${headerBorder ? ' bordered' : ''}`}>
          <span className="vl-panel-title">{title}</span>
          <div className="vl-panel-header-right">
            {headerRight !== undefined
              ? headerRight
              : badge && (
                  <VlBadge tone={badgeTone} size="xs">
                    {badge}
                  </VlBadge>
                )}
          </div>
        </div>
      )}

      {toolbar}

      {scrollable ? (
        <VlScrollArea className="vl-panel-scroll">
          <div className={padded ? 'vl-panel-padded' : undefined}>{children}</div>
        </VlScrollArea>
      ) : (
        <div className={`vl-panel-static${padded ? ' vl-panel-padded' : ''}`}>{children}</div>
      )}

      {footer}
    </section>
  )
})

// ─── VlWorkbenchShell (1:1 Vue Parity) ───────────────────────────────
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
  titlebar?: ReactNode
  statusbar?: ReactNode
  activity?: ReactNode
  /** Alias for `activity` */
  activityBar?: ReactNode
  left?: ReactNode
  /** Alias for `left` */
  sidebar?: ReactNode
  center?: ReactNode
  right?: ReactNode
  /** Alias for `right` */
  inspector?: ReactNode
  mobileDrawer?: ReactNode
  mobileDrawerBackdrop?: ReactNode
  mobileDock?: ReactNode
  mobileOverlay?: ReactNode
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function VlWorkbenchShell({
  isMobile = false,
  mobileDrawerOpen = false,
  onMobileDrawerOpenChange,
  mobileDrawerFullScreen = false,
  mobileDrawerDisabled = false,
  mobileDrawerCornerRadius = 0,
  mobileDockProgress = 0,
  mobileOverlayProgress = 0,
  mobileBackProgress = 0,
  dualMode = false,
  leftVisible = true,
  rightVisible = false,
  leftWidth = 288,
  rightWidth = 288,
  onLeftWidthChange,
  onRightWidthChange,
  dualSideRatio = 0.4,
  onDualSideRatioChange,
  hasLeft,
  hasRight,
  titlebar,
  statusbar,
  activity,
  activityBar,
  left,
  sidebar,
  center,
  right,
  inspector,
  mobileDrawer,
  mobileDrawerBackdrop,
  mobileDock,
  mobileOverlay,
  children,
  className = '',
  style,
}: VlWorkbenchShellProps) {
  const resolvedActivity = activity ?? activityBar
  const resolvedLeft = left ?? sidebar
  const resolvedCenter = center ?? children
  const resolvedRight = right ?? inspector
  const resolvedHasLeft = hasLeft ?? resolvedLeft !== undefined
  const resolvedHasRight = hasRight ?? resolvedRight !== undefined

  if (isMobile) {
    const p = Math.max(0, Math.min(1, mobileDockProgress))
    const recessStyle: CSSProperties =
      p > 0.001 && !prefersReducedMotion()
        ? {
            transform: `scale(${(1 - 0.06 * p).toFixed(4)})`,
            borderRadius: `${(16 * p).toFixed(1)}px`,
            boxShadow: `0 12px 32px rgba(0, 0, 0, ${(0.18 * p).toFixed(3)})`,
          }
        : {}

    return (
      <VlPushDrawer
        open={mobileDrawerOpen}
        onOpenChange={onMobileDrawerOpenChange}
        fullScreen={mobileDrawerFullScreen}
        disabled={mobileDrawerDisabled}
        contentCornerRadius={mobileDrawerCornerRadius}
        overlayParallaxProgress={mobileOverlayProgress}
        backProgress={mobileBackProgress}
        drawerBackdrop={mobileDrawerBackdrop}
        drawer={mobileDrawer}
        overlay={mobileOverlay}
        className={className}
        style={style}
      >
        <div className={`vl-wb-mobile-stage-outer${p > 0.001 ? ' recessed' : ''}`}>
          <div className="vl-wb-mobile-recess vl-motion-shadow" style={recessStyle}>
            {titlebar}
            <div className="vl-wb-mobile-host shape-rect">{resolvedCenter}</div>
          </div>
          {mobileDock}
        </div>
      </VlPushDrawer>
    )
  }

  return (
    <VlMotionOverlay className={`vl-wb-shell shape-rect ${className}`.trim()} style={style}>
      {titlebar}

      <VlSplitPane
        activity={resolvedActivity}
        left={resolvedLeft}
        center={resolvedCenter}
        right={resolvedRight}
        leftVisible={leftVisible}
        rightVisible={rightVisible}
        leftWidth={leftWidth}
        rightWidth={rightWidth}
        onLeftWidthChange={onLeftWidthChange}
        onRightWidthChange={onRightWidthChange}
        dualMode={dualMode}
        dualSideRatio={dualSideRatio}
        onDualSideRatioChange={onDualSideRatioChange}
        hasLeft={resolvedHasLeft}
        hasRight={resolvedHasRight}
      />

      {statusbar}
    </VlMotionOverlay>
  )
}

// ─── VlCollapse & VlAccordion (1:1 Vue Parity) ───────────────────────
export function VlCollapse({
  open,
  maintainState = true,
  durationMs = 320,
  children,
  className = '',
}: {
  open: boolean
  maintainState?: boolean
  durationMs?: number
  children: ReactNode
  className?: string
}) {
  const [animating, setAnimating] = useState(false)
  const [rendered, setRendered] = useState(open || maintainState)
  const firstRenderRef = useRef(true)

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false
      return
    }
    if (open) setRendered(true)
    setAnimating(true)
    const delay = prefersReducedMotion() ? 160 : durationMs + 20
    const timer = setTimeout(() => {
      setAnimating(false)
      if (!open && !maintainState) setRendered(false)
    }, delay)
    return () => clearTimeout(timer)
  }, [open, maintainState, durationMs])

  return (
    <div
      className={`vl-collapse${open ? ' is-open' : ''}${animating ? ' is-animating' : ''} ${className}`.trim()}
      style={{ ['--vl-collapse-ms' as string]: `${durationMs}ms` }}
      aria-hidden={!open || undefined}
    >
      <div className="vl-collapse-inner">
        {rendered && <div className="vl-collapse-content">{children}</div>}
      </div>
    </div>
  )
}

export interface VlAccordionProps {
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
  headerRight?: ReactNode
  children?: ReactNode
  className?: string
}

export function VlAccordion({
  open: controlledOpen,
  onOpenChange,
  defaultOpen = false,
  title,
  count,
  icon,
  bordered = false,
  surface = 'surface',
  headerPadding,
  maintainState = true,
  headerRight,
  children,
  className = '',
}: VlAccordionProps) {
  const [internalOpen, setInternalOpen] = useState(controlledOpen ?? defaultOpen)
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen

  useEffect(() => {
    if (typeof controlledOpen === 'boolean') setInternalOpen(controlledOpen)
  }, [controlledOpen])

  const toggle = () => {
    const next = !isOpen
    if (controlledOpen === undefined) setInternalOpen(next)
    onOpenChange?.(next)
  }

  return (
    <div
      className={`vl-accordion shape-rect surf-${surface}${bordered ? ' bordered' : ''} ${className}`.trim()}
    >
      <button
        type="button"
        className="vl-accordion-head shape-rect"
        style={headerPadding ? { padding: headerPadding } : undefined}
        aria-expanded={isOpen}
        onClick={toggle}
      >
        <span className={`vl-accordion-chevron${isOpen ? ' rotated' : ''}`}>
          <VlIcon name="chevron-right" size={13} />
        </span>
        {icon && <VlIcon name={icon} size={14} className="vl-accordion-icon" />}
        <span className="vl-accordion-title">{title}</span>
        {headerRight !== undefined
          ? headerRight
          : count !== undefined && <span className="vl-accordion-count shape-pill">{count}</span>}
      </button>

      <VlCollapse open={isOpen} maintainState={maintainState}>
        <div className="vl-accordion-content">{children}</div>
      </VlCollapse>
    </div>
  )
}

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

export function VlTransitionSwitcher({
  activeKey,
  variant = 'fade-through',
  children,
  className = '',
}: {
  activeKey?: string | number
  variant?: VlTransitionVariant
  direction?: 1 | -1
  children: ReactNode
  className?: string
}) {
  const animClass = (() => {
    if (variant === 'none' || prefersReducedMotion()) return ''
    if (variant === 'panel-fade' || variant === 'panelFade') return 'vl-ts-view-panel-fade'
    if (variant === 'slide-fade-v' || variant === 'slideFadeV' || variant === 'slide-v') {
      return 'vl-ts-view-slide-v'
    }
    if (variant === 'slide-fade-h' || variant === 'slideFadeH' || variant === 'slide-h') {
      return 'vl-ts-view-slide-h'
    }
    return 'vl-ts-view-fade-through'
  })()

  return (
    <div className={`vl-transition-switcher ${className}`.trim()}>
      <div key={activeKey} data-transition={variant} className={animClass}>
        {children}
      </div>
    </div>
  )
}

// ─── FLIP Scope & Tiles ──────────────────────────────────────────────
export interface VlFlipScopeContext {
  register: (id: string, el: HTMLElement | null) => void
}

const FlipScopeContext = createContext<VlFlipScopeContext | null>(null)
export const VL_FLIP_SCOPE_KEY = FlipScopeContext

export function VlFlipListScope({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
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
export function VlGestureIgnoreZone({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div data-vl-gesture-ignore="true" data-no-drawer-gesture="" className={className}>
      {children}
    </div>
  )
}

export function VlHeaderDragIgnoreZone({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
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
    <VlCard title={title} extra={trailing} className={className}>
      {children}
    </VlCard>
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

export function VlContextBar({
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
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: 12.5,
        fontWeight: 600,
        marginBottom: 4,
      }}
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
      <span
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 12,
          color: 'var(--accent-info-text)',
          minWidth: 42,
        }}
      >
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
