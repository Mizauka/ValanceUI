import { defineVlComponent, VlProp } from '../../kernel/component'
import { signal } from '../../kernel/signal'
import { cx, domRef, rawEvent, vl, type VlStyle } from '../../kernel/vnode'
import { getVlMessages } from '../../stores/localeStore'
import {
  accentSchemeSignal,
  resolvedThemeSignal,
  surfaceModeSignal,
} from '../../stores/themeStore'
import { toastActions } from '../../stores/toastStore'
import { normalizeHex, pickInkForBackground } from '../../styles/colorEngine'
import type { M3ShapeName } from '../../styles/m3Shapes'
import { prefersReducedMotion, scaledDuration } from '../../styles/motion'
import type { IconName } from '../icons/iconRegistry'
import { VlIcon } from '../icons/VlIcon'
import { VlCollapse, VlPillBadge } from '../layout'
import { VlBadge, VlButton, VlIconButton, VlShape } from '../primitives'

export {
  VlLineChart,
  type ChartPoint,
  type ChartMarkerPoint,
  type ChartSeriesInput,
  type ChartReferenceLine,
  type VlLineChartProps,
} from './VlLineChart'

// ─── VlProgress ──────────────────────────────────────────────────────
const MORPH_MILESTONES: M3ShapeName[] = [
  'circle',
  'cookie-4',
  'clover-4',
  'sunny',
  'flower',
  'cookie-9',
]

export interface VlProgressProps {
  value?: number
  max?: number
  variant?: 'linear' | 'ring' | 'circular' | 'morph'
  shape?: 'pill' | 'rect'
  tone?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  height?: number
  ringSize?: number
  size?: number
  ringStroke?: number
  strokeWidth?: number
  indeterminate?: boolean
  showLabel?: boolean
  label?: string
  morphShapes?: M3ShapeName[]
  color?: string
  className?: string
}

export const VlProgress = defineVlComponent<VlProgressProps>({
  name: 'VlProgress',
  props: {
    value: 0,
    max: 100,
    variant: VlProp.def<'linear' | 'ring' | 'circular' | 'morph'>('linear'),
    shape: VlProp.def<'pill' | 'rect'>('pill'),
    tone: VlProp.def<
      'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
    >('primary'),
    height: 6,
    ringSize: VlProp.optional<number>(),
    size: 48,
    ringStroke: VlProp.optional<number>(),
    strokeWidth: 4,
    indeterminate: false,
    showLabel: false,
    label: VlProp.optional<string>(),
    morphShapes: VlProp.optional<M3ShapeName[]>(),
    color: VlProp.optional<string>(),
    className: '',
  },
  setup(ctx) {
    return () => {
      const value = ctx.props.value ?? 0
      const max = ctx.props.max ?? 100
      const denom = max > 0 ? max : 100
      const clamped = Math.max(0, Math.min(100, (value / denom) * 100))
      const tone = ctx.props.tone ?? 'primary'
      const variant = ctx.props.variant ?? 'linear'
      const indeterminate = Boolean(ctx.props.indeterminate)
      const showLabel = Boolean(ctx.props.showLabel)
      const resolvedRingSize = ctx.props.ringSize ?? ctx.props.size ?? 48
      const resolvedStroke = ctx.props.ringStroke ?? ctx.props.strokeWidth ?? 4
      const radius = Math.max(4, (resolvedRingSize - resolvedStroke) / 2)
      const circumference = 2 * Math.PI * radius
      const dashOffset = circumference * (1 - clamped / 100)

      if (variant === 'morph') {
        const list =
          ctx.props.morphShapes && ctx.props.morphShapes.length >= 2
            ? ctx.props.morphShapes
            : MORPH_MILESTONES
        const scaled = (clamped / 100) * (list.length - 1)
        const idx = Math.min(list.length - 2, Math.floor(scaled))
        const from = list[idx] ?? 'circle'
        const to = list[idx + 1] ?? 'flower'
        const t = Math.max(0, Math.min(1, scaled - idx))

        return (
          <div
            class={cx(
              'vl-progress-morph-wrap',
              `t-${tone}`,
              indeterminate && 'indeterminate',
              ctx.props.className,
            )}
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
                autoMorph={ctx.props.morphShapes ?? MORPH_MILESTONES}
                cycleInterval={780}
                morphDuration={540}
                tone={tone}
                variant="solid"
                size={Math.round(resolvedRingSize * 0.68)}
                className="vl-morph-core"
              >
                {showLabel ? <span class="vl-morph-label">···</span> : null}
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
                {showLabel ? (
                  <span class="vl-morph-label">{Math.round(clamped)}%</span>
                ) : null}
              </VlShape>
            )}
          </div>
        )
      }

      if (variant === 'ring' || variant === 'circular') {
        return (
          <div
            class={cx('vl-progress-ring-wrap', `t-${tone}`, ctx.props.className)}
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
                class="vl-ring-bg"
                cx={resolvedRingSize / 2}
                cy={resolvedRingSize / 2}
                r={radius}
                strokeWidth={resolvedStroke}
                fill="none"
              />
              <circle
                class="vl-ring-fg"
                cx={resolvedRingSize / 2}
                cy={resolvedRingSize / 2}
                r={radius}
                strokeWidth={resolvedStroke}
                strokeDasharray={circumference}
                strokeDashoffset={indeterminate ? circumference * 0.72 : dashOffset}
                strokeLinecap="round"
                fill="none"
                style={ctx.props.color ? { stroke: ctx.props.color } : undefined}
              />
            </svg>
            {showLabel && !indeterminate ? (
              <span class="vl-ring-label">{Math.round(clamped)}%</span>
            ) : null}
          </div>
        )
      }

      const shapeClass = ctx.props.shape === 'rect' ? 'shape-rect' : 'shape-pill'
      return (
        <div
          class={cx(
            'vl-progress-linear-wrap',
            `t-${tone}`,
            ctx.props.label && 'has-header',
            ctx.props.className,
          )}
          role="progressbar"
          aria-valuenow={indeterminate ? undefined : Math.round(clamped)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          {ctx.props.label ? (
            <div class="vl-progress-header">
              <span class="vl-progress-title">{ctx.props.label}</span>
              {showLabel && !indeterminate ? (
                <span class="vl-progress-label">{Math.round(clamped)}%</span>
              ) : null}
            </div>
          ) : null}
          <div
            class={cx('vl-progress-track', shapeClass)}
            style={{ height: `${ctx.props.height ?? 6}px` }}
          >
            <div
              class={cx('vl-progress-fill', shapeClass, indeterminate && 'indeterminate')}
              style={{
                ...(indeterminate ? {} : { width: `${clamped}%` }),
                ...(ctx.props.color ? { backgroundColor: ctx.props.color } : {}),
              }}
            />
          </div>
          {!ctx.props.label && showLabel && !indeterminate ? (
            <span class="vl-progress-label">{Math.round(clamped)}%</span>
          ) : null}
        </div>
      )
    }
  },
})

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

