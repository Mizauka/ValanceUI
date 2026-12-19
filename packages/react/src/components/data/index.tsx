import { useState, type ReactNode } from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlShape } from '../primitives'

// ─── VlProgress, VlAlert, VlCalloutBanner, VlEmptyState, VlSkeleton ──
export function VlProgress({
  value,
  max = 100,
  color,
  className = '',
}: {
  value: number
  max?: number
  color?: string
  className?: string
}) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1e-9, max)) * 100))
  return (
    <div role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className={`vl-progress-track ${className}`.trim()}>
      <div className="vl-progress-fill" style={{ width: `${pct}%`, background: color }} />
    </div>
  )
}

export function VlAlert({
  tone = 'info',
  title,
  icon,
  children,
  className = '',
}: {
  tone?: 'info' | 'success' | 'warning' | 'danger'
  title?: string
  icon?: IconName
  children?: ReactNode
  className?: string
}) {
  const defaultIcon: IconName =
    tone === 'success' ? 'check-circle' : tone === 'warning' ? 'warning' : tone === 'danger' ? 'alert-circle' : 'info'
  return (
    <div role="alert" className={`vl-alert t-${tone} ${className}`.trim()}>
      <VlIcon name={icon ?? defaultIcon} size={16} style={{ marginTop: 2 }} />
      <div style={{ flex: 1 }}>
        {title && <div style={{ fontWeight: 700, marginBottom: children ? 4 : 0 }}>{title}</div>}
        {children}
      </div>
    </div>
  )
}

export function VlCalloutBanner({
  tone = 'primary',
  icon = 'info',
  title,
  collapsible = false,
  defaultExpanded = true,
  footer,
  children,
  className = '',
}: {
  tone?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  icon?: IconName
  title?: string
  collapsible?: boolean
  defaultExpanded?: boolean
  footer?: ReactNode
  children?: ReactNode
  className?: string
}) {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const accentMap: Record<string, string> = {
    primary: 'var(--accent-primary)',
    secondary: 'var(--accent-secondary)',
    success: 'var(--accent-success)',
    warning: 'var(--accent-warning)',
    danger: 'var(--accent-danger)',
    info: 'var(--accent-info)',
    neutral: 'var(--divider-strong)',
  }
  return (
    <div
      className={className}
      style={{
        border: '1px solid var(--divider-hairline)',
        borderLeft: `3px solid ${accentMap[tone] ?? 'var(--accent-primary)'}`,
        background: 'var(--bg-surface)',
        padding: '12px 14px',
      }}
    >
      <div
        onClick={() => collapsible && setExpanded((v) => !v)}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, cursor: collapsible ? 'pointer' : 'default' }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13.5 }}>
          <VlIcon name={icon} size={16} style={{ color: accentMap[tone] }} />
          <span>{title}</span>
        </span>
        {collapsible && <VlIcon name={expanded ? 'chevron-up' : 'chevron-down'} size={14} />}
      </div>
      {expanded && (
        <>
          {children && <div style={{ marginTop: 8 }}>{children}</div>}
          {footer && <div style={{ marginTop: 10 }}>{footer}</div>}
        </>
      )}
    </div>
  )
}

export function VlEmptyState({
  title,
  description,
  icon = 'inbox',
  action,
  className = '',
}: {
  title: string
  description?: string
  icon?: IconName
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={className}
      style={{
        padding: '32px 20px',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
        background: 'var(--bg-surface)',
        border: '1px solid var(--divider-hairline)',
      }}
    >
      <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
        <VlShape shape="clover-4" size={48} fill="var(--accent-primary-soft)" />
        <VlIcon name={icon} size={20} style={{ position: 'absolute', color: 'var(--accent-primary-text)' }} />
      </div>
      <div style={{ fontSize: 15, fontWeight: 700 }}>{title}</div>
      {description && <div style={{ fontSize: 13, color: 'var(--text-secondary)', maxWidth: 320 }}>{description}</div>}
      {action}
    </div>
  )
}

export function VlSkeleton({
  width = '100%',
  height = 16,
  circle = false,
  className = '',
}: {
  width?: number | string
  height?: number | string
  circle?: boolean
  className?: string
}) {
  return (
    <div
      aria-hidden="true"
      className={`vl-skeleton ${className}`.trim()}
      style={{ width, height, borderRadius: circle ? '50%' : 0 }}
    />
  )
}

// ─── VlTable ─────────────────────────────────────────────────────────
export interface TableColumn<T extends Record<string, unknown> = Record<string, unknown>> {
  key: keyof T & string
  label: string
  render?: (value: T[keyof T], row: T) => ReactNode
}

