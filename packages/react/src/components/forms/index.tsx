import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type TextareaHTMLAttributes,
} from 'react'
import { useBackHandler } from '../../hooks/useBackNavigation'
import { vlRubberBand } from '../../styles/vlSpring'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlElasticPress, VlTag } from '../primitives'

export { VlSwitch, type VlSwitchProps } from './VlSwitch'
export { VlPalettePicker, type VlPalettePickerProps } from './VlPalettePicker'
export {
  VlCalendar,
  VlDatePicker,
  VlDateTimePicker,
  VlTimePicker,
  type VlCalendarProps,
  type VlDatePickerProps,
  type VlDateTimePickerProps,
  type VlTimePickerProps,
} from './VlPickers'

// ─── VlInput ─────────────────────────────────────────────────────────
export interface VlInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'size'> {
  value?: string
  onChange?: (value: string) => void
  shape?: 'rect' | 'pill'
  prefixIcon?: IconName
  suffixIcon?: IconName
  suffixText?: string
  clearable?: boolean
  size?: 'sm' | 'md'
}

export const VlInput = forwardRef<HTMLInputElement, VlInputProps>(function VlInput(
  {
    value = '',
    onChange,
    shape = 'rect',
    prefixIcon,
    suffixIcon,
    suffixText,
    clearable = false,
    size = 'md',
    disabled,
    className = '',
    ...rest
  },
  ref,
) {
  return (
    <div
      className={`vl-input-wrap sh-${shape} s-${size}${disabled ? ' is-disabled' : ''} ${className}`.trim()}
      data-no-drawer-gesture=""
      data-no-header-drag=""
    >
      {prefixIcon && <VlIcon name={prefixIcon} size={15} style={{ color: 'var(--text-muted)' }} />}
      <input
        ref={ref}
        value={value}
        disabled={disabled}
        className="vl-input"
        onChange={(e) => onChange?.(e.target.value)}
        {...rest}
      />
      {clearable && value && !disabled && (
        <button
          type="button"
          aria-label="Clear"
          onClick={() => onChange?.('')}
          style={{
            border: 'none',
            background: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            padding: 0,
            display: 'inline-flex',
          }}
        >
          <VlIcon name="close" size={14} />
        </button>
      )}
      {suffixText && <span className="vl-input-suffix">{suffixText}</span>}
      {suffixIcon && <VlIcon name={suffixIcon} size={15} style={{ color: 'var(--text-muted)' }} />}
    </div>
  )
})

// ─── VlTextarea ──────────────────────────────────────────────────────
export interface VlTextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  value?: string
  onChange?: (value: string) => void
}

export const VlTextarea = forwardRef<HTMLTextAreaElement, VlTextareaProps>(function VlTextarea(
  { value = '', onChange, className = '', ...rest },
  ref,
) {
  return (
    <textarea
      ref={ref}
      value={value}
      className={`vl-textarea ${className}`.trim()}
      data-no-drawer-gesture=""
      data-no-header-drag=""
      onChange={(e) => onChange?.(e.target.value)}
      {...rest}
    />
  )
})

// ─── VlSelect ────────────────────────────────────────────────────────
export interface SelectOption<V extends string = string> {
  value: V
  label: string
  description?: string
  icon?: IconName
  disabled?: boolean
}

export interface VlSelectProps<V extends string = string> {
  value: V
  options: SelectOption<V>[]
  onChange?: (value: V) => void
  placeholder?: string
  searchable?: boolean
  searchPlaceholder?: string
  clearable?: boolean
  disabled?: boolean
  className?: string
}