export interface VlAlertProps {
  tone?: 'primary' | 'secondary' | 'info' | 'tip' | 'success' | 'warning' | 'danger' | 'neutral'
  title?: string
  icon?: IconName
  closable?: boolean
  onClose?: () => void
  children?: any
  className?: string
}

export const VlAlert = defineVlComponent<VlAlertProps>({
  name: 'VlAlert',
  props: {
    tone: VlProp.def<
      'primary' | 'secondary' | 'info' | 'tip' | 'success' | 'warning' | 'danger' | 'neutral'
    >('info'),
    title: VlProp.optional<string>(),
    icon: VlProp.optional<IconName>(),
    closable: false,
    className: '',
  },
  emits: ['close'],
  setup(ctx) {
    return () => {
      const messages = getVlMessages()
      const tone = ctx.props.tone ?? 'info'
      const resolvedIcon = ctx.props.icon ?? ALERT_ICON_MAP[tone] ?? 'info'

      return (
        <div class={cx('vl-alert shape-rect', `t-${tone}`, ctx.props.className)} role="note">
          <VlIcon name={resolvedIcon} size={16} className="vl-alert-icon" />
          <div class="vl-alert-body">
            {ctx.props.title ? <div class="vl-alert-title">{ctx.props.title}</div> : null}
            <div class="vl-alert-content">{ctx.slot('default')}</div>
          </div>
          {ctx.props.closable ? (
            <button
              type="button"
              class="vl-alert-close shape-circle"
              aria-label={messages.alert.closeLabel}
              onClick={() => ctx.emit('close')}
            >
              <VlIcon name="close" size={11} />
            </button>
          ) : null}
        </div>
      )
    }
  },
})

const CALLOUT_TONE_COLOR_MAP: Record<string, string> = {
  primary: 'var(--accent-primary)',
  secondary: 'var(--accent-secondary)',
  tip: 'var(--accent-secondary)',
  success: 'var(--accent-success)',
  warning: 'var(--accent-warning)',
  danger: 'var(--accent-danger)',
  info: 'var(--accent-info)',
  neutral: 'var(--divider-strong)',
}

export interface VlCalloutBannerProps {
  accentColor?: string
  tone?: 'primary' | 'secondary' | 'info' | 'tip' | 'success' | 'warning' | 'danger' | 'neutral'
  icon?: IconName
  title?: string
  backgroundAlpha?: number
  collapsible?: boolean
  expanded?: boolean
  onExpandedChange?: (val: boolean) => void
  onToggle?: (val: boolean) => void
  countLabel?: string
  trailing?: any
  footer?: any
  children?: any
  className?: string
}

export const VlCalloutBanner = defineVlComponent<VlCalloutBannerProps>({
  name: 'VlCalloutBanner',
  props: {
    accentColor: VlProp.optional<string>(),
    tone: VlProp.def<
      'primary' | 'secondary' | 'info' | 'tip' | 'success' | 'warning' | 'danger' | 'neutral'
    >('info'),
    icon: VlProp.optional<IconName>(),
    title: VlProp.optional<string>(),
    backgroundAlpha: 0.08,
    collapsible: false,
    expanded: VlProp.bool(true),
    countLabel: VlProp.optional<string>(),
    className: '',
  },
  emits: ['update:expanded', 'toggle'],
  slots: ['trailing', 'footer'],
  setup(ctx) {
    const expandedModel = ctx.model<boolean>({
      prop: 'expanded',
      defaultValue: true,
      vueEvent: 'update:expanded',
      reactEvent: 'onExpandedChange',
    })

    function handleHeaderClick() {
      if (!ctx.props.collapsible) return
      const next = !expandedModel.value
      expandedModel.set(next)
      ctx.emit('toggle', next)
    }

    return () => {
      const tone = ctx.props.tone ?? 'info'
      const resolvedAccent =
        ctx.props.accentColor ?? CALLOUT_TONE_COLOR_MAP[tone] ?? 'var(--accent-info)'
      const pct = Math.round(Math.max(0, Math.min(1, ctx.props.backgroundAlpha ?? 0.08)) * 100)
      const collapsible = Boolean(ctx.props.collapsible)
      const isExpanded = Boolean(expandedModel.value)
      const showHead =
        Boolean(ctx.props.title || ctx.props.icon || collapsible) || ctx.hasSlot('trailing')

      return (
        <div
          class={cx('vl-callout-banner shape-rect', ctx.props.className)}
          style={{
            '--vl-callout-accent': resolvedAccent,
            '--vl-callout-bg-pct': `${pct}%`,
          }}
        >
          {showHead ? (
            <div
              class={cx('vl-callout-head', collapsible && 'is-clickable')}
              role={collapsible ? 'button' : undefined}
              tabIndex={collapsible ? 0 : undefined}
              aria-expanded={collapsible ? isExpanded : undefined}
              onClick={handleHeaderClick}
              onKeydown={(ev: KeyboardEvent) => {
                if (!collapsible) return
                const e = rawEvent<KeyboardEvent>(ev)
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  handleHeaderClick()
                }
              }}
            >
              {ctx.props.icon ? (
                <VlIcon name={ctx.props.icon} size={13} className="vl-callout-icon" />
              ) : null}
              {ctx.props.title ? <span class="vl-callout-title">{ctx.props.title}</span> : null}
              {ctx.props.countLabel ? (
                <span class="vl-callout-count">{ctx.props.countLabel}</span>
              ) : null}
              {ctx.slot('trailing')}
              {collapsible ? (
                <VlIcon
                  name="chevron-down"
                  size={12}
                  className={cx('vl-callout-chevron', isExpanded && 'rotated')}
                />
              ) : null}
            </div>
          ) : null}

          {collapsible ? (
            <VlCollapse open={isExpanded}>
              <div class="vl-callout-body">{ctx.slot('default')}</div>
            </VlCollapse>
          ) : (
            <div class="vl-callout-body">{ctx.slot('default')}</div>
          )}

          {ctx.hasSlot('footer') ? (
            <div>
              <div class="vl-callout-divider" />
              <div class="vl-callout-footer">{ctx.slot('footer')}</div>
            </div>
          ) : null}
        </div>
      )
    }
  },
})

