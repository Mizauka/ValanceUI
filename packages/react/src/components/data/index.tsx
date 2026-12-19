import '../../styles/data-charts.css'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlBadge, VlButton, VlShape } from '../primitives'
import type { M3ShapeName } from '../../styles/m3Shapes'
import { useLocale } from '../../hooks/useLocale'
import { useThemeMode } from '../../hooks/useThemeMode'
import { useToast } from '../../hooks/useToast'
import { normalizeHex, pickInkForBackground } from '../../styles/colorEngine'

export {
  VlLineChart,
  type ChartPoint,
  type ChartMarkerPoint,
  type ChartSeriesInput,
  type ChartReferenceLine,
  type VlLineChartProps,
} from './VlLineChart'

// ─── VlProgress (1:1 Vue Parity: linear | ring/circular | morph) ─────
const MORPH_MILESTONES: M3ShapeName[] = [
  'circle',
  'cookie-4',
  'clover-4',
  'sunny',
  'flower',
  'cookie-9',
]

export function VlProgress({
  value = 0,
  max = 100,
  variant = 'linear',
  shape = 'pill',
  tone = 'primary',
  height = 6,
  ringSize,
  size = 48,
  ringStroke,
  strokeWidth = 4,
  indeterminate = false,
  showLabel = false,
  label,
  morphShapes,
  className = '',
}: {
  value?: number
  max?: number
  variant?: 'linear' | 'ring' | 'circular' | 'morph'
  shape?: 'pill' | 'rect'
  tone?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  height?: number
  ringSize?: number
  /** Alias for `ringSize` */
  size?: number
  ringStroke?: number
  /** Alias for `ringStroke` */
  strokeWidth?: number
  indeterminate?: boolean
  showLabel?: boolean
  label?: string
  morphShapes?: M3ShapeName[]
  color?: string
  className?: string
}) {
  const denom = max > 0 ? max : 100
  const clamped = Math.max(0, Math.min(100, (value / denom) * 100))
  const resolvedRingSize = ringSize ?? size
  const resolvedStroke = ringStroke ?? strokeWidth
  const radius = Math.max(4, (resolvedRingSize - resolvedStroke) / 2)
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - clamped / 100)

  if (variant === 'morph') {
    const list = morphShapes && morphShapes.length >= 2 ? morphShapes : MORPH_MILESTONES
    const scaled = (clamped / 100) * (list.length - 1)
    const idx = Math.min(list.length - 2, Math.floor(scaled))
    const from = list[idx] ?? 'circle'
    const to = list[idx + 1] ?? 'flower'
    const t = Math.max(0, Math.min(1, scaled - idx))

    return (
      <div
        className={`vl-progress-morph-wrap t-${tone}${indeterminate ? ' indeterminate' : ''} ${className}`.trim()}
        style={{ width: `${resolvedRingSize}px`, height: `${resolvedRingSize}px` }}
        role="progressbar"
        aria-valuenow={indeterminate ? undefined : Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <VlShape
          shape="soft-burst"
          morphTo={indeterminate ? undefined : 'sunny'}
          morphProgress={indeterminate ? 0 : clamped / 100}
          tone={tone}
          variant="soft"
          size={resolvedRingSize}
          className="vl-morph-halo"
        />
        {indeterminate ? (
          <VlShape
            autoMorph={morphShapes ?? MORPH_MILESTONES}
            cycleInterval={780}
            morphDuration={540}
            tone={tone}
            variant="solid"
            size={Math.round(resolvedRingSize * 0.68)}
            className="vl-morph-core"
          >
            {showLabel && <span className="vl-morph-label">···</span>}
          </VlShape>
        ) : (
          <VlShape
            shape={from}
            morphTo={to}
            morphProgress={t}
            spinDeg={Math.round(clamped * 2.4)}
            tone={tone}
            variant="solid"
            size={Math.round(resolvedRingSize * 0.68)}
            className="vl-morph-core"
          >
            {showLabel && <span className="vl-morph-label">{Math.round(clamped)}%</span>}
          </VlShape>
        )}
      </div>
    )
  }

  if (variant === 'ring' || variant === 'circular') {
    return (
      <div
        className={`vl-progress-ring-wrap t-${tone} ${className}`.trim()}
        style={{ width: `${resolvedRingSize}px`, height: `${resolvedRingSize}px` }}
        role="progressbar"
        aria-valuenow={indeterminate ? undefined : Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <svg
          width={resolvedRingSize}
          height={resolvedRingSize}
          viewBox={`0 0 ${resolvedRingSize} ${resolvedRingSize}`}
        >
          <circle
            className="vl-ring-bg"
            cx={resolvedRingSize / 2}
            cy={resolvedRingSize / 2}
            r={radius}
            strokeWidth={resolvedStroke}
            fill="none"
          />
          <circle
            className="vl-ring-fg"
            cx={resolvedRingSize / 2}
            cy={resolvedRingSize / 2}
            r={radius}
            strokeWidth={resolvedStroke}
            strokeDasharray={circumference}
            strokeDashoffset={indeterminate ? circumference * 0.72 : dashOffset}
            strokeLinecap="round"
            fill="none"
          />
        </svg>
        {showLabel && !indeterminate && (
          <span className="vl-ring-label">{Math.round(clamped)}%</span>
        )}
      </div>
    )
  }

  return (
    <div
      className={`vl-progress-linear-wrap t-${tone}${label ? ' has-header' : ''} ${className}`.trim()}
      role="progressbar"
      aria-valuenow={indeterminate ? undefined : Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {label && (
        <div className="vl-progress-header">
          <span className="vl-progress-title">{label}</span>
          {showLabel && !indeterminate && (
            <span className="vl-progress-label">{Math.round(clamped)}%</span>
          )}
        </div>
      )}
      <div
        className={`vl-progress-track ${shape === 'rect' ? 'shape-rect' : 'shape-pill'}`}
        style={{ height: `${height}px` }}
      >
        <div
          className={`vl-progress-fill ${shape === 'rect' ? 'shape-rect' : 'shape-pill'}${indeterminate ? ' indeterminate' : ''}`}
          style={indeterminate ? undefined : { width: `${clamped}%` }}
        />
      </div>
      {!label && showLabel && !indeterminate && (
        <span className="vl-progress-label">{Math.round(clamped)}%</span>
      )}
    </div>
  )
}

// ─── VlAlert & VlCalloutBanner ───────────────────────────────────────
const ALERT_ICON_MAP: Record<string, IconName> = {
  primary: 'sparkles',
  secondary: 'compass',
  info: 'info',
  tip: 'check-circle',
  success: 'check-circle',
  warning: 'warning',
  danger: 'alert-circle',
  neutral: 'info',
}

export function VlAlert({
  tone = 'info',
  title,
  icon,
  closable = false,
  onClose,
  children,
  className = '',
}: {
  tone?: 'primary' | 'secondary' | 'info' | 'tip' | 'success' | 'warning' | 'danger' | 'neutral'
  title?: string
  icon?: IconName
  closable?: boolean
  onClose?: () => void
  children?: ReactNode
  className?: string
}) {
  const { messages } = useLocale()
  const resolvedIcon = icon ?? ALERT_ICON_MAP[tone] ?? 'info'

  return (
    <div className={`vl-alert shape-rect t-${tone} ${className}`.trim()} role="note">
      <VlIcon name={resolvedIcon} size={16} className="vl-alert-icon" />
      <div className="vl-alert-body">
        {title && <div className="vl-alert-title">{title}</div>}
        <div className="vl-alert-content">{children}</div>
      </div>
      {closable && (
        <button
          type="button"
          className="vl-alert-close shape-circle"
          aria-label={messages.alert.closeLabel}
          onClick={onClose}
        >
          <VlIcon name="close" size={11} />
        </button>
      )}
    </div>
  )
}

export function VlCalloutBanner({
  tone = 'info',
  title,
  icon,
  children,
  className = '',
}: {
  tone?: 'primary' | 'secondary' | 'info' | 'tip' | 'success' | 'warning' | 'danger' | 'neutral'
  title?: string
  icon?: IconName
  children?: ReactNode
  className?: string
}) {
  return (
    <VlAlert tone={tone} title={title} icon={icon} className={className}>
      {children}
    </VlAlert>
  )
}

// ─── VlEmptyState (1:1 Vue Dual Concentric M3E Shapes) ───────────────
export function VlEmptyState({
  title,
  description,
  ctaLabel,
  ctaIcon,
  compact = false,
  shape = 'clover-4',
  morphShapes = ['clover-4', 'cookie-7', 'flower', 'puffy'],
  icon,
  tone = 'primary',
  action,
  onAction,
  className = '',
}: {
  title: string
  description?: string
  ctaLabel?: string
  ctaIcon?: IconName
  compact?: boolean
  shape?: M3ShapeName
  morphShapes?: M3ShapeName[]
  icon?: IconName
  tone?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  action?: ReactNode
  onAction?: () => void
  className?: string
}) {
  const innerTone =
    tone === 'primary' ? 'secondary' : tone === 'secondary' ? 'primary' : tone

  return (
    <div className={`vl-empty-state${compact ? ' compact' : ''} ${className}`.trim()}>
      <div className="vl-empty-mark" aria-hidden="true">
        <VlShape
          shape={shape}
          autoMorph={morphShapes}
          cycleInterval={2400}
          morphDuration={720}
          hoverShape="sunny"
          tone={tone}
          variant="soft"
          size={compact ? 56 : 68}
          interactive
          className="vl-empty-outer"
        >
          <VlShape
            shape={morphShapes[1] ?? 'cookie-7'}
            autoMorph={[...morphShapes].reverse()}
            cycleInterval={2400}
            morphDuration={720}
            tone={innerTone}
            variant="solid"
            size={compact ? 26 : 30}
          >
            <VlIcon name={icon ?? 'sparkles'} size={compact ? 12 : 14} />
          </VlShape>
        </VlShape>
      </div>

      <div className="vl-empty-title">{title}</div>
      {description && <div className="vl-empty-desc">{description}</div>}

      {(ctaLabel || action) && (
        <div className="vl-empty-action">
          {action ?? (
            <VlButton variant="primary" shape="pill" iconRight={ctaIcon} onClick={onAction}>
              {ctaLabel}
            </VlButton>
          )}
        </div>
      )}
    </div>
  )
}

// ─── VlSkeleton ──────────────────────────────────────────────────────
export function VlSkeleton({
  shape = 'pill',
  m3Shape = 'cookie-6',
  morphShapes,
  width = '100%',
  height = '14px',
  lines = 1,
  className = '',
}: {
  shape?: 'rect' | 'circle' | 'pill' | 'm3'
  m3Shape?: M3ShapeName
  morphShapes?: M3ShapeName[]
  width?: string
  height?: string
  lines?: number
  className?: string
}) {
  const shapeClass =
    shape === 'circle' ? 'shape-circle' : shape === 'rect' ? 'shape-rect' : 'shape-pill'

  if (lines > 1) {
    return (
      <div className={`vl-skeleton-stack ${className}`.trim()}>
        {Array.from({ length: lines }, (_, idx) => (
          <span
            key={idx}
            className={`vl-skeleton ${shapeClass}`}
            style={{ width: idx === lines - 1 ? '72%' : width, height }}
          />
        ))}
      </div>
    )
  }

  if (shape === 'm3') {
    return (
      <VlShape
        shape={m3Shape}
        autoMorph={morphShapes ?? ['cookie-6', 'clover-4', 'sunny']}
        cycleInterval={1600}
        morphDuration={500}
        tone="neutral"
        variant="soft"
        size={width}
        className={`vl-skeleton-m3 ${className}`.trim()}
      />
    )
  }

  return <span className={`vl-skeleton ${shapeClass} ${className}`.trim()} style={{ width, height }} />
}

// ─── VlTable ─────────────────────────────────────────────────────────
export interface TableColumn {
  key: string
  label: string
  align?: 'left' | 'center' | 'right'
  width?: string
}

export function VlTable({
  columns,
  rows,
  compact = false,
  striped = false,
  hoverable = true,
  renderCell,
  className = '',
}: {
  columns: TableColumn[]
  rows: Record<string, unknown>[]
  compact?: boolean
  striped?: boolean
  hoverable?: boolean
  renderCell?: (colKey: string, row: Record<string, unknown>, value: unknown, index: number) => ReactNode
  className?: string
}) {
  return (
    <div className={`vl-table-wrap shape-rect ${className}`.trim()}>
      <table
        className={`vl-table${compact ? ' compact' : ''}${striped ? ' striped' : ''}${hoverable ? ' hoverable' : ''}`}
      >
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} style={{ textAlign: col.align ?? 'left', width: col.width }}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rIdx) => (
            <tr key={rIdx}>
              {columns.map((col) => {
                const val = row[col.key]
                return (
                  <td key={col.key} style={{ textAlign: col.align ?? 'left' }}>
                    {renderCell ? renderCell(col.key, row, val, rIdx) : String(val ?? '')}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ─── VlStatTile, VlStripeMetricTile, VlMetricGrid ────────────────────
export function VlStatTile({
  title,
  label,
  value,
  subtitle,
  hint,
  badge,
  tone = 'primary',
  badgeTone = 'secondary',
  m3Shape,
  icon,
  className = '',
}: {
  title?: string
  /** Alias for `title` */
  label?: string
  value: string | number
  subtitle?: string
  /** Alias for `subtitle` */
  hint?: string
  badge?: string
  tone?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  badgeTone?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  m3Shape?: M3ShapeName
  icon?: IconName
  className?: string
}) {
  const resolvedTitle = title ?? label ?? ''
  const resolvedSub = subtitle ?? hint

  return (
    <div className={`vl-stat-tile shape-rect ${className}`.trim()}>
      <span className={`vl-stat-accent shape-rect t-${tone}`} aria-hidden="true" />
      <div className="vl-stat-head">
        <div className="vl-stat-title-group">
          {m3Shape && (
            <VlShape shape={m3Shape} hoverShape="sunny" tone={tone} variant="soft" size={24}>
              {icon && <VlIcon name={icon} size={11} />}
            </VlShape>
          )}
          <span className="vl-stat-name">{resolvedTitle}</span>
        </div>
        {badge && (
          <VlBadge tone={badgeTone} size="xs">
            {badge}
          </VlBadge>
        )}
      </div>
      <div className="vl-stat-value">{value}</div>
      {resolvedSub && <div className="vl-stat-sub">{resolvedSub}</div>}
    </div>
  )
}

export function VlStripeMetricTile({
  label,
  value,
  unit,
  color = 'var(--accent-primary)',
  className = '',
}: {
  label: string
  value: string | number
  unit?: string
  color?: string
  className?: string
}) {
  return (
    <div
      className={`vl-stat-tile shape-rect ${className}`.trim()}
      style={{ borderLeft: `4px solid ${color}` }}
    >
      <span className="vl-stat-name">{label}</span>
      <div className="vl-stat-value">
        {value}
        {unit && <span style={{ fontSize: 12, marginLeft: 4, color: 'var(--text-muted)' }}>{unit}</span>}
      </div>
    </div>
  )
}

export function VlMetricGrid({
  columns = 3,
  children,
  className = '',
}: {
  columns?: number
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={className}
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gap: 10,
      }}
    >
      {children}
    </div>
  )
}

// ─── VlColorSwatch (1:1 Vue Live Token Swatch Card) ──────────────────
export function VlColorSwatch({
  name,
  token,
  hex,
  description,
  onCopied,
  color,
  label,
  size = 22,
  onClick,
  className = '',
}: {
  name?: string
  token?: string
  hex?: string
  description?: string
  onCopied?: (payload: { token?: string; hex: string }) => void
  /** Legacy inline chip fallback */
  color?: string
  label?: string
  size?: number
  onClick?: () => void
  className?: string
}) {
  const { resolvedTheme, accentScheme, surfaceMode } = useThemeMode()
  const toast = useToast()
  const { messages } = useLocale()
  const swatchRef = useRef<HTMLSpanElement | null>(null)
  const [computedHex, setComputedHex] = useState('')

  const readColor = useCallback(() => {
    if (hex) {
      setComputedHex(normalizeHex(hex))
      return
    }
    if (typeof window === 'undefined' || !swatchRef.current) return
    const rgb = window.getComputedStyle(swatchRef.current).backgroundColor
    const m = rgb.match(/\d+/g)
    if (m && m.length >= 3) {
      const r = Number(m[0]).toString(16).padStart(2, '0')
      const g = Number(m[1]).toString(16).padStart(2, '0')
      const b = Number(m[2]).toString(16).padStart(2, '0')
      setComputedHex(`#${r}${g}${b}`.toUpperCase())
    } else {
      setComputedHex(rgb)
    }
  }, [hex])

  useEffect(() => {
    readColor()
    const timer = setTimeout(readColor, 30)
    return () => clearTimeout(timer)
  }, [readColor, resolvedTheme, accentScheme, surfaceMode, token])

  // Legacy inline chip mode when only `color` is passed without `name`/`token`
  if (!name && !token && color) {
    return (
      <span
        onClick={onClick}
        className={className}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          cursor: onClick ? 'pointer' : 'default',
        }}
      >
        <span
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            background: color,
            border: '1px solid var(--divider-strong)',
          }}
        />
        {label && <span style={{ fontSize: 12.5, fontFamily: 'var(--font-mono)' }}>{label}</span>}
      </span>
    )
  }

  const resolvedHex = hex ? normalizeHex(hex) : computedHex
  const blockStyle: CSSProperties = hex
    ? { backgroundColor: normalizeHex(hex), color: pickInkForBackground(normalizeHex(hex)) }
    : { backgroundColor: token ? `var(${token})` : (color ?? 'var(--bg-chip)') }

  const copyToken = async () => {
    onClick?.()
    const val = token ? `var(${token})` : resolvedHex
    try {
      await navigator.clipboard?.writeText(val)
      toast.success(messages.colorSwatch.copied(val, resolvedHex))
    } catch {
      toast.info(`${val} · ${resolvedHex}`)
    }
    onCopied?.({ token, hex: resolvedHex })
  }

  return (
    <button
      type="button"
      className={`vl-swatch-card shape-rect ${className}`.trim()}
      onClick={copyToken}
    >
      <span ref={swatchRef} className="vl-swatch-block shape-rect" style={blockStyle} />
      <span className="vl-swatch-meta">
        <strong className="vl-swatch-name">{name ?? label ?? token}</strong>
        {token && <code className="vl-swatch-token">{token}</code>}
        <span className="vl-swatch-hex">{resolvedHex || '—'}</span>
        {description && <span className="vl-swatch-desc">{description}</span>}
      </span>
    </button>
  )
}

export function VlAnimatedRowRemoval({
  visible = true,
  children,
  className = '',
}: {
  visible?: boolean
  children: ReactNode
  className?: string
}) {
  if (!visible) return null
  return <div className={className}>{children}</div>
}

// ─── VlTimeline & VlDayTimelineGroup (1:1 Vue Parity) ────────────────
export interface TimelineItem {
  id: string | number
  time: string
  title: string
  subtitle?: string
  badge?: string
  tone?: 'primary' | 'secondary' | 'neutral' | 'success' | 'warning' | 'danger' | 'info'
  icon?: IconName
  m3Shape?: M3ShapeName
  group?: string
  color?: string
}

export interface TimelineGroup {
  key?: string
  label?: string
  date?: string
  count?: number | string
  items: TimelineItem[]
}

export interface VlDayTimelineEntry {
  id: string
  time: string
  title: string
  subtitle?: string
  color?: string
}

export function VlDayTimelineGroup({
  date,
  entries,
  className = '',
}: {
  date: string
  entries: VlDayTimelineEntry[]
  className?: string
}) {
  return (
    <div className={className} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ fontSize: 13.5, fontWeight: 700, padding: '6px 0' }}>{date}</div>
      {entries.map((entry) => (
        <div
          key={entry.id}
          style={{
            display: 'flex',
            gap: 10,
            padding: '8px 10px',
            background: 'var(--bg-surface)',
            borderLeft: `3px solid ${entry.color ?? 'var(--accent-primary)'}`,
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 12,
              color: 'var(--accent-info-text)',
            }}
          >
            {entry.time}
          </span>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>{entry.title}</div>
            {entry.subtitle && (
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{entry.subtitle}</div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

export function VlTimeline({
  items = [],
  groups = [],
  activeId = null,
  clickable = true,
  tone = 'primary',
  emptyText,
  onSelect,
  renderContent,
  className = '',
}: {
  items?: TimelineItem[]
  groups?: TimelineGroup[]
  activeId?: string | number | null
  clickable?: boolean
  tone?: 'primary' | 'secondary'
  emptyText?: string
  onSelect?: (item: TimelineItem) => void
  renderContent?: (item: TimelineItem) => ReactNode
  className?: string
}) {
  const { messages } = useLocale()

  const resolvedGroups = useMemo<Array<{ key: string; label: string; count?: number | string; items: TimelineItem[] }>>(() => {
    if (groups.length > 0) {
      return groups.map((g, idx) => ({
        key: g.key ?? g.date ?? g.label ?? `g-${idx}`,
        label: g.label ?? g.date ?? '',
        count: g.count ?? g.items.length,
        items: g.items,
      }))
    }
    if (!items.length) return []
    const map = new Map<string, TimelineItem[]>()
    for (const item of items) {
      const k = item.group || messages.timeline.allGroup
      const list = map.get(k) ?? []
      list.push(item)
      map.set(k, list)
    }
    return Array.from(map.entries()).map(([label, grpItems]) => ({
      key: label,
      label,
      count: grpItems.length,
      items: grpItems,
    }))
  }, [groups, items, messages.timeline.allGroup])

  return (
    <div className={`vl-timeline t-${tone} ${className}`.trim()}>
      {resolvedGroups.length === 0 ? (
        <div className="vl-tl-empty">{emptyText ?? messages.timeline.emptyText}</div>
      ) : (
        resolvedGroups.map((grp) => (
          <section key={grp.key} className="vl-tl-group">
            <div className="vl-tl-head shape-rect">
              <span className="vl-tl-accent shape-rect" />
              <span className="vl-tl-date">{grp.label}</span>
              {grp.count !== undefined && (
                <span className="vl-tl-count shape-pill">{grp.count}</span>
              )}
            </div>

            <div className="vl-tl-rows">
              {grp.items.map((item) => {
                const isActive = activeId !== null && String(activeId) === String(item.id)
                const itemTone = item.tone ?? tone
                return (
                  <button
                    key={String(item.id)}
                    type="button"
                    className={`vl-tl-row shape-rect it-${itemTone}${isActive ? ' active' : ''}${clickable ? ' clickable' : ''}`}
                    disabled={!clickable}
                    onClick={() => clickable && onSelect?.(item)}
                  >
                    {item.m3Shape ? (
                      <VlShape
                        shape={item.m3Shape}
                        tone={itemTone}
                        variant="solid"
                        size={16}
                        className="vl-tl-shape"
                      />
                    ) : (
                      <span
                        className="vl-tl-bar shape-rect"
                        style={item.color ? { backgroundColor: item.color } : undefined}
                        aria-hidden="true"
                      />
                    )}
                    <span className="vl-tl-time">{item.time}</span>
                    {item.icon && <VlIcon name={item.icon} size={13} className="vl-tl-icon" />}
                    <span className="vl-tl-main">
                      <strong className="vl-tl-title">{item.title}</strong>
                      {item.subtitle && <small className="vl-tl-sub">{item.subtitle}</small>}
                      {renderContent?.(item)}
                    </span>
                    {item.badge && <span className="vl-tl-badge shape-pill">{item.badge}</span>}
                    {clickable && (
                      <VlIcon name="chevron-right" size={12} className="vl-tl-arrow" />
                    )}
                  </button>
                )
              })}
            </div>
          </section>
        ))
      )}
    </div>
  )
}