export function VlSelect<V extends string = string>({
  value,
  options,
  onChange,
  placeholder = 'Select...',
  searchable = false,
  searchPlaceholder = 'Filter...',
  clearable = false,
  disabled = false,
  className = '',
}: VlSelectProps<V>) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlightIdx, setHighlightIdx] = useState(-1)
  const [openAbove, setOpenAbove] = useState(false)
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const selected = options.find((o) => o.value === value)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q) ||
        (o.description && o.description.toLowerCase().includes(q)),
    )
  }, [options, query])

  useBackHandler(open, () => {
    setOpen(false)
    return true
  }, 260)

  useEffect(() => {
    if (!open) {
      setQuery('')
      setHighlightIdx(-1)
      return
    }
    if (wrapRef.current && typeof window !== 'undefined') {
      const rect = wrapRef.current.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      setOpenAbove(spaceBelow < 220 && rect.top > spaceBelow)
    }
    const idx = filtered.findIndex((o) => o.value === value)
    setHighlightIdx(idx >= 0 ? idx : 0)

    const onDocDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDocDown)
    return () => document.removeEventListener('pointerdown', onDocDown)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const commitIdx = (idx: number) => {
    const opt = filtered[idx]
    if (!opt || opt.disabled) return
    onChange?.(opt.value)
    setOpen(false)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (disabled) return
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        setOpen(true)
      }
      return
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      setOpen(false)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightIdx((i) => Math.min(filtered.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightIdx((i) => Math.max(0, i - 1))
    } else if (e.key === 'Home') {
      e.preventDefault()
      setHighlightIdx(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setHighlightIdx(Math.max(0, filtered.length - 1))
    } else if (e.key === 'Enter' && highlightIdx >= 0) {
      e.preventDefault()
      commitIdx(highlightIdx)
    }
  }

  return (
    <div ref={wrapRef} className={`vl-select ${className}`.trim()} onKeyDown={handleKeyDown}>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`vl-select-trigger${!selected ? ' is-placeholder' : ''}`}
        onClick={() => !disabled && setOpen((v) => !v)}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
          {selected?.icon && <VlIcon name={selected.icon} size={14} />}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {selected?.label ?? placeholder}
          </span>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          {clearable && selected && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear"
              onClick={(e) => {
                e.stopPropagation()
                onChange?.('' as V)
              }}
              style={{ display: 'inline-flex', color: 'var(--text-muted)' }}
            >
              <VlIcon name="close" size={13} />
            </span>
          )}
          <VlIcon name={open ? 'chevron-up' : 'chevron-down'} size={14} />
        </span>
      </button>
      {open && (
        <div
          role="listbox"
          className={`vl-select-menu${openAbove ? ' is-above' : ''}`}
        >
          {searchable && (
            <div className="vl-select-search">
              <VlIcon name="search" size={13} style={{ color: 'var(--text-muted)' }} />
              <input
                autoFocus
                type="text"
                value={query}
                placeholder={searchPlaceholder}
                className="vl-input"
                onChange={(e) => {
                  setQuery(e.target.value)
                  setHighlightIdx(0)
                }}
              />
            </div>
          )}
          {filtered.length === 0 ? (
            <div className="vl-select-empty">No options</div>
          ) : (
            filtered.map((opt, idx) => (
              <button
                key={opt.value}
                type="button"
                role="option"
                disabled={opt.disabled}
                aria-selected={opt.value === value}
                className={`vl-select-option${opt.value === value ? ' is-active' : ''}${idx === highlightIdx ? ' is-highlight' : ''}`}
                onMouseEnter={() => setHighlightIdx(idx)}
                onClick={() => commitIdx(idx)}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  {opt.icon && <VlIcon name={opt.icon} size={14} />}
                  <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <span>{opt.label}</span>
                    {opt.description && <small className="vl-select-desc">{opt.description}</small>}
                  </span>
                </span>
                {opt.value === value && <VlIcon name="check" size={14} />}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}

// ─── VlCheckbox ──────────────────────────────────────────────────────
export interface VlCheckboxProps {
  checked: boolean
  indeterminate?: boolean
  onChange?: (checked: boolean) => void
  label?: string
  description?: string
  disabled?: boolean
  className?: string
}

export function VlCheckbox({
  checked,
  indeterminate = false,
  onChange,
  label,
  description,
  disabled = false,
  className = '',
}: VlCheckboxProps) {
  return (
    <label className={`vl-checkbox ${className}`.trim()} style={{ opacity: disabled ? 0.5 : 1 }}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.checked)}
        style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
      />
      <span className={`vl-checkbox-box${checked || indeterminate ? ' is-checked' : ''}`}>
        {indeterminate ? (
          <VlIcon name="minus" size={12} strokeWidth={2.5} />
        ) : (
          checked && <VlIcon name="check" size={12} strokeWidth={2.5} />
        )}
      </span>
      {(label || description) && (
        <span style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {label && <span>{label}</span>}
          {description && <small style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{description}</small>}
        </span>
      )}
    </label>
  )
}

// ─── VlRadioGroup ────────────────────────────────────────────────────
export interface RadioOption<V extends string = string> {
  value: V
  label: string
  description?: string
  disabled?: boolean
}

export interface VlRadioGroupProps<V extends string = string> {
  value: V
  options: RadioOption<V>[]
  onChange?: (value: V) => void
  direction?: 'horizontal' | 'vertical'
  className?: string
}

export function VlRadioGroup<V extends string = string>({
  value,
  options,
  onChange,
  direction = 'horizontal',
  className = '',
}: VlRadioGroupProps<V>) {
  const name = useId()
  return (
    <div
      role="radiogroup"
      className={`vl-radio-group${direction === 'vertical' ? ' is-vertical' : ''} ${className}`.trim()}
    >
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <label key={opt.value} className="vl-radio-item" style={{ opacity: opt.disabled ? 0.5 : 1 }}>
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={active}
              disabled={opt.disabled}
              onChange={() => onChange?.(opt.value)}
              style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
            />
            <span className={`vl-radio-ring${active ? ' is-checked' : ''}`}>
              {active && <span className="vl-radio-dot" />}
            </span>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <span>{opt.label}</span>
              {opt.description && (
                <small style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{opt.description}</small>
              )}
            </span>
          </label>
        )
      })}
    </div>
  )
}

