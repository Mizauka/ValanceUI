import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type TextareaHTMLAttributes,
} from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlTag } from '../primitives'
import {
  MONET_HARMONY_OPTIONS,
  PRIDE_PALETTES,
  STANDARD_PALETTES,
  type MonetHarmonyMode,
  type SurfaceMode,
} from '../../styles/colorEngine'
import { useThemeMode } from '../../hooks/useThemeMode'

export { VlSwitch, type VlSwitchProps } from './VlSwitch'

// ─── VlInput ─────────────────────────────────────────────────────────
export interface VlInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'size'> {
  value?: string
  onChange?: (value: string) => void
  shape?: 'rect' | 'pill'
  prefixIcon?: IconName
  suffixIcon?: IconName
  clearable?: boolean
}

export const VlInput = forwardRef<HTMLInputElement, VlInputProps>(function VlInput(
  {
    value = '',
    onChange,
    shape = 'rect',
    prefixIcon,
    suffixIcon,
    clearable = false,
    disabled,
    className = '',
    ...rest
  },
  ref,
) {
  return (
    <div className={`vl-input-wrap sh-${shape}${disabled ? ' is-disabled' : ''} ${className}`.trim()}>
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
          style={{ border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
        >
          <VlIcon name="close" size={14} />
        </button>
      )}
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
      onChange={(e) => onChange?.(e.target.value)}
      {...rest}
    />
  )
})

// ─── VlSelect ────────────────────────────────────────────────────────
export interface SelectOption<V extends string = string> {
  value: V
  label: string
  disabled?: boolean
}

export interface VlSelectProps<V extends string = string> {
  value: V
  options: SelectOption<V>[]
  onChange?: (value: V) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}