export function VlTable<T extends Record<string, unknown>>({
  columns,
  rows,
  rowKey,
  className = '',
}: {
  columns: TableColumn<T>[]
  rows: T[]
  rowKey?: (row: T, index: number) => string | number
  className?: string
}) {
  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <table className={`vl-table ${className}`.trim()}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={rowKey ? rowKey(row, idx) : idx}>
              {columns.map((col) => (
                <td key={col.key}>
                  {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ─── Stat / Metric Tiles, Color Swatch, Row Removal ──────────────────
export function VlStatTile({
  label,
  value,
  hint,
  className = '',
}: {
  label: string
  value: string | number
  hint?: string
  className?: string
}) {
  return (
    <div className={`vl-card ${className}`.trim()}>
      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
      {hint && <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 4 }}>{hint}</div>}
    </div>
  )
}

export function VlStripeMetricTile({
  label,
  value,
  subtitle,
  color = 'var(--accent-primary)',
  className = '',
}: {
  label: string
  value: string | number
  subtitle?: string
  color?: string
  className?: string
}) {
  return (
    <div
      className={className}
      style={{
        padding: '10px 12px',
        background: 'var(--bg-surface)',
        border: '1px solid var(--divider-hairline)',
        borderLeft: `3px solid ${color}`,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 13.5 }}>{label}</span>
        <strong style={{ fontSize: 14, fontVariantNumeric: 'tabular-nums' }}>{value}</strong>
      </div>
      {subtitle && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{subtitle}</div>}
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

export function VlColorSwatch({
  color,
  label,
  size = 22,
  onClick,
  className = '',
}: {
  color: string
  label?: string
  size?: number
  onClick?: () => void
  className?: string
}) {
  return (
    <span
      onClick={onClick}
      className={className}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: onClick ? 'pointer' : 'default' }}
    >
      <span style={{ width: size, height: size, borderRadius: '50%', background: color, border: '1px solid var(--divider-strong)' }} />
      {label && <span style={{ fontSize: 12.5, fontFamily: 'var(--font-mono)' }}>{label}</span>}
    </span>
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

// ─── Timeline & Day Timeline Group ───────────────────────────────────
export interface TimelineItem {
  id: string
  time: string
  title: string
  subtitle?: string
  color?: string
}

export interface TimelineGroup {
  date: string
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
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--accent-info-text)' }}>
            {entry.time}
          </span>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>{entry.title}</div>
            {entry.subtitle && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{entry.subtitle}</div>}
          </div>
        </div>
      ))}
    </div>
  )
}

export function VlTimeline({ groups, className = '' }: { groups: TimelineGroup[]; className?: string }) {
  return (
    <div className={className} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {groups.map((g) => (
        <VlDayTimelineGroup key={g.date} date={g.date} entries={g.items} />
      ))}
    </div>
  )
}

// ─── VlLineChart ─────────────────────────────────────────────────────
export interface ChartPoint {
  x: number
  y: number
}

export interface ChartMarkerPoint {
  x: number
  y: number
  label?: string
  color?: string
}

export interface ChartSeriesInput {
  id: string
  label: string
  color?: string
  points: ChartPoint[]
}

export interface ChartReferenceLine {
  y: number
  label?: string
  color?: string
}

export function VlLineChart({
  series,
  markers = [],
  referenceLines = [],
  width = 520,
  height = 220,
  className = '',
}: {
  series: ChartSeriesInput[]
  markers?: ChartMarkerPoint[]
  referenceLines?: ChartReferenceLine[]
  width?: number
  height?: number
  className?: string
}) {
  const pad = { l: 36, r: 14, t: 14, b: 22 }
  const allPts = series.flatMap((s) => s.points)
  const minX = allPts.length ? Math.min(...allPts.map((p) => p.x)) : 0
  const maxX = allPts.length ? Math.max(...allPts.map((p) => p.x)) : 1
  const maxY = Math.max(1, ...allPts.map((p) => p.y), ...referenceLines.map((r) => r.y))
  const plotW = width - pad.l - pad.r
  const plotH = height - pad.t - pad.b

  const sx = (x: number) => pad.l + ((x - minX) / Math.max(1e-9, maxX - minX)) * plotW
  const sy = (y: number) => pad.t + plotH * (1 - Math.max(0, y) / maxY)

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      style={{ width: '100%', height: 'auto', display: 'block', background: 'var(--bg-editor)', border: '1px solid var(--divider-hairline)' }}
    >
      {[0, 0.5, 1].map((t) => (
        <line
          key={t}
          x1={pad.l}
          x2={width - pad.r}
          y1={pad.t + plotH * (1 - t)}
          y2={pad.t + plotH * (1 - t)}
          stroke="var(--divider-hairline)"
        />
      ))}
      {referenceLines.map((refLine, i) => (
        <line
          key={i}
          x1={pad.l}
          x2={width - pad.r}
          y1={sy(refLine.y)}
          y2={sy(refLine.y)}
          stroke={refLine.color ?? 'var(--accent-danger)'}
          strokeDasharray="4 3"
        />
      ))}
      {series.map((s, si) => {
        const d = s.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ')
        return (
          <path
            key={s.id}
            d={d}
            fill="none"
            stroke={s.color ?? `var(--chart-series-${(si % 6) + 1})`}
            strokeWidth={2}
          />
        )
      })}
      {markers.map((m, i) => (
        <circle
          key={i}
          cx={sx(m.x)}
          cy={sy(m.y)}
          r={4}
          fill={m.color ?? 'var(--accent-secondary)'}
          stroke="var(--bg-editor)"
          strokeWidth={1.5}
        />
      ))}
    </svg>
  )
}