// ─── VlSlider ────────────────────────────────────────────────────────
export interface VlSliderProps {
  value: number
  onChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  label?: string
  unit?: string
  showValue?: boolean
  tone?: 'primary' | 'secondary'
  disabled?: boolean
  className?: string
}

export function VlSlider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  label,
  unit = '',
  showValue = false,
  tone = 'primary',
  disabled = false,
  className = '',
}: VlSliderProps) {
  const [active, setActive] = useState(false)
  const pct = Math.max(0, Math.min(100, ((value - min) / Math.max(1e-9, max - min)) * 100))
  return (
    <div
      className={`vl-slider${active ? ' is-active' : ''} ${className}`.trim()}
      data-no-drawer-gesture=""
      data-no-header-drag=""
    >
      {(label || showValue) && (
        <div className="vl-slider-head">
          <span>{label}</span>
          {showValue && (
            <span className="vl-slider-val">
              {value}
              {unit}
            </span>
          )}
        </div>
      )}
      <div className="vl-slider-track-wrap">
        <div className="vl-slider-track">
          <div className={`vl-slider-fill t-${tone}`} style={{ width: `${pct}%` }} />
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          aria-label={label}
          className={`vl-slider-input t-${tone}`}
          onPointerDown={() => setActive(true)}
          onPointerUp={() => setActive(false)}
          onPointerCancel={() => setActive(false)}
          onChange={(e) => onChange?.(Number(e.target.value))}
        />
      </div>
    </div>
  )
}

// ─── VlStepper ───────────────────────────────────────────────────────
export interface VlStepperProps {
  value: number
  onChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  unit?: string
  disabled?: boolean
  className?: string
}