// ─── VlEmptyState ────────────────────────────────────────────────────
export interface VlEmptyStateProps {
  title: string
  description?: string
  ctaLabel?: string
  ctaIcon?: IconName
  compact?: boolean
  shape?: M3ShapeName
  morphShapes?: M3ShapeName[]
  icon?: IconName
  tone?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  action?: any
  onAction?: () => void
  className?: string
}

export const VlEmptyState = defineVlComponent<VlEmptyStateProps>({
  name: 'VlEmptyState',
  props: {
    title: '',
    description: VlProp.optional<string>(),
    ctaLabel: VlProp.optional<string>(),
    ctaIcon: VlProp.optional<IconName>(),
    compact: false,
    shape: VlProp.def<M3ShapeName>('clover-4'),
    morphShapes: VlProp.def<M3ShapeName[]>(() => ['clover-4', 'cookie-7', 'flower', 'puffy']),
    icon: VlProp.optional<IconName>(),
    tone: VlProp.def<
      'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
    >('primary'),
    className: '',
  },
  emits: ['action'],
  slots: ['action'],
  setup(ctx) {
    return () => {
      const tone = ctx.props.tone ?? 'primary'
      const innerTone =
        tone === 'primary' ? 'secondary' : tone === 'secondary' ? 'primary' : tone
      const compact = Boolean(ctx.props.compact)
      const morphShapes = ctx.props.morphShapes ?? ['clover-4', 'cookie-7', 'flower', 'puffy']

      return (
        <div class={cx('vl-empty-state', compact && 'compact', ctx.props.className)}>
          <div class="vl-empty-mark" aria-hidden="true">
            <VlShape
              shape={ctx.props.shape ?? 'clover-4'}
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
                <VlIcon name={ctx.props.icon ?? 'sparkles'} size={compact ? 12 : 14} />
              </VlShape>
            </VlShape>
          </div>

          <div class="vl-empty-title">{ctx.props.title}</div>
          {ctx.props.description ? (
            <div class="vl-empty-desc">{ctx.props.description}</div>
          ) : null}

          {ctx.props.ctaLabel || ctx.hasSlot('action') ? (
            <div class="vl-empty-action">
              {ctx.hasSlot('action') ? (
                ctx.slot('action')
              ) : (
                <VlButton
                  variant="primary"
                  shape="pill"
                  iconRight={ctx.props.ctaIcon}
                  onClick={() => ctx.emit('action')}
                >
                  {ctx.props.ctaLabel}
                </VlButton>
              )}
            </div>
          ) : null}
        </div>
      )
    }
  },
})

// ─── VlSkeleton ──────────────────────────────────────────────────────
export interface VlSkeletonProps {
  shape?: 'rect' | 'circle' | 'pill' | 'm3'
  m3Shape?: M3ShapeName
  morphShapes?: M3ShapeName[]
  width?: string
  height?: string
  lines?: number
  className?: string
}

export const VlSkeleton = defineVlComponent<VlSkeletonProps>({
  name: 'VlSkeleton',
  props: {
    shape: VlProp.def<'rect' | 'circle' | 'pill' | 'm3'>('pill'),
    m3Shape: VlProp.def<M3ShapeName>('cookie-6'),
    morphShapes: VlProp.optional<M3ShapeName[]>(),
    width: '100%',
    height: '14px',
    lines: 1,
    className: '',
  },
  setup(ctx) {
    return () => {
      const shape = ctx.props.shape ?? 'pill'
      const shapeClass =
        shape === 'circle' ? 'shape-circle' : shape === 'rect' ? 'shape-rect' : 'shape-pill'
      const lines = ctx.props.lines ?? 1
      const width = ctx.props.width ?? '100%'
      const height = ctx.props.height ?? '14px'

      if (lines > 1) {
        return (
          <div class={cx('vl-skeleton-stack', ctx.props.className)}>
            {Array.from({ length: lines }, (_, idx) => (
              <span
                key={idx}
                class={cx('vl-skeleton', shapeClass)}
                style={{ width: idx === lines - 1 ? '72%' : width, height }}
              />
            ))}
          </div>
        )
      }

      if (shape === 'm3') {
        return (
          <VlShape
            shape={ctx.props.m3Shape ?? 'cookie-6'}
            autoMorph={ctx.props.morphShapes ?? ['cookie-6', 'clover-4', 'sunny']}
            cycleInterval={1600}
            morphDuration={500}
            tone="neutral"
            variant="soft"
            size={width}
            className={cx('vl-skeleton-m3', ctx.props.className)}
          />
        )
      }

      return (
        <span
          class={cx('vl-skeleton', shapeClass, ctx.props.className)}
          style={{ width, height }}
        />
      )
    }
  },
})

