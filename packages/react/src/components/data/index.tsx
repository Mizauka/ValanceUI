import { useMemo, useState, type ReactNode } from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlShape } from '../primitives'
import { VlChartOverviewScrubber, VlChartTooltipDot } from '../charts'

// ─── VlProgress (Linear + Circular Ring + Indeterminate) ─────────────
export function VlProgress({
  value = 0,
  max = 100,
  variant = 'linear',
  tone = 'primary',
  indeterminate = false,
  showLabel = false,
  size = 44,
  strokeWidth = 4,
  color,
  className = '',
}: {
  value?: number
  max?: number
  variant?: 'linear' | 'circular'
  tone?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info'
  indeterminate?: boolean
  showLabel?: boolean
  size?: number
  strokeWidth?: number
  color?: string
  className?: string
}) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1e-9, max)) * 100))
  const resolvedColor = color ?? `var(--accent-${tone})`

  if (variant === 'circular') {
    const r = (size - strokeWidth) / 2
    const circ = 2 * Math.PI * r
    const dashOffset = circ * (1 - pct / 100)
    return (
      <span
        role="progressbar"
        aria-valuenow={indeterminate ? undefined : value}
        aria-valuemin={0}
        aria-valuemax={max}
        className={`vl-progress-ring${indeterminate ? ' is-indeterminate' : ''} ${className}`.trim()}
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--bg-chip)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={resolvedColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={indeterminate ? circ * 0.72 : dashOffset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{ transition: 'stroke-dashoffset 260ms var(--ease-decel)' }}
          />
        </svg>
        {showLabel && !indeterminate && (
          <span className="vl-progress-ring-label">{Math.round(pct)}%</span>
        )}
      </span>
    )
  }

  return (
    <div className={`vl-progress-wrap ${className}`.trim()}>
      <div
        role="progressbar"
        aria-valuenow={indeterminate ? undefined : value}
        aria-valuemin={0}
        aria-valuemax={max}
        className="vl-progress-track"
      >
        <div
          className={`vl-progress-fill${indeterminate ? ' is-indeterminate' : ''}`}
          style={{ width: indeterminate ? '38%' : `${pct}%`, background: resolvedColor }}
        />
      </div>
      {showLabel && !indeterminate && (
        <span className="vl-progress-label">{Math.round(pct)}%</span>
      )}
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
    tone === 'success'
      ? 'check-circle'
      : tone === 'warning'
        ? 'warning'
        : tone === 'danger'
          ? 'alert-circle'
          : 'info'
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
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          cursor: collapsible ? 'pointer' : 'default',
        }}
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
      {description && (
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', maxWidth: 320 }}>{description}</div>
      )}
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

// ─── VlTable (Sortable Columns + Interactive Row Click) ──────────────
export interface TableColumn<T extends Record<string, unknown> = Record<string, unknown>> {
  key: keyof T & string
  label: string
  sortable?: boolean
  align?: 'left' | 'right' | 'center'
  render?: (value: T[keyof T], row: T) => ReactNode
}

export function VlTable<T extends Record<string, unknown>>({
  columns,
  rows,
  rowKey,
  onRowClick,
  emptyText = 'No data',
  className = '',
}: {
  columns: TableColumn<T>[]
  rows: T[]
  rowKey?: (row: T, index: number) => string | number
  onRowClick?: (row: T) => void
  emptyText?: string
  className?: string
}) {
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null)

  const sortedRows = useMemo(() => {
    if (!sort) return rows
    const next = [...rows]
    next.sort((a, b) => {
      const av = a[sort.key]
      const bv = b[sort.key]
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av ?? '').localeCompare(String(bv ?? ''))
      return sort.dir === 'asc' ? cmp : -cmp
    })
    return next
  }, [rows, sort])

  const toggleSort = (key: string) => {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: 'asc' }
      if (prev.dir === 'asc') return { key, dir: 'desc' }
      return null
    })
  }

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <table className={`vl-table ${className}`.trim()}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                style={{ textAlign: col.align ?? 'left', cursor: col.sortable ? 'pointer' : undefined }}
                onClick={() => col.sortable && toggleSort(col.key)}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span>{col.label}</span>
                  {col.sortable && sort?.key === col.key && (
                    <VlIcon name={sort.dir === 'asc' ? 'chevron-up' : 'chevron-down'} size={12} />
                  )}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedRows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>
                {emptyText}
              </td>
            </tr>
          ) : (
            sortedRows.map((row, idx) => (
              <tr
                key={rowKey ? rowKey(row, idx) : idx}
                className={onRowClick ? 'is-clickable' : undefined}
                onClick={() => onRowClick?.(row)}
              >
                {columns.map((col) => (
                  <td key={col.key} style={{ textAlign: col.align ?? 'left' }}>
                    {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                  </td>
                ))}
              </tr>
            ))
          )}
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
      <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </div>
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