export function VlStepper({
  value,
  onChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  unit = '',
  disabled = false,
  className = '',
}: VlStepperProps) {
  return (
    <div className={`vl-stepper ${className}`.trim()}>
      <button
        type="button"
        className="vl-stepper-btn"
        disabled={disabled || value <= min}
        aria-label="Decrease"
        onClick={() => onChange?.(Math.max(min, Number((value - step).toFixed(6))))}
      >
        <VlIcon name="minus" size={14} />
      </button>
      <span className="vl-stepper-val">
        {value}
        {unit}
      </span>
      <button
        type="button"
        className="vl-stepper-btn"
        disabled={disabled || value >= max}
        aria-label="Increase"
        onClick={() => onChange?.(Math.min(max, Number((value + step).toFixed(6))))}
      >
        <VlIcon name="plus" size={14} />
      </button>
    </div>
  )
}

// ─── VlSegmentedControl (Sliding Pill with Pointer Scrub + Morph Grid) ─
export interface SegmentOption<V extends string = string> {
  value: V
  label: string
  icon?: IconName
  title?: string
}

export interface VlSegmentedControlProps<V extends string = string> {
  value: V
  options: SegmentOption<V>[]
  onChange?: (value: V, event?: ReactMouseEvent<HTMLButtonElement>) => void
  size?: 'sm' | 'md'
  surface?: 'activity' | 'surface' | 'base'
  fullWidth?: boolean
  variant?: 'sliding' | 'morph-grid'
  columns?: number
  compactLabels?: boolean
  ariaLabel?: string
  className?: string
}