// ─── VlTable ─────────────────────────────────────────────────────────
export interface TableColumn {
  key: string
  label: string
  align?: 'left' | 'center' | 'right'
  width?: string
}

export interface VlTableProps {
  columns: TableColumn[]
  rows: Record<string, unknown>[]
  compact?: boolean
  striped?: boolean
  hoverable?: boolean
  renderCell?: (
    colKey: string,
    row: Record<string, unknown>,
    value: unknown,
    index: number,
  ) => any
  className?: string
}

export const VlTable = defineVlComponent<VlTableProps>({
  name: 'VlTable',
  props: {
    columns: VlProp.def<TableColumn[]>(() => []),
    rows: VlProp.def<Record<string, unknown>[]>(() => []),
    compact: false,
    striped: false,
    hoverable: true,
    renderCell: VlProp.optional<
      (colKey: string, row: Record<string, unknown>, value: unknown, index: number) => any
    >(),
    className: '',
  },
  setup(ctx) {
    return () => {
      const columns = ctx.props.columns ?? []
      const rows = ctx.props.rows ?? []
      const renderCellFn = ctx.rawProps.renderCell

      return (
        <div class={cx('vl-table-wrap shape-rect', ctx.props.className)}>
          <table
            class={cx(
              'vl-table',
              ctx.props.compact && 'compact',
              ctx.props.striped && 'striped',
              (ctx.props.hoverable ?? true) && 'hoverable',
            )}
          >
            <thead>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    style={{ textAlign: col.align ?? 'left', width: col.width }}
                  >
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
                    const cellSlotName = `cell-${col.key}`
                    return (
                      <td key={col.key} style={{ textAlign: col.align ?? 'left' }}>
                        {ctx.hasSlot(cellSlotName)
                          ? ctx.slot(cellSlotName, { row, value: val, index: rIdx })
                          : typeof renderCellFn === 'function'
                            ? renderCellFn(col.key, row, val, rIdx)
                            : String(val ?? '')}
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
  },
})

// ─── VlStatTile, VlStripeMetricTile, VlMetricGrid ────────────────────
export interface VlStatTileProps {
  title?: string
  label?: string
  value: string | number
  subtitle?: string
  hint?: string
  badge?: string
  tone?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  badgeTone?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  m3Shape?: M3ShapeName
  icon?: IconName
  className?: string
}

export const VlStatTile = defineVlComponent<VlStatTileProps>({
  name: 'VlStatTile',
  props: {
    title: VlProp.optional<string>(),
    label: VlProp.optional<string>(),
    value: VlProp.def<string | number>(''),
    subtitle: VlProp.optional<string>(),
    hint: VlProp.optional<string>(),
    badge: VlProp.optional<string>(),
    tone: VlProp.def<
      'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
    >('primary'),
    badgeTone: VlProp.def<
      'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
    >('secondary'),
    m3Shape: VlProp.optional<M3ShapeName>(),
    icon: VlProp.optional<IconName>(),
    className: '',
  },
  setup(ctx) {
    return () => {
      const tone = ctx.props.tone ?? 'primary'
      const resolvedTitle = ctx.props.title ?? ctx.props.label ?? ''
      const resolvedSub = ctx.props.subtitle ?? ctx.props.hint

      return (
        <div class={cx('vl-stat-tile shape-rect', ctx.props.className)}>
          <span class={cx('vl-stat-accent shape-rect', `t-${tone}`)} aria-hidden="true" />
          <div class="vl-stat-head">
            <div class="vl-stat-title-group">
              {ctx.props.m3Shape ? (
                <VlShape
                  shape={ctx.props.m3Shape}
                  hoverShape="sunny"
                  tone={tone}
                  variant="soft"
                  size={24}
                >
                  {ctx.props.icon ? <VlIcon name={ctx.props.icon} size={11} /> : null}
                </VlShape>
              ) : null}
              <span class="vl-stat-name">{resolvedTitle}</span>
            </div>
            {ctx.props.badge ? (
              <VlBadge tone={ctx.props.badgeTone ?? 'secondary'} size="xs">
                {ctx.props.badge}
              </VlBadge>
            ) : null}
          </div>
          <div class="vl-stat-value">{ctx.props.value}</div>
          {resolvedSub ? <div class="vl-stat-sub">{resolvedSub}</div> : null}
        </div>
      )
    }
  },
})

export interface VlStripeMetricTileProps {
  stripeColor?: string
  color?: string
  title?: string
  label?: string
  badgeLabel?: string
  badgeTone?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  secondaryBadgeLabel?: string
  secondaryBadgeColor?: string
  valueText?: string | number
  value?: string | number
  unit?: string
  subText?: string
  trailingBottom?: any
  className?: string
}

export const VlStripeMetricTile = defineVlComponent<VlStripeMetricTileProps>({
  name: 'VlStripeMetricTile',
  props: {
    stripeColor: VlProp.optional<string>(),
    color: VlProp.optional<string>(),
    title: VlProp.optional<string>(),
    label: VlProp.optional<string>(),
    badgeLabel: VlProp.optional<string>(),
    badgeTone: VlProp.def<
      'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
    >('secondary'),
    secondaryBadgeLabel: VlProp.optional<string>(),
    secondaryBadgeColor: '#0284C7',
    valueText: VlProp.optional<string | number>(),
    value: VlProp.optional<string | number>(),
    unit: VlProp.optional<string>(),
    subText: '',
    className: '',
  },
  slots: ['trailing-bottom', 'trailingBottom'],
  setup(ctx) {
    return () => {
      const barColor = ctx.props.stripeColor ?? ctx.props.color ?? 'var(--accent-primary)'
      const resolvedTitle = ctx.props.title ?? ctx.props.label ?? ''
      const rawVal = ctx.props.valueText ?? ctx.props.value ?? ''
      const displayVal =
        ctx.props.unit && ctx.props.valueText === undefined
          ? `${rawVal} ${ctx.props.unit}`
          : String(rawVal)
      const subText = ctx.props.subText ?? ''
      const subParts = subText ? subText.split(' · ') : []
      const secColor = ctx.props.secondaryBadgeColor ?? '#0284C7'

      return (
        <div class={cx('vl-stripe-tile shape-rect', ctx.props.className)}>
          <span
            class="vl-stripe-bar shape-rect"
            style={{ backgroundColor: barColor }}
            aria-hidden="true"
          />
          <div class="vl-stripe-body">
            <div class="vl-stripe-left">
              <div class="vl-stripe-title-row">
                <span class="vl-stripe-title">{resolvedTitle}</span>
                {ctx.props.badgeLabel ? (
                  <VlPillBadge
                    label={ctx.props.badgeLabel}
                    tone={ctx.props.badgeTone ?? 'secondary'}
                    fontSize="var(--ui-font-xs)"
                  />
                ) : null}
                {ctx.props.secondaryBadgeLabel ? (
                  <VlPillBadge
                    label={ctx.props.secondaryBadgeLabel}
                    backgroundColor={`color-mix(in srgb, ${secColor} 14%, transparent)`}
                    textColor={secColor}
                    fontSize="var(--ui-font-xs)"
                  />
                ) : null}
              </div>

              {subParts.length > 1 ? (
                <div class="vl-stripe-sub-wrap">
                  {subParts.map((part, idx) => (
                    <span key={idx} class="vl-stripe-sub-item">
                      {part}
                    </span>
                  ))}
                </div>
              ) : subText ? (
                <div class="vl-stripe-sub-single">{subText}</div>
              ) : null}
            </div>

            <div class="vl-stripe-right">
              <div class="vl-stripe-value">{displayVal}</div>
              {ctx.slot('trailing-bottom')}
            </div>
          </div>
        </div>
      )
    }
  },
})

export interface VlMetricGridProps {
  columns?: number
  minWidthForMultiCol?: number
  targetTileWidth?: number
  maxCols?: number
  spacing?: number
  children?: any
  className?: string
}

export const VlMetricGrid = defineVlComponent<VlMetricGridProps>({
  name: 'VlMetricGrid',
  props: {
    columns: VlProp.optional<number>(),
    minWidthForMultiCol: 440,
    targetTileWidth: 220,
    maxCols: 4,
    spacing: 8,
    className: '',
  },
  setup(ctx) {
    const gridEl = domRef<HTMLDivElement>()
    const containerWidth = signal<number | null>(null)

    ctx.onMount(() => {
      if (typeof ResizeObserver === 'undefined' || !gridEl.current) return
      containerWidth.value = gridEl.current.clientWidth || null
      const ro = new ResizeObserver((entries) => {
        const entry = entries[0]
        if (entry && entry.contentRect.width > 0) {
          containerWidth.value = entry.contentRect.width
        }
      })
      ro.observe(gridEl.current)
      return () => ro.disconnect()
    })

    return () => {
      const explicitCols = ctx.props.columns
      const spacing = ctx.props.spacing ?? 8
      const targetW = Math.max(1, ctx.props.targetTileWidth ?? 220)
      let cols: number | null = explicitCols ?? null
      if (cols === null && containerWidth.value !== null) {
        const w = containerWidth.value
        if (w < (ctx.props.minWidthForMultiCol ?? 440)) cols = 1
        else cols = Math.max(1, Math.min(ctx.props.maxCols ?? 4, Math.floor(w / targetW)))
      }

      return (
        <div
          ref={gridEl}
          class={cx('vl-metric-grid', ctx.props.className)}
          style={{
            gap: `${spacing}px`,
            gridTemplateColumns:
              cols !== null
                ? `repeat(${cols}, minmax(0, 1fr))`
                : `repeat(auto-fit, minmax(${targetW}px, 1fr))`,
          }}
        >
          {ctx.slot('default')}
        </div>
      )
    }
  },
})

// ─── VlColorSwatch ───────────────────────────────────────────────────
export interface VlColorSwatchProps {
  name?: string
  token?: string
  hex?: string
  description?: string
  onCopied?: (payload: { token?: string; hex: string }) => void
  color?: string
  label?: string
  size?: number
  onClick?: () => void
  className?: string
}

export const VlColorSwatch = defineVlComponent<VlColorSwatchProps>({
  name: 'VlColorSwatch',
  props: {
    name: VlProp.optional<string>(),
    token: VlProp.optional<string>(),
    hex: VlProp.optional<string>(),
    description: VlProp.optional<string>(),
    color: VlProp.optional<string>(),
    label: VlProp.optional<string>(),
    size: 22,
    className: '',
  },
  emits: ['copied', 'click'],
  setup(ctx) {
    const swatchEl = domRef<HTMLSpanElement>()
    const computedHex = signal('')

    function readColor() {
      if (ctx.props.hex) {
        computedHex.value = normalizeHex(ctx.props.hex)
        return
      }
      if (typeof window === 'undefined' || !swatchEl.current) return
      const rgb = window.getComputedStyle(swatchEl.current).backgroundColor
      const m = rgb.match(/\d+/g)
      if (m && m.length >= 3) {
        const r = Number(m[0]).toString(16).padStart(2, '0')
        const g = Number(m[1]).toString(16).padStart(2, '0')
        const b = Number(m[2]).toString(16).padStart(2, '0')
        computedHex.value = `#${r}${g}${b}`.toUpperCase()
      } else {
        computedHex.value = rgb
      }
    }

    ctx.watch(
      () =>
        `${resolvedThemeSignal.value}|${accentSchemeSignal.value}|${surfaceModeSignal.value}|${ctx.props.token ?? ''}|${ctx.props.hex ?? ''}`,
      () => {
        readColor()
        setTimeout(readColor, 30)
      },
    )

    ctx.onMount(() => {
      readColor()
      const timer = setTimeout(readColor, 30)
      return () => clearTimeout(timer)
    })

    return () => {
      if (!ctx.props.name && !ctx.props.token && ctx.props.color) {
        const s = ctx.props.size ?? 22
        return (
          <span
            class={ctx.props.className || undefined}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              cursor: ctx.rawProps.onClick ? 'pointer' : 'default',
            }}
            onClick={() => ctx.emit('click')}
          >
            <span
              style={{
                width: `${s}px`,
                height: `${s}px`,
                borderRadius: '50%',
                background: ctx.props.color,
                border: '1px solid var(--divider-strong)',
              }}
            />
            {ctx.props.label ? (
              <span style={{ fontSize: '12.5px', fontFamily: 'var(--font-mono)' }}>
                {ctx.props.label}
              </span>
            ) : null}
          </span>
        )
      }

      const messages = getVlMessages()
      const resolvedHex = ctx.props.hex ? normalizeHex(ctx.props.hex) : computedHex.value
      const blockStyle: VlStyle = ctx.props.hex
        ? {
            backgroundColor: normalizeHex(ctx.props.hex),
            color: pickInkForBackground(normalizeHex(ctx.props.hex)),
          }
        : {
            backgroundColor: ctx.props.token
              ? `var(${ctx.props.token})`
              : (ctx.props.color ?? 'var(--bg-chip)'),
          }

      const copyToken = async () => {
        ctx.emit('click')
        const val = ctx.props.token ? `var(${ctx.props.token})` : resolvedHex
        try {
          await navigator.clipboard?.writeText(val)
          toastActions.success(messages.colorSwatch.copied(val, resolvedHex))
        } catch {
          toastActions.info(`${val} · ${resolvedHex}`)
        }
        ctx.emit('copied', { token: ctx.props.token, hex: resolvedHex })
      }

      return (
        <button
          type="button"
          class={cx('vl-swatch-card shape-rect', ctx.props.className)}
          onClick={copyToken}
        >
          <span ref={swatchEl} class="vl-swatch-block shape-rect" style={blockStyle} />
          <span class="vl-swatch-meta">
            <strong class="vl-swatch-name">
              {ctx.props.name ?? ctx.props.label ?? ctx.props.token}
            </strong>
            {ctx.props.token ? <code class="vl-swatch-token">{ctx.props.token}</code> : null}
            <span class="vl-swatch-hex">{resolvedHex || '—'}</span>
            {ctx.props.description ? (
              <span class="vl-swatch-desc">{ctx.props.description}</span>
            ) : null}
          </span>
        </button>
      )
    }
  },
})

// ─── VlAnimatedRowRemoval ────────────────────────────────────────────
export interface VlAnimatedRowRemovalProps {
  removing?: boolean
  visible?: boolean
  durationMs?: number
  onRemoved?: () => void
  children?: any
  className?: string
}

export const VlAnimatedRowRemoval = defineVlComponent<VlAnimatedRowRemovalProps>({
  name: 'VlAnimatedRowRemoval',
  props: {
    removing: false,
    visible: VlProp.bool(),
    durationMs: 300,
    className: '',
  },
  emits: ['removed'],
  setup(ctx) {
    const rootEl = domRef<HTMLDivElement>()
    const phase = signal<'idle' | 'removing' | 'done'>('idle')
    const measuredHeight = signal<number | null>(null)
    const reduced = signal(false)
    const activeDurationMs = signal(300)

    let rafId: number | null = null
    let timerId: ReturnType<typeof setTimeout> | null = null
    let fired = false

    function clearTimers() {
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId)
        rafId = null
      }
      if (timerId !== null) {
        clearTimeout(timerId)
        timerId = null
      }
    }

    function startRemoval() {
      if (fired) return
      clearTimers()
      reduced.value = prefersReducedMotion()
      const dur = scaledDuration(ctx.props.durationMs ?? 300, { reduced: reduced.value })
      activeDurationMs.value = dur

      if (!reduced.value && rootEl.current) {
        measuredHeight.value = rootEl.current.getBoundingClientRect().height
      } else {
        measuredHeight.value = null
      }

      const triggerCollapse = () => {
        rafId = null
        phase.value = 'removing'
        timerId = setTimeout(() => {
          timerId = null
          phase.value = 'done'
          if (!fired) {
            fired = true
            ctx.emit('removed')
          }
        }, dur)
      }

      if (typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(() => {
          void rootEl.current?.offsetHeight
          triggerCollapse()
        })
      } else {
        triggerCollapse()
      }
    }

    ctx.watch(
      () => Boolean(ctx.props.removing),
      (isRemoving) => {
        if (isRemoving) startRemoval()
        else {
          clearTimers()
          fired = false
          phase.value = 'idle'
          measuredHeight.value = null
        }
      },
    )

    ctx.onMount(() => {
      if (ctx.props.removing) startRemoval()
      return clearTimers
    })

    return () => {
      if (ctx.rawProps.visible === false) return null
      const p = phase.value
      const dur = activeDurationMs.value
      const mH = measuredHeight.value
      const isReduced = reduced.value

      const style: VlStyle | undefined =
        p === 'idle' && mH !== null
          ? { maxHeight: `${mH}px` }
          : p !== 'idle'
            ? {
                '--vl-rm-dur': `${dur}ms`,
                '--vl-rm-fade-dur': `${Math.round(dur * 0.32)}ms`,
                '--vl-rm-size-delay': `${Math.round(dur * 0.26)}ms`,
                '--vl-rm-size-dur': `${Math.round(dur * 0.74)}ms`,
                maxHeight: isReduced ? undefined : '0px',
              }
            : undefined

      return (
        <div
          ref={rootEl}
          class={cx(
            'vl-row-removal',
            (p === 'removing' || p === 'done') && 'is-removing',
            isReduced && 'is-reduced',
            ctx.props.className,
          )}
          style={style}
        >
          {ctx.slot('default')}
        </div>
      )
    }
  },
})