export function VlSelect<V extends string = string>({
  value,
  options,
  onChange,
  placeholder = 'Select...',
  disabled = false,
  className = '',
}: VlSelectProps<V>) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const selected = options.find((o) => o.value === value)

  useEffect(() => {
    if (!open) return
    const onDocDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDocDown)
    return () => document.removeEventListener('pointerdown', onDocDown)
  }, [open])

  return (
    <div ref={wrapRef} className={`vl-select ${className}`.trim()}>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="vl-select-trigger"
        onClick={() => !disabled && setOpen((v) => !v)}
      >
        <span>{selected?.label ?? placeholder}</span>
        <VlIcon name={open ? 'chevron-up' : 'chevron-down'} size={14} />
      </button>
      {open && (
        <div role="listbox" className="vl-select-menu">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="option"
              disabled={opt.disabled}
              aria-selected={opt.value === value}
              className={`vl-select-option${opt.value === value ? ' is-active' : ''}`}
              onClick={() => {
                onChange?.(opt.value)
                setOpen(false)
              }}
            >
              <span>{opt.label}</span>
              {opt.value === value && <VlIcon name="check" size={14} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── VlCheckbox ──────────────────────────────────────────────────────
export interface VlCheckboxProps {
  checked: boolean
  onChange?: (checked: boolean) => void
  label?: string
  disabled?: boolean
  className?: string
}

export function VlCheckbox({ checked, onChange, label, disabled = false, className = '' }: VlCheckboxProps) {
  return (
    <label className={`vl-checkbox ${className}`.trim()} style={{ opacity: disabled ? 0.5 : 1 }}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.checked)}
        style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
      />
      <span className={`vl-checkbox-box${checked ? ' is-checked' : ''}`}>
        {checked && <VlIcon name="check" size={12} strokeWidth={2.5} />}
      </span>
      {label && <span>{label}</span>}
    </label>
  )
}

// ─── VlRadioGroup ────────────────────────────────────────────────────
export interface RadioOption<V extends string = string> {
  value: V
  label: string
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
            <span>{opt.label}</span>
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
  const pct = Math.max(0, Math.min(100, ((value - min) / Math.max(1e-9, max - min)) * 100))
  return (
    <div className={`vl-slider ${className}`.trim()}>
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
          className="vl-slider-input"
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
  disabled?: boolean
  className?: string
}

export function VlStepper({
  value,
  onChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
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
      <span className="vl-stepper-val">{value}</span>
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

// ─── VlSegmentedControl ──────────────────────────────────────────────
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
  fullWidth?: boolean
  ariaLabel?: string
  className?: string
}

export function VlSegmentedControl<V extends string = string>({
  value,
  options,
  onChange,
  size = 'md',
  fullWidth = false,
  ariaLabel,
  className = '',
}: VlSegmentedControlProps<V>) {
  const activeIdx = Math.max(0, options.findIndex((o) => o.value === value))
  const count = Math.max(1, options.length)
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`vl-segmented s-${size}${fullWidth ? ' is-full' : ''} ${className}`.trim()}
    >
      <div
        className="vl-segmented-indicator"
        style={{
          left: `calc(3px + (${activeIdx} * (100% - 6px) / ${count}))`,
          width: `calc((100% - 6px) / ${count})`,
        }}
      />
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={opt.title ?? opt.label}
            className={`vl-segmented-btn${active ? ' is-active' : ''}`}
            onClick={(e) => onChange?.(opt.value, e)}
          >
            {opt.icon && <VlIcon name={opt.icon} size={14} />}
            <span>{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}

// ─── VlPalettePicker ─────────────────────────────────────────────────
export interface VlPalettePickerProps {
  showPride?: boolean
  showMonet?: boolean
  showSurfaceModes?: boolean
  className?: string
}

export function VlPalettePicker({
  showPride = true,
  showMonet = true,
  showSurfaceModes = true,
  className = '',
}: VlPalettePickerProps) {
  const {
    paletteId,
    surfaceMode,
    monetSeed,
    monetHarmony,
    setPalette,
    setSurfaceMode,
    setMonetSeed,
    setMonetHarmony,
  } = useThemeMode()

  const surfaces: SegmentOption<SurfaceMode>[] = [
    { value: 'monet', label: 'Monet' },
    { value: 'simple', label: 'Simple' },
    { value: 'oled', label: 'OLED' },
  ]

  const harmonies: SegmentOption<MonetHarmonyMode>[] = MONET_HARMONY_OPTIONS.map((h) => ({
    value: h.id,
    label: h.label,
  }))

  return (
    <div className={`vl-palette-picker ${className}`.trim()}>
      <div className="vl-palette-grid">
        {STANDARD_PALETTES.map((pal) => (
          <button
            key={pal.id}
            type="button"
            className={`vl-palette-item${paletteId === pal.id ? ' is-active' : ''}`}
            onClick={(e) => setPalette(pal.id, e.nativeEvent)}
          >
            <span className="vl-palette-dot" style={{ background: pal.primaryHex }} />
            <span className="vl-palette-dot" style={{ background: pal.secondaryHex }} />
            <span>{pal.name}</span>
          </button>
        ))}
      </div>

      {showPride && (
        <div className="vl-palette-grid">
          {PRIDE_PALETTES.map((pal) => (
            <button
              key={pal.id}
              type="button"
              className={`vl-palette-item${paletteId === pal.id ? ' is-active' : ''}`}
              onClick={(e) => setPalette(pal.id, e.nativeEvent)}
            >
              <span className="vl-palette-dot" style={{ background: pal.primaryHex }} />
              <span className="vl-palette-dot" style={{ background: pal.secondaryHex }} />
              <span>{pal.name}</span>
            </button>
          ))}
        </div>
      )}

      {showMonet && (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <input
            type="color"
            value={monetSeed}
            aria-label="Monet seed color"
            onChange={(e) => setMonetSeed(e.target.value)}
            style={{ width: 34, height: 34, padding: 0, border: '1px solid var(--divider-strong)', cursor: 'pointer' }}
          />
          <VlSegmentedControl
            value={monetHarmony}
            options={harmonies}
            size="sm"
            onChange={(m, ev) => setMonetHarmony(m, ev?.nativeEvent)}
          />
        </div>
      )}

      {showSurfaceModes && (
        <VlSegmentedControl
          value={surfaceMode}
          options={surfaces}
          size="sm"
          onChange={(m, ev) => setSurfaceMode(m, ev?.nativeEvent)}
        />
      )}
    </div>
  )
}

// ─── VlCalendar, VlDatePicker, VlTimePicker, VlDateTimePicker ────────
export interface VlCalendarProps {
  value?: string
  onChange?: (isoDate: string) => void
  className?: string
}

export function VlCalendar({ value, onChange, className = '' }: VlCalendarProps) {
  const initial = value ? new Date(value) : new Date()
  const [year, setYear] = useState(Number.isNaN(initial.getTime()) ? new Date().getFullYear() : initial.getFullYear())
  const [month, setMonth] = useState(Number.isNaN(initial.getTime()) ? new Date().getMonth() : initial.getMonth())

  const cells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const out: Array<{ label: number; iso: string; muted: boolean }> = []
    const prevDays = new Date(year, month, 0).getDate()
    for (let i = firstDay - 1; i >= 0; i--) {
      const d = prevDays - i
      const dt = new Date(year, month - 1, d)
      out.push({ label: d, iso: dt.toISOString().slice(0, 10), muted: true })
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      out.push({ label: d, iso, muted: false })
    }
    return out
  }, [year, month])

  const stepMonth = (delta: number) => {
    const dt = new Date(year, month + delta, 1)
    setYear(dt.getFullYear())
    setMonth(dt.getMonth())
  }

  return (
    <div className={`vl-calendar ${className}`.trim()}>
      <div className="vl-calendar-head">
        <button type="button" className="vl-icon-btn s-sm sh-circle" onClick={() => stepMonth(-1)}>
          <VlIcon name="chevron-left" size={14} />
        </button>
        <span>
          {year}-{String(month + 1).padStart(2, '0')}
        </span>
        <button type="button" className="vl-icon-btn s-sm sh-circle" onClick={() => stepMonth(1)}>
          <VlIcon name="chevron-right" size={14} />
        </button>
      </div>
      <div className="vl-calendar-grid">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((w) => (
          <span key={w} className="vl-calendar-weekday">
            {w}
          </span>
        ))}
        {cells.map((c) => (
          <button
            key={c.iso}
            type="button"
            className={`vl-calendar-day${c.muted ? ' is-muted' : ''}${c.iso === value ? ' is-selected' : ''}`}
            onClick={() => onChange?.(c.iso)}
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export interface VlDatePickerProps {
  value?: string
  onChange?: (isoDate: string) => void
  className?: string
}

export function VlDatePicker({ value = '', onChange, className = '' }: VlDatePickerProps) {
  return (
    <div className={`vl-input-wrap ${className}`.trim()}>
      <VlIcon name="calendar" size={14} style={{ color: 'var(--text-muted)' }} />
      <input
        type="date"
        value={value}
        className="vl-input"
        onChange={(e) => onChange?.(e.target.value)}
      />
    </div>
  )
}

export interface VlTimePickerProps {
  value?: string
  onChange?: (time: string) => void
  className?: string
}

export function VlTimePicker({ value = '', onChange, className = '' }: VlTimePickerProps) {
  return (
    <div className={`vl-input-wrap ${className}`.trim()}>
      <VlIcon name="clock" size={14} style={{ color: 'var(--text-muted)' }} />
      <input
        type="time"
        value={value}
        className="vl-input"
        onChange={(e) => onChange?.(e.target.value)}
      />
    </div>
  )
}

export interface VlDateTimePickerProps {
  value?: string
  onChange?: (dateTime: string) => void
  className?: string
}

export function VlDateTimePicker({ value = '', onChange, className = '' }: VlDateTimePickerProps) {
  return (
    <div className={`vl-input-wrap ${className}`.trim()}>
      <VlIcon name="calendar" size={14} style={{ color: 'var(--text-muted)' }} />
      <input
        type="datetime-local"
        value={value}
        className="vl-input"
        onChange={(e) => onChange?.(e.target.value)}
      />
    </div>
  )
}

// ─── VlTagInput ──────────────────────────────────────────────────────
export interface VlTagInputProps {
  value: string[]
  onChange?: (tags: string[]) => void
  placeholder?: string
  className?: string
}

export function VlTagInput({
  value,
  onChange,
  placeholder = 'Add tag...',
  className = '',
}: VlTagInputProps) {
  const [draft, setDraft] = useState('')
  const commit = () => {
    const clean = draft.trim()
    if (!clean) return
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
      <input
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={commit}
      />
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
  onFiles?: (files: DroppedFileItem[]) => void
  className?: string
}

export function VlFileDropzone({
  accept,
  multiple = false,
  label = 'Drop files here or click to browse',
  onFiles,
  className = '',
}: VlFileDropzoneProps) {
  const [drag, setDrag] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const emitFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return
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
      className={`vl-dropzone${drag ? ' is-drag' : ''} ${className}`.trim()}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault()
        setDrag(true)
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        style={{ display: 'none' }}
        onChange={(e) => emitFiles(e.target.files)}
      />
      <VlIcon name="upload" size={20} style={{ color: 'var(--accent-primary-text)', marginBottom: 6 }} />
      <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{label}</div>
    </div>
  )
}