// ─── VlLineChart (Interactive Crosshair, Confidence Bands, Scrubber) ─
export interface ChartPoint {
  x: number
  y: number
  yLow?: number
  yHigh?: number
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
  unit?: string
  fill?: boolean
  dashed?: boolean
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
  width = 560,
  height = 220,
  yUnit = '',
  xFormatter,
  yFormatter,
  showScrubber = false,
  showLegend = true,
  className = '',
}: {
  series: ChartSeriesInput[]
  markers?: ChartMarkerPoint[]
  referenceLines?: ChartReferenceLine[]
  width?: number
  height?: number
  yUnit?: string
  xFormatter?: (x: number) => string
  yFormatter?: (y: number) => string
  showScrubber?: boolean
  showLegend?: boolean
  className?: string
}) {
  const [range, setRange] = useState<[number, number]>([0, 1])
  const [hoverX, setHoverX] = useState<number | null>(null)

  const pad = { l: 42, r: 16, t: 16, b: 26 }
  const allPts = series.flatMap((s) => s.points)
  const fullMinX = allPts.length ? Math.min(...allPts.map((p) => p.x)) : 0
  const fullMaxX = allPts.length ? Math.max(...allPts.map((p) => p.x)) : 1
  const spanX = Math.max(1e-9, fullMaxX - fullMinX)
  const viewMinX = fullMinX + spanX * range[0]
  const viewMaxX = fullMinX + spanX * range[1]

  const maxY = Math.max(
    1,
    ...allPts.map((p) => Math.max(p.y, p.yHigh ?? p.y)),
    ...referenceLines.map((r) => r.y),
  )
  const plotW = width - pad.l - pad.r
  const plotH = height - pad.t - pad.b

  const sx = (x: number) => pad.l + ((x - viewMinX) / Math.max(1e-9, viewMaxX - viewMinX)) * plotW
  const sy = (y: number) => pad.t + plotH * (1 - Math.max(0, y) / maxY)

  const interpolateY = (pts: ChartPoint[], targetX: number): number | null => {
    if (pts.length === 0) return null
    if (targetX <= pts[0]!.x) return pts[0]!.y
    if (targetX >= pts[pts.length - 1]!.x) return pts[pts.length - 1]!.y
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]!
      const b = pts[i + 1]!
      if (targetX >= a.x && targetX <= b.x) {
        const t = (targetX - a.x) / Math.max(1e-9, b.x - a.x)
        return a.y + (b.y - a.y) * t
      }
    }
    return null
  }

  const fmtX = (x: number) => (xFormatter ? xFormatter(x) : x.toFixed(1))
  const fmtY = (y: number) => (yFormatter ? yFormatter(y) : `${y.toFixed(1)}${yUnit ? ` ${yUnit}` : ''}`)

  const hoverReadouts = useMemo(() => {
    if (hoverX === null) return []
    return series.map((s, si) => {
      const y = interpolateY(s.points, hoverX)
      return {
        id: s.id,
        label: s.label,
        color: s.color ?? `var(--chart-series-${(si % 6) + 1})`,
        y,
        unit: s.unit ?? yUnit,
      }
    })
  }, [hoverX, series, yUnit])

  const yTicks = [0, 0.25, 0.5, 0.75, 1]
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => viewMinX + (viewMaxX - viewMinX) * t)

  return (
    <div className={`vl-linechart ${className}`.trim()}>
      {(showLegend || hoverX !== null) && (
        <div className="vl-linechart-telemetry">
          {hoverX !== null ? (
            <>
              <span className="vl-linechart-xval">{fmtX(hoverX)}</span>
              {hoverReadouts.map((r) => (
                <span key={r.id} className="vl-linechart-item">
                  <VlChartTooltipDot color={r.color} />
                  <span>{r.label}</span>
                  <strong>{r.y !== null ? `${r.y.toFixed(1)}${r.unit ? ` ${r.unit}` : ''}` : '—'}</strong>
                </span>
              ))}
            </>
          ) : (
            series.map((s, si) => (
              <span key={s.id} className="vl-linechart-item">
                <VlChartTooltipDot color={s.color ?? `var(--chart-series-${(si % 6) + 1})`} />
                <span>{s.label}</span>
              </span>
            ))
          )}
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="vl-linechart-svg"
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          if (rect.width <= 0) return
          const svgX = ((e.clientX - rect.left) / rect.width) * width
          const u = Math.max(0, Math.min(1, (svgX - pad.l) / Math.max(1, plotW)))
          setHoverX(viewMinX + u * (viewMaxX - viewMinX))
        }}
        onPointerLeave={() => setHoverX(null)}
      >
        <defs>
          <clipPath id="vl-chart-plot-clip">
            <rect x={pad.l} y={pad.t - 4} width={plotW} height={plotH + 8} />
          </clipPath>
        </defs>

        {yTicks.map((t) => {
          const yPx = pad.t + plotH * (1 - t)
          return (
            <g key={t}>
              <line x1={pad.l} x2={width - pad.r} y1={yPx} y2={yPx} stroke="var(--divider-hairline)" />
              <text
                x={pad.l - 6}
                y={yPx + 3}
                textAnchor="end"
                fontSize={10}
                fill="var(--text-muted)"
                fontFamily="var(--font-mono)"
              >
                {Math.round(maxY * t)}
              </text>
            </g>
          )
        })}

        {xTicks.map((xv, i) => (
          <text
            key={i}
            x={sx(xv)}
            y={height - 6}
            textAnchor={i === 0 ? 'start' : i === xTicks.length - 1 ? 'end' : 'middle'}
            fontSize={10}
            fill="var(--text-muted)"
            fontFamily="var(--font-mono)"
          >
            {fmtX(xv)}
          </text>
        ))}

        <g clipPath="url(#vl-chart-plot-clip)">
          {referenceLines.map((refLine, i) => (
            <g key={i}>
              <line
                x1={pad.l}
                x2={width - pad.r}
                y1={sy(refLine.y)}
                y2={sy(refLine.y)}
                stroke={refLine.color ?? 'var(--accent-danger)'}
                strokeDasharray="4 3"
              />
              {refLine.label && (
                <text
                  x={width - pad.r - 4}
                  y={sy(refLine.y) - 4}
                  textAnchor="end"
                  fontSize={10}
                  fontWeight={700}
                  fill={refLine.color ?? 'var(--accent-danger)'}
                >
                  {refLine.label}
                </text>
              )}
            </g>
          ))}

          {series.map((s, si) => {
            if (s.points.length === 0) return null
            const strokeColor = s.color ?? `var(--chart-series-${(si % 6) + 1})`
            const lineD = s.points
              .map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`)
              .join(' ')

            const hasBand = s.points.some((p) => p.yLow !== undefined && p.yHigh !== undefined)
            const bandD = hasBand
              ? [
                  ...s.points.map(
                    (p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x).toFixed(1)},${sy(p.yHigh ?? p.y).toFixed(1)}`,
                  ),
                  ...[...s.points]
                    .reverse()
                    .map((p) => `L${sx(p.x).toFixed(1)},${sy(p.yLow ?? p.y).toFixed(1)}`),
                  'Z',
                ].join(' ')
              : null

            const areaD = s.fill
              ? `${lineD} L${sx(s.points[s.points.length - 1]!.x).toFixed(1)},${sy(0).toFixed(1)} L${sx(s.points[0]!.x).toFixed(1)},${sy(0).toFixed(1)} Z`
              : null

            return (
              <g key={s.id}>
                {bandD && <path d={bandD} fill={strokeColor} fillOpacity={0.14} />}
                {areaD && <path d={areaD} fill={strokeColor} fillOpacity={0.12} />}
                <path
                  d={lineD}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={2}
                  strokeDasharray={s.dashed ? '5 4' : undefined}
                />
              </g>
            )
          })}

          {markers.map((m, i) => (
            <g key={i}>
              <line
                x1={sx(m.x)}
                x2={sx(m.x)}
                y1={sy(m.y)}
                y2={sy(0)}
                stroke={m.color ?? 'var(--accent-secondary)'}
                strokeDasharray="2 2"
                strokeOpacity={0.6}
              />
              <circle
                cx={sx(m.x)}
                cy={sy(m.y)}
                r={4.2}
                fill={m.color ?? 'var(--accent-secondary)'}
                stroke="var(--bg-editor)"
                strokeWidth={1.5}
              />
            </g>
          ))}

          {hoverX !== null && (
            <g>
              <line
                x1={sx(hoverX)}
                x2={sx(hoverX)}
                y1={pad.t}
                y2={pad.t + plotH}
                stroke="var(--divider-strong)"
                strokeDasharray="3 2"
              />
              {hoverReadouts.map(
                (r) =>
                  r.y !== null && (
                    <circle
                      key={r.id}
                      cx={sx(hoverX)}
                      cy={sy(r.y)}
                      r={4}
                      fill={r.color}
                      stroke="var(--bg-editor)"
                      strokeWidth={1.5}
                    />
                  ),
              )}
            </g>
          )}
        </g>
      </svg>

      {showScrubber && (
        <div style={{ marginTop: 6 }}>
          <VlChartOverviewScrubber start={range[0]} end={range[1]} onChange={setRange} />
        </div>
      )}
    </div>
  )
}