// ─── VlTimeline & VlDayTimelineGroup ─────────────────────────────────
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

export interface VlDayTimelineEntry<T = any> {
  key?: string | number
  id?: string | number
  item?: T
  timeText?: string
  time?: string
  dotColor?: string
  color?: string
  title: string
  subtitle?: string
  isActive?: boolean
  removing?: boolean
  actionIcon?: IconName
  actionTooltip?: string
}

export interface VlDayTimelineGroupProps<T = any> {
  dateLabel?: string
  date?: string
  entries: VlDayTimelineEntry<T>[]
  entryActionIcon?: IconName
  entryActionTooltip?: string
  showEntryAction?: boolean
  isFirstGroup?: boolean
  isLastGroup?: boolean
  active?: boolean
  surfaceColor?: string
  onTapGroup?: () => void
  onTapGroupRect?: (rect: DOMRect) => void
  onEntryAction?: (item: T) => void
  onEntryRemoved?: (item: T) => void
  className?: string
}

export const VlDayTimelineGroup = defineVlComponent<VlDayTimelineGroupProps>({
  name: 'VlDayTimelineGroup',
  props: {
    dateLabel: VlProp.optional<string>(),
    date: VlProp.optional<string>(),
    entries: VlProp.def<VlDayTimelineEntry[]>(() => []),
    entryActionIcon: VlProp.def<IconName>('edit'),
    entryActionTooltip: VlProp.optional<string>(),
    showEntryAction: VlProp.bool(),
    isFirstGroup: true,
    isLastGroup: true,
    active: false,
    surfaceColor: VlProp.optional<string>(),
    className: '',
  },
  emits: ['tap-group', 'tap-group-rect', 'entry-action', 'entry-removed'],
  setup(ctx) {
    const dateTitleEl = domRef<HTMLSpanElement>()

    function handleTapGroup() {
      if (dateTitleEl.current && typeof dateTitleEl.current.getBoundingClientRect === 'function') {
        ctx.emit('tap-group-rect', dateTitleEl.current.getBoundingClientRect())
      }
      ctx.emit('tap-group')
    }

    return () => {
      const entries = ctx.props.entries ?? []
      const label = ctx.props.dateLabel ?? ctx.props.date ?? ''
      const isFirst = ctx.props.isFirstGroup ?? true
      const isLast = ctx.props.isLastGroup ?? true
      const showAction =
        ctx.rawProps.showEntryAction !== undefined
          ? Boolean(ctx.props.showEntryAction)
          : Boolean(ctx.rawProps.onEntryAction || ctx.rawProps['onEntry-action'])

      return (
        <section
          class={cx('vl-day-tl-group', ctx.props.active && 'is-active', ctx.props.className)}
          style={
            ctx.props.surfaceColor
              ? { '--vl-day-tl-surface': ctx.props.surfaceColor }
              : undefined
          }
        >
          <div
            class="vl-day-tl-row vl-day-tl-header"
            role="button"
            tabIndex={0}
            onClick={handleTapGroup}
            onKeydown={(ev: KeyboardEvent) => {
              const e = rawEvent<KeyboardEvent>(ev)
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handleTapGroup()
              }
            }}
          >
            <span class="vl-day-tl-rail" aria-hidden="true">
              <span class={cx('vl-day-tl-line', isFirst && 'hidden')} />
              <span class="vl-day-tl-date-dot shape-rect" />
              <span class={cx('vl-day-tl-line', entries.length === 0 && isLast && 'hidden')} />
            </span>

            <span class="vl-day-tl-header-body">
              <span ref={dateTitleEl} class="vl-day-tl-date-label">
                {label}
              </span>
              <span class="vl-day-tl-count">{entries.length}</span>
              <VlIcon name="chevron-right" size={12} className="vl-day-tl-chevron" />
            </span>
          </div>

          {entries.map((entry, idx) => {
            const entryKey = entry.key ?? entry.id ?? idx
            const entryItem = entry.item !== undefined ? entry.item : entry
            const timeText = entry.timeText ?? entry.time ?? ''
            const dotColor = entry.dotColor ?? entry.color ?? 'var(--accent-primary)'
            const isLastEntry = idx === entries.length - 1
            return (
              <VlAnimatedRowRemoval
                key={entryKey}
                removing={Boolean(entry.removing)}
                onRemoved={() => ctx.emit('entry-removed', entryItem)}
              >
                <div
                  class={cx(
                    'vl-day-tl-row vl-day-tl-entry',
                    entry.isActive && 'is-entry-active',
                    isLastEntry && 'is-last-entry',
                  )}
                  role="button"
                  tabIndex={0}
                  onClick={handleTapGroup}
                  onKeydown={(ev: KeyboardEvent) => {
                    const e = rawEvent<KeyboardEvent>(ev)
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleTapGroup()
                    }
                  }}
                >
                  <span class="vl-day-tl-rail" aria-hidden="true">
                    <span class="vl-day-tl-line" />
                    <span
                      class={cx('vl-day-tl-entry-dot shape-circle', entry.isActive && 'is-large')}
                      style={{ backgroundColor: dotColor }}
                    />
                    <span class={cx('vl-day-tl-line', isLastEntry && isLast && 'hidden')} />
                  </span>

                  <span class="vl-day-tl-entry-body">
                    <span class="vl-day-tl-time">{timeText}</span>
                    <span class="vl-day-tl-text">
                      <strong class="vl-day-tl-title">{entry.title}</strong>
                      {entry.subtitle ? (
                        <small class="vl-day-tl-subtitle">{entry.subtitle}</small>
                      ) : null}
                    </span>
                    {showAction ? (
                      <span
                        class="vl-day-tl-action"
                        onClick={(ev: MouseEvent) => rawEvent<MouseEvent>(ev).stopPropagation()}
                      >
                        <VlIconButton
                          icon={entry.actionIcon ?? ctx.props.entryActionIcon ?? 'edit'}
                          size="md"
                          tone={entry.isActive ? 'primary' : 'neutral'}
                          morphOnHover
                          label={
                            entry.actionTooltip ??
                            ctx.props.entryActionTooltip ??
                            entry.title
                          }
                          onClick={() => ctx.emit('entry-action', entryItem)}
                        />
                      </span>
                    ) : null}
                  </span>
                </div>
              </VlAnimatedRowRemoval>
            )
          })}
        </section>
      )
    }
  },
})