export function VlSegmentedControl<V extends string = string>({
  value,
  options,
  onChange,
  size = 'md',
  surface = 'activity',
  fullWidth = false,
  variant = 'sliding',
  columns,
  compactLabels = false,
  ariaLabel,
  className = '',
}: VlSegmentedControlProps<V>) {
  const trackRef = useRef<HTMLDivElement | null>(null)
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([])

  const [indicator, setIndicator] = useState<{ x: number; w: number; ready: boolean; animated: boolean }>({
    x: 0,
    w: 0,
    ready: false,
    animated: false,
  })
  const [scrub, setScrub] = useState<{
    pressed: boolean
    dragging: boolean
    x: number | null
    w: number | null
    coveredIdx: number | null
  }>({ pressed: false, dragging: false, x: null, w: null, coveredIdx: null })

  const dragRef = useRef<{
    pointerId: number
    startX: number
    originLeft: number
    pillW: number
    moved: boolean
    suppressClick: boolean
  } | null>(null)

  const measure = useCallback(
    (animate: boolean) => {
      if (variant !== 'sliding') return
      const idx = Math.max(0, options.findIndex((o) => o.value === value))
      const btn = btnRefs.current[idx]
      if (!btn) return
      const w = btn.offsetWidth
      const x = btn.offsetLeft
      if (w > 0) {
        setIndicator((prev) => ({ x, w, ready: true, animated: animate && prev.ready }))
      }
    },
    [options, value, variant],
  )

  useLayoutEffect(() => {
    measure(true)
  }, [measure])

  useEffect(() => {
    if (variant !== 'sliding' || !trackRef.current || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => measure(false))
    ro.observe(trackRef.current)
    return () => ro.disconnect()
  }, [measure, variant])

  const resolveCoveredIdx = useCallback(
    (centerX: number) => {
      let best = 0
      let bestDist = Infinity
      for (let i = 0; i < options.length; i++) {
        const btn = btnRefs.current[i]
        if (!btn) continue
        const c = btn.offsetLeft + btn.offsetWidth / 2
        const d = Math.abs(centerX - c)
        if (d < bestDist) {
          bestDist = d
          best = i
        }
      }
      return best
    },
    [options.length],
  )

  const onSegmentPointerDown = (e: ReactPointerEvent<HTMLButtonElement>, idx: number) => {
    if (variant !== 'sliding') return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const btn = btnRefs.current[idx]
    if (!btn) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      originLeft: btn.offsetLeft,
      pillW: btn.offsetWidth,
      moved: false,
      suppressClick: false,
    }
    setScrub({
      pressed: true,
      dragging: false,
      x: btn.offsetLeft,
      w: btn.offsetWidth,
      coveredIdx: idx,
    })
  }

  const onSegmentPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current
    const track = trackRef.current
    if (!d || d.pointerId !== e.pointerId || !track) return
    const dx = e.clientX - d.startX
    if (!d.moved && Math.abs(dx) < 4) return
    d.moved = true

    const first = btnRefs.current[0]
    const last = btnRefs.current[options.length - 1]
    const minLeft = first ? first.offsetLeft : 3
    const maxLeft = last ? last.offsetLeft + last.offsetWidth - d.pillW : Math.max(3, track.clientWidth - d.pillW - 3)

    const rawLeft = d.originLeft + dx
    let nextLeft = rawLeft
    if (rawLeft < minLeft) {
      nextLeft = minLeft + vlRubberBand(rawLeft - minLeft, 12, 0.5)
    } else if (rawLeft > maxLeft) {
      nextLeft = maxLeft + vlRubberBand(rawLeft - maxLeft, 12, 0.5)
    }
    const coveredIdx = resolveCoveredIdx(nextLeft + d.pillW / 2)
    const targetBtn = btnRefs.current[coveredIdx]
    setScrub({
      pressed: true,
      dragging: true,
      x: nextLeft,
      w: targetBtn ? targetBtn.offsetWidth : d.pillW,
      coveredIdx,
    })
  }

  const finishSegmentPointer = (e: ReactPointerEvent<HTMLButtonElement>, cancelled: boolean) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    const wasMoved = d.moved
    const targetIdx = scrub.coveredIdx
    dragRef.current = null
    setScrub({ pressed: false, dragging: false, x: null, w: null, coveredIdx: null })

    if (!cancelled && wasMoved && targetIdx !== null) {
      const opt = options[targetIdx]
      if (opt) {
        onChange?.(opt.value)
      }
    }
  }

  if (variant === 'morph-grid') {
    const gridCols = columns ?? Math.max(1, options.length)
    return (
      <div
        role="radiogroup"
        aria-label={ariaLabel}
        className={`vl-morph-grid ${className}`.trim()}
        style={{ gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))` }}
      >
        {options.map((opt) => {
          const active = opt.value === value
          return (
            <VlElasticPress key={opt.value} block>
              {({ pressed }) => (
                <button
                  type="button"
                  role="radio"
                  aria-checked={active}
                  title={opt.title ?? opt.label}
                  className={`vl-morph-option s-${size}${active ? ' is-active' : ''}${pressed ? ' is-pressed' : ''}`}
                  onClick={(e) => onChange?.(opt.value, e)}
                >
                  {opt.icon && <VlIcon name={opt.icon} size={size === 'sm' ? 12 : 13} />}
                  <span>{opt.label}</span>
                </button>
              )}
            </VlElasticPress>
          )
        })}
      </div>
    )
  }

  const activeIdx = Math.max(0, options.findIndex((o) => o.value === value))
  const count = Math.max(1, options.length)
  const displayValue =
    scrub.dragging && scrub.coveredIdx !== null ? options[scrub.coveredIdx]?.value ?? value : value

  const indicatorStyle: CSSProperties =
    indicator.ready && indicator.w > 0
      ? {
          width: `${scrub.w ?? indicator.w}px`,
          left: 0,
          transform: `translate3d(${scrub.x ?? indicator.x}px, 0, 0)`,
          transition: scrub.dragging
            ? 'width 160ms var(--ease-decel)'
            : indicator.animated
              ? 'transform 260ms var(--ease-decel), width 240ms var(--ease-decel)'
              : 'none',
        }
      : {
          left: `calc(3px + (${activeIdx} * (100% - 6px) / ${count}))`,
          width: `calc((100% - 6px) / ${count})`,
        }

  return (
    <div
      ref={trackRef}
      role="radiogroup"
      aria-label={ariaLabel}
      data-no-drawer-gesture=""
      data-no-header-drag=""
      className={`vl-segmented s-${size} surf-${surface}${fullWidth ? ' is-full' : ''}${compactLabels ? ' is-compact' : ''}${scrub.pressed ? ' is-pressed' : ''}${scrub.dragging ? ' is-dragging' : ''} ${className}`.trim()}
    >
      <div className="vl-segmented-indicator" style={indicatorStyle} aria-hidden="true" />
      {options.map((opt, idx) => {
        const active = opt.value === displayValue
        return (
          <button
            key={opt.value}
            ref={(el) => {
              btnRefs.current[idx] = el
            }}
            type="button"
            role="radio"
            aria-checked={opt.value === value}
            title={opt.title ?? opt.label}
            className={`vl-segmented-btn${active ? ' is-active' : ''}`}
            onPointerDown={(e) => onSegmentPointerDown(e, idx)}
            onPointerMove={onSegmentPointerMove}
            onPointerUp={(e) => finishSegmentPointer(e, false)}
            onPointerCancel={(e) => finishSegmentPointer(e, true)}
            onClick={(e) => onChange?.(opt.value, e)}
          >
            {opt.icon && <VlIcon name={opt.icon} size={size === 'sm' ? 12 : 13} />}
            <span>{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}

// ─── VlTagInput ──────────────────────────────────────────────────────
export interface VlTagInputProps {
  value: string[]
  onChange?: (tags: string[]) => void
  placeholder?: string
  maxTags?: number
  showAddButton?: boolean
  className?: string
}

export function VlTagInput({
  value,
  onChange,
  placeholder = 'Add tag...',
  maxTags,
  showAddButton = true,
  className = '',
}: VlTagInputProps) {
  const [draft, setDraft] = useState('')
  const canAdd = maxTags === undefined || value.length < maxTags

  const commit = () => {
    const clean = draft.trim()
    if (!clean || !canAdd) return
    if (!value.includes(clean)) onChange?.([...value, clean])
    setDraft('')
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      commit()
    } else if (e.key === 'Backspace' && !draft && value.length > 0) {
      onChange?.(value.slice(0, -1))
    }
  }

  return (
    <div className={`vl-tag-input ${className}`.trim()}>
      {value.map((tag) => (
        <VlTag
          key={tag}
          tone="primary"
          size="sm"
          closable
          onClose={() => onChange?.(value.filter((t) => t !== tag))}
        >
          {tag}
        </VlTag>
      ))}
      {canAdd && (
        <input
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
        />
      )}
      {showAddButton && canAdd && draft.trim() && (
        <button type="button" className="vl-tag-add-btn" aria-label="Add tag" onClick={commit}>
          <VlIcon name="plus" size={13} />
        </button>
      )}
    </div>
  )
}

// ─── VlFileDropzone ──────────────────────────────────────────────────
export interface DroppedFileItem {
  name: string
  size: number
  type: string
  file: File
}

export interface VlFileDropzoneProps {
  accept?: string
  multiple?: boolean
  label?: string
  hint?: string
  disabled?: boolean
  onFiles?: (files: DroppedFileItem[]) => void
  className?: string
}

export function VlFileDropzone({
  accept,
  multiple = false,
  label = 'Drop files here or click to browse',
  hint,
  disabled = false,
  onFiles,
  className = '',
}: VlFileDropzoneProps) {
  const [drag, setDrag] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const emitFiles = (list: FileList | null) => {
    if (!list || list.length === 0 || disabled) return
    const items: DroppedFileItem[] = Array.from(list).map((file) => ({
      name: file.name,
      size: file.size,
      type: file.type,
      file,
    }))
    onFiles?.(items)
  }

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDrag(false)
    emitFiles(e.dataTransfer.files)
  }

  return (
    <div
      className={`vl-dropzone${drag ? ' is-drag' : ''}${disabled ? ' is-disabled' : ''} ${className}`.trim()}
      onClick={() => !disabled && inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault()
        if (!disabled) setDrag(true)
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        style={{ display: 'none' }}
        onChange={(e) => emitFiles(e.target.files)}
      />
      <VlIcon
        name="upload"
        size={20}
        style={{ color: 'var(--accent-primary-text)', marginBottom: 6 }}
      />
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{label}</div>
      {hint && <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>{hint}</div>}
    </div>
  )
}