export interface VlTimelineProps {
  items?: TimelineItem[]
  groups?: TimelineGroup[]
  activeId?: string | number | null
  clickable?: boolean
  tone?: 'primary' | 'secondary'
  emptyText?: string
  onSelect?: (item: TimelineItem) => void
  renderContent?: (item: TimelineItem) => any
  content?: any
  className?: string
}

export const VlTimeline = defineVlComponent<VlTimelineProps>({
  name: 'VlTimeline',
  props: {
    items: VlProp.def<TimelineItem[]>(() => []),
    groups: VlProp.def<TimelineGroup[]>(() => []),
    activeId: VlProp.def<string | number | null>(null),
    clickable: true,
    tone: VlProp.def<'primary' | 'secondary'>('primary'),
    emptyText: VlProp.optional<string>(),
    renderContent: VlProp.optional<(item: TimelineItem) => any>(),
    className: '',
  },
  emits: ['select'],
  slots: ['content'],
  setup(ctx) {
    return () => {
      const messages = getVlMessages()
      const groups = ctx.props.groups ?? []
      const items = ctx.props.items ?? []
      const tone = ctx.props.tone ?? 'primary'
      const clickable = ctx.props.clickable ?? true
      const activeId = ctx.props.activeId ?? null

      const resolvedGroups: Array<{
        key: string
        label: string
        count?: number | string
        items: TimelineItem[]
      }> = (() => {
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
      })()

      const renderContentFn = ctx.rawProps.renderContent

      return (
        <div class={cx('vl-timeline', `t-${tone}`, ctx.props.className)}>
          {resolvedGroups.length === 0 ? (
            <div class="vl-tl-empty">{ctx.props.emptyText ?? messages.timeline.emptyText}</div>
          ) : (
            resolvedGroups.map((grp) => (
              <section key={grp.key} class="vl-tl-group">
                <div class="vl-tl-head shape-rect">
                  <span class="vl-tl-accent shape-rect" />
                  <span class="vl-tl-date">{grp.label}</span>
                  {grp.count !== undefined ? (
                    <span class="vl-tl-count shape-pill">{grp.count}</span>
                  ) : null}
                </div>

                <div class="vl-tl-rows">
                  {grp.items.map((item) => {
                    const isActive = activeId !== null && String(activeId) === String(item.id)
                    const itemTone = item.tone ?? tone
                    return (
                      <button
                        key={String(item.id)}
                        type="button"
                        class={cx(
                          'vl-tl-row shape-rect',
                          `it-${itemTone}`,
                          isActive && 'active',
                          clickable && 'clickable',
                        )}
                        disabled={!clickable}
                        onClick={() => clickable && ctx.emit('select', item)}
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
                            class="vl-tl-bar shape-rect"
                            style={item.color ? { backgroundColor: item.color } : undefined}
                            aria-hidden="true"
                          />
                        )}
                        <span class="vl-tl-time">{item.time}</span>
                        {item.icon ? (
                          <VlIcon name={item.icon} size={13} className="vl-tl-icon" />
                        ) : null}
                        <span class="vl-tl-main">
                          <strong class="vl-tl-title">{item.title}</strong>
                          {item.subtitle ? <small class="vl-tl-sub">{item.subtitle}</small> : null}
                          {ctx.hasSlot('content')
                            ? ctx.slot('content', { item })
                            : typeof renderContentFn === 'function'
                              ? renderContentFn(item)
                              : null}
                        </span>
                        {item.badge ? (
                          <span class="vl-tl-badge shape-pill">{item.badge}</span>
                        ) : null}
                        {clickable ? (
                          <VlIcon name="chevron-right" size={12} className="vl-tl-arrow" />
                        ) : null}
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
  },
})
