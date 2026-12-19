import '../../styles/forms.css'
import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'
import { useBackHandler } from '../../hooks/useBackNavigation'
import { useElasticPress } from '../../hooks/useElasticPress'
import { useLocale } from '../../hooks/useLocale'
import { useMotionOverlay } from '../../hooks/useMotionOverlay'
import { useNavScrubGesture } from '../../hooks/useNavScrubGesture'
import { useFocusMemory } from '../../styles/motion'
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

function assignRef<T>(ref: React.ForwardedRef<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value)
  else if (ref) ref.current = value
}

// ─── VlInput (1:1 Vue Parity) ────────────────────────────────────────
export interface VlInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'size' | 'prefix'> {
  value?: string | number
  onChange?: (value: string) => void
  onClear?: () => void
  shape?: 'rect' | 'pill'
  size?: 'sm' | 'md'
  label?: string
  hint?: string
  error?: string
  prefixIcon?: IconName
  suffixIcon?: IconName
  suffixText?: string
  prefix?: ReactNode
  suffix?: ReactNode
  clearable?: boolean
  elastic?: boolean
  textAlign?: 'left' | 'center' | 'right'
  ariaLabel?: string
}

export const VlInput = forwardRef<HTMLInputElement, VlInputProps>(function VlInput(
  {
    value = '',
    onChange,
    onClear,
    shape = 'rect',
    size = 'md',
    label,
    hint,
    error,
    prefixIcon,
    suffixIcon,
    suffixText,
    prefix,
    suffix,
    clearable = false,
    elastic,
    textAlign = 'left',
    ariaLabel,
    disabled = false,
    readOnly = false,
    placeholder,
    className = '',
    style,
    ...rest
  },
  forwardedRef,
) {
  const { messages } = useLocale()
  const boxRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const overlay = useMotionOverlay()

  const isElastic = !disabled && (elastic ?? (shape === 'pill' || prefixIcon === 'search'))
  const { elasticStyle, onPointerDown } = useElasticPress(boxRef, {
    enabled: isElastic,
    captureDrag: false,
    maxPull: 8,
    promoteZ: overlay.promote,
  })

  const strVal = value == null ? '' : String(value)

  return (
    <div
      className={`vl-field${error ? ' has-error' : ''}${disabled ? ' is-disabled' : ''} ${className}`.trim()}
      style={style}
    >
      {label && <label className="vl-field-label">{label}</label>}
      <div
        ref={boxRef}
        className={`vl-input-box sz-${size}${shape === 'pill' ? ' is-pill' : ''}${error ? ' has-error' : ''}${disabled ? ' is-disabled' : ''}`}
        style={elasticStyle}
        data-no-drawer-gesture=""
        data-no-header-drag=""
        onPointerDown={onPointerDown}
      >
        {prefix ?? (prefixIcon && <VlIcon name={prefixIcon} size={14} className="vl-input-lead" />)}
        <input
          ref={(node) => {
            inputRef.current = node
            assignRef(forwardedRef, node)
          }}
          value={strVal}
          disabled={disabled}
          readOnly={readOnly}
          placeholder={placeholder}
          aria-label={rest['aria-label'] ?? ariaLabel ?? label ?? placeholder}
          className="vl-input-native"
          style={textAlign !== 'left' ? { textAlign } : undefined}
          onChange={(e) => onChange?.(e.target.value)}
          {...rest}
        />
        {clearable && strVal.length > 0 && !disabled && !readOnly && (
          <button
            type="button"
            className="vl-input-clear shape-circle"
            title={messages.common.clear}
            aria-label={messages.common.clear}
            onClick={() => {
              onChange?.('')
              onClear?.()
              inputRef.current?.focus()
            }}
          >
            <VlIcon name="close" size={10} />
          </button>
        )}
        {suffixText && <span className="vl-input-suffix">{suffixText}</span>}
        {suffixIcon && <VlIcon name={suffixIcon} size={14} style={{ color: 'var(--text-muted)' }} />}
        {suffix}
      </div>
      {error ? (
        <div className="vl-field-error">{error}</div>
      ) : (
        hint && <div className="vl-field-hint">{hint}</div>
      )}
    </div>
  )
})

// ─── VlTextarea (1:1 Vue Parity) ─────────────────────────────────────
export interface VlTextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  value?: string
  onChange?: (value: string) => void
  label?: string
  hint?: string
  error?: string
  showCount?: boolean
  resize?: 'none' | 'vertical'
}

export const VlTextarea = forwardRef<HTMLTextAreaElement, VlTextareaProps>(function VlTextarea(
  {
    value = '',
    onChange,
    label,
    hint,
    error,
    showCount = false,
    resize = 'vertical',
    rows = 3,
    maxLength,
    disabled = false,
    className = '',
    style,
    ...rest
  },
  ref,
) {
  const lengthText = maxLength ? `${value.length} / ${maxLength}` : `${value.length}`
  return (
    <div className={`vl-field ${className}`.trim()} style={style}>
      {(label || showCount) && (
        <div className="vl-field-head">
          {label && <label className="vl-field-label">{label}</label>}
          {showCount && <span className="vl-field-count">{lengthText}</span>}
        </div>
      )}
      <div
        className={`vl-textarea-box shape-rect${error ? ' has-error' : ''}${disabled ? ' is-disabled' : ''}`}
        data-no-drawer-gesture=""
        data-no-header-drag=""
      >
        <textarea
          ref={ref}
          rows={rows}
          maxLength={maxLength}
          value={value}
          disabled={disabled}
          className="vl-textarea-native"
          style={{ resize }}
          onChange={(e) => onChange?.(e.target.value)}
          {...rest}
        />
      </div>
      {error ? (
        <div className="vl-field-error">{error}</div>
      ) : (
        hint && <div className="vl-field-hint">{hint}</div>
      )}
    </div>
  )
})

// ─── VlSelect (1:1 Vue WinUI ComboBox + Sliding Hover Band) ──────────
export interface SelectOption<V extends string | number = string> {
  value: V
  label: string
  description?: string
  icon?: IconName
  badge?: string
  disabled?: boolean
}

export interface VlSelectProps<V extends string | number = string> {
  value: V
  options: SelectOption<V>[]
  onChange?: (value: V, option?: SelectOption<V>) => void
  shape?: 'rect' | 'pill'
  label?: string
  hint?: string
  error?: string
  placeholder?: string
  searchable?: boolean
  searchPlaceholder?: string
  emptyText?: string
  clearable?: boolean
  disabled?: boolean
  teleport?: boolean
  ariaLabel?: string
  className?: string
}

export function VlSelect<V extends string | number = string>({
  value,
  options,
  onChange,
  shape = 'rect',
  label,
  hint,
  error,
  placeholder,
  searchable = false,
  searchPlaceholder,
  emptyText,
  clearable = false,
  disabled = false,
  teleport = true,
  ariaLabel,
  className = '',
}: VlSelectProps<V>) {
  const { messages } = useLocale()
  const focusMem = useFocusMemory()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const [floatingStyle, setFloatingStyle] = useState<CSSProperties>({})
  const [hoverBandStyle, setHoverBandStyle] = useState<CSSProperties | null>(null)

  const hostRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])

  const selectedOption = useMemo(
    () => options.find((o) => String(o.value) === String(value ?? '')) ?? null,
    [options, value],
  )

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        String(o.value).toLowerCase().includes(q) ||
        (o.description && o.description.toLowerCase().includes(q)),
    )
  }, [options, query])

  const closeMenu = useCallback(
    (restore = false) => {
      setOpen(false)
      setQuery('')
      setHighlightedIndex(-1)
      setHoverBandStyle(null)
      if (restore) {
        focusMem.restore()
        triggerRef.current?.focus()
      }
    },
    [focusMem],
  )

  useBackHandler(
    open,
    () => {
      closeMenu(true)
      return true
    },
    260,
  )

  const updatePosition = useCallback(() => {
    if (typeof window === 'undefined' || !triggerRef.current || !teleport) return
    const rect = triggerRef.current.getBoundingClientRect()
    const vw = window.innerWidth || 1024
    const vh = window.innerHeight || 768
    const maxHeight = Math.max(140, Math.min(320, vh - 24))
    const width = Math.min(vw - 16, Math.max(rect.width, 180))
    const left = Math.max(8, Math.min(rect.left, vw - width - 8))
    const selIdx = Math.max(
      0,
      filteredOptions.findIndex((o) => String(o.value) === String(value ?? '')),
    )
    const estItemH = Math.max(34, Math.round(rect.height || 34)) + 2
    const searchHeaderH = searchable ? estItemH + 14 : 0
    const estMenuH = Math.max(
      54,
      Math.min(maxHeight, searchHeaderH + Math.max(1, filteredOptions.length) * estItemH + 10),
    )
    const desiredTop = rect.top - (searchHeaderH + selIdx * estItemH + 5)
    const clampedTop = Math.max(8, Math.min(desiredTop, vh - estMenuH - 8))
    setFloatingStyle({
      position: 'fixed',
      left,
      top: clampedTop,
      width,
      maxHeight,
      zIndex: 260,
    })
  }, [filteredOptions, searchable, teleport, value])

  useLayoutEffect(() => {
    if (!open) return
    const el = highlightedIndex >= 0 ? optionRefs.current[highlightedIndex] : null
    if (!el || el.offsetHeight <= 0) {
      setHoverBandStyle(null)
      return
    }
    setHoverBandStyle({
      transform: `translate3d(0, ${el.offsetTop}px, 0)`,
      height: `${el.offsetHeight}px`,
    })
  }, [highlightedIndex, open, filteredOptions.length])

  useEffect(() => {
    if (!open) return
    updatePosition()
    const onDocDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (
        hostRef.current &&
        !hostRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        closeMenu(false)
      }
    }
    const onWinScroll = () => updatePosition()
    document.addEventListener('pointerdown', onDocDown)
    window.addEventListener('resize', onWinScroll, { passive: true })
    window.addEventListener('scroll', onWinScroll, { passive: true, capture: true })
    return () => {
      document.removeEventListener('pointerdown', onDocDown)
      window.removeEventListener('resize', onWinScroll)
      window.removeEventListener('scroll', onWinScroll, true)
    }
  }, [open, closeMenu, updatePosition])

  const openMenu = () => {
    if (disabled) return
    focusMem.capture()
    setOpen(true)
    setQuery('')
    const idx = filteredOptions.findIndex(
      (o) => !o.disabled && String(o.value) === String(value ?? ''),
    )
    setHighlightedIndex(idx >= 0 ? idx : filteredOptions.findIndex((o) => !o.disabled))
    if (searchable) {
      queueMicrotask(() => searchInputRef.current?.focus())
    }
  }

  const commitIdx = (idx: number) => {
    const opt = filteredOptions[idx]
    if (!opt || opt.disabled) return
    onChange?.(opt.value, opt)
    closeMenu(true)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (disabled) return
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        openMenu()
      }
      return
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      closeMenu(true)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightedIndex((i) => Math.min(filteredOptions.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightedIndex((i) => Math.max(0, i - 1))
    } else if (e.key === 'Home') {
      e.preventDefault()
      setHighlightedIndex(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setHighlightedIndex(Math.max(0, filteredOptions.length - 1))
    } else if (e.key === 'Enter' && highlightedIndex >= 0) {
      e.preventDefault()
      commitIdx(highlightedIndex)
    }
  }

  const menuEl = open ? (
    <div
      ref={menuRef}
      role="listbox"
      className={`vl-select-menu shape-rect${teleport ? '' : ' is-inline'}`}
      style={teleport ? floatingStyle : undefined}
      onKeyDown={handleKeyDown}
    >
      {searchable && (
        <div className="vl-select-search-row">
          <div className="vl-select-search-pill">
            <VlIcon name="search" size={13} className="vl-select-search-icon" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              placeholder={searchPlaceholder ?? messages.select.searchPlaceholder}
              aria-label={messages.select.filterAria}
              className="vl-select-search-input"
              onChange={(e) => {
                setQuery(e.target.value)
                setHighlightedIndex(0)
              }}
            />
          </div>
        </div>
      )}
      <div className="vl-select-scroll">
        {filteredOptions.length === 0 ? (
          <div className="vl-select-empty">{emptyText ?? messages.select.emptyText}</div>
        ) : (
          <div className="vl-select-options-stage">
            {hoverBandStyle && <span className="vl-select-hover-band" style={hoverBandStyle} aria-hidden="true" />}
            {filteredOptions.map((opt, idx) => {
              const isSelected = String(opt.value) === String(value ?? '')
              const isHighlighted = idx === highlightedIndex
              return (
                <button
                  key={String(opt.value)}
                  ref={(el) => {
                    optionRefs.current[idx] = el
                  }}
                  type="button"
                  role="option"
                  disabled={opt.disabled}
                  aria-selected={isSelected}
                  style={{ '--vl-opt-delay': `${Math.min(idx, 6) * 18}ms` } as CSSProperties}
                  className={`vl-select-option${isSelected ? ' selected is-active' : ''}${isHighlighted ? ' highlighted is-highlight' : ''}${opt.disabled ? ' disabled' : ''}`}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onClick={() => commitIdx(idx)}
                >
                  <span className="vl-opt-bar" aria-hidden="true" />
                  {opt.icon && <VlIcon name={opt.icon} size={14} className="vl-opt-icon" />}
                  <span className="vl-opt-body">
                    <span className="vl-opt-label">{opt.label}</span>
                    {opt.description && <span className="vl-opt-desc">{opt.description}</span>}
                  </span>
                  {opt.badge && <span className="vl-opt-badge shape-pill">{opt.badge}</span>}
                  {isSelected && <VlIcon name="check" size={14} className="vl-opt-check" />}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  ) : null

  return (
    <div ref={hostRef} className={`vl-select-host ${className}`.trim()} onKeyDown={handleKeyDown}>
      {label && <label className="vl-field-label">{label}</label>}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel ?? label}
        className={`vl-select-trigger${shape === 'pill' ? ' is-pill' : ''}${open ? ' is-open' : ''}${error ? ' has-error' : ''}${disabled ? ' is-disabled' : ''}${!selectedOption ? ' is-placeholder' : ''}`}
        onClick={() => (open ? closeMenu(true) : openMenu())}
      >
        {selectedOption?.icon && <VlIcon name={selectedOption.icon} size={14} className="vl-select-lead-icon" />}
        <span className="vl-select-value-text">
          {selectedOption?.label ?? placeholder ?? messages.select.placeholder}
        </span>
        {selectedOption?.badge && <span className="vl-select-val-badge shape-pill">{selectedOption.badge}</span>}
        {clearable && selectedOption && !disabled && (
          <span
            role="button"
            tabIndex={-1}
            aria-label={messages.common.clear}
            onClick={(e) => {
              e.stopPropagation()
              onChange?.('' as V)
            }}
            style={{ display: 'inline-flex', color: 'var(--text-muted)' }}
          >
            <VlIcon name="close" size={12} />
          </span>
        )}
        <VlIcon name="chevron-down" size={14} className={`vl-select-caret${open ? ' flipped' : ''}`} />
      </button>

      {error ? (
        <div className="vl-field-error">{error}</div>
      ) : (
        hint && <div className="vl-field-hint">{hint}</div>
      )}

      {menuEl && (teleport && typeof document !== 'undefined' ? createPortal(menuEl, document.body) : menuEl)}
    </div>
  )
}

// ─── VlCheckbox (1:1 Vue Parity) ─────────────────────────────────────
export interface VlCheckboxProps {
  checked: boolean
  indeterminate?: boolean
  onChange?: (checked: boolean) => void
  label?: string
  description?: string
  tone?: 'primary' | 'secondary'
  disabled?: boolean
  className?: string
}

export function VlCheckbox({
  checked,
  indeterminate = false,
  onChange,
  label,
  description,
  tone = 'primary',
  disabled = false,
  className = '',
}: VlCheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={label}
      disabled={disabled}
      className={`vl-check-row shape-rect${disabled ? ' is-disabled' : ''} ${className}`.trim()}
      onClick={() => !disabled && onChange?.(!checked)}
    >
      <span
        className={`vl-check-box shape-rect t-${tone}${checked || indeterminate ? ' checked' : ''}`}
        aria-hidden="true"
      >
        {indeterminate ? (
          <VlIcon name="minus" size={11} />
        ) : (
          checked && <VlIcon name="check" size={11} />
        )}
      </span>
      {(label || description) && (
        <span className="vl-check-text">
          {label && <span className="vl-check-label">{label}</span>}
          {description && <span className="vl-check-desc">{description}</span>}
        </span>
      )}
    </button>
  )
}

// ─── VlRadioGroup (1:1 Vue Parity with Card Variant & Scale Dot) ─────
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
  direction?: 'horizontal' | 'vertical' | 'row' | 'column'
  variant?: 'circle' | 'card'
  tone?: 'primary' | 'secondary'
  disabled?: boolean
  ariaLabel?: string
  className?: string
}

export function VlRadioGroup<V extends string = string>({
  value,
  options,
  onChange,
  direction = 'column',
  variant = 'circle',
  tone = 'primary',
  disabled = false,
  ariaLabel,
  className = '',
}: VlRadioGroupProps<V>) {
  const { messages } = useLocale()
  const dirClass = direction === 'horizontal' || direction === 'row' ? 'dir-row' : 'dir-column'
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel ?? messages.radioGroup.ariaLabel}
      className={`vl-radio-group ${dirClass} v-${variant} ${className}`.trim()}
    >
      {options.map((opt) => {
        const active = opt.value === value
        const isDis = disabled || Boolean(opt.disabled)
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={isDis}
            className={`vl-radio-item shape-rect t-${tone}${active ? ' active' : ''}${isDis ? ' is-disabled' : ''}`}
            onClick={() => !isDis && !active && onChange?.(opt.value)}
          >
            <span className="vl-radio-outer shape-circle" aria-hidden="true">
              <span className="vl-radio-inner shape-circle" />
            </span>
            <span className="vl-radio-text">
              <span className="vl-radio-label">{opt.label}</span>
              {opt.description && <span className="vl-radio-desc">{opt.description}</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}

// ─── VlSlider (1:1 Vue Parity — 0px Square -> Circle Morph Thumb) ────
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
  showValue = true,
  tone = 'primary',
  disabled = false,
  className = '',
}: VlSliderProps) {
  const [dragging, setDragging] = useState(false)
  const pct = Math.max(0, Math.min(100, ((value - min) / Math.max(1e-9, max - min)) * 100))

  useEffect(() => {
    if (!dragging || typeof window === 'undefined') return
    const stop = () => setDragging(false)
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    return () => {
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
    }
  }, [dragging])

  return (
    <div
      className={`vl-slider t-${tone}${disabled ? ' is-disabled' : ''}${dragging ? ' is-dragging' : ''} ${className}`.trim()}
      data-no-drawer-gesture=""
      data-no-header-drag=""
    >
      {(label || showValue) && (
        <div className="vl-slider-head">
          {label && <span className="vl-slider-label">{label}</span>}
          {showValue && (
            <span className="vl-slider-val">
              {value}
              {unit}
            </span>
          )}
        </div>
      )}
      <div className="vl-slider-rail-wrap">
        <div className="vl-slider-track shape-rect">
          <div className="vl-slider-fill shape-rect" style={{ width: `${pct}%` }} />
        </div>
        <div className="vl-slider-thumb" style={{ left: `${pct}%` }} aria-hidden="true" />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          aria-label={label}
          className="vl-slider-native"
          onPointerDown={() => !disabled && setDragging(true)}
          onChange={(e) => {
            const num = Number(e.target.value)
            if (Number.isFinite(num)) onChange?.(num)
          }}
        />
      </div>
    </div>
  )
}

// ─── VlStepper (1:1 Vue Parity — 0px -> Circle Morph Buttons) ────────
export interface VlStepperProps {
  value: number
  onChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  precision?: number
  label?: string
  hint?: string
  unit?: string
  decrementLabel?: string
  incrementLabel?: string
  showValue?: boolean
  editable?: boolean
  disabled?: boolean
  className?: string
}

export function VlStepper({
  value,
  onChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  precision = 2,
  label,
  hint,
  unit = '',
  decrementLabel = '-',
  incrementLabel = '+',
  showValue = true,
  editable = false,
  disabled = false,
  className = '',
}: VlStepperProps) {
  const { messages } = useLocale()
  const [draft, setDraft] = useState(String(value))
  useEffect(() => {
    setDraft(String(value))
  }, [value])

  const factor = 10 ** precision
  const canDec = !disabled && value - step >= min - 1e-9
  const canInc = !disabled && value + step <= max + 1e-9
  const formatted = `${Math.round(value * factor) / factor}${unit}`

  const adjust = (delta: number) => {
    if (disabled) return
    const raw = Math.round((value + delta) * factor) / factor
    onChange?.(Math.max(min, Math.min(max, raw)))
  }

  const commitDraft = () => {
    const num = Number(draft.trim())
    if (Number.isFinite(num)) {
      const rounded = Math.round(num * factor) / factor
      const clamped = Math.max(min, Math.min(max, rounded))
      onChange?.(clamped)
      setDraft(String(clamped))
    } else {
      setDraft(String(value))
    }
  }

  return (
    <div className={`vl-stepper-wrap${label ? ' has-label' : ''} ${className}`.trim()}>
      {(label || hint) && (
        <div className="vl-stepper-meta">
          {label && <span className="vl-stepper-label">{label}</span>}
          {hint && <span className="vl-stepper-hint">{hint}</span>}
        </div>
      )}
      <div className="vl-stepper-controls">
        <button
          type="button"
          className="vl-step-btn"
          disabled={!canDec}
          aria-label="Decrease"
          title={messages.stepper.decTitle(decrementLabel)}
          onClick={() => adjust(-step)}
        >
          {decrementLabel}
        </button>
        {editable ? (
          <span className="vl-step-edit-box">
            <input
              type="text"
              inputMode="decimal"
              value={draft}
              disabled={disabled}
              aria-label={label || 'Value'}
              className="vl-step-input"
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitDraft}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  commitDraft()
                }
              }}
            />
            {unit && <span className="vl-step-unit">{unit}</span>}
          </span>
        ) : (
          showValue && <span className="vl-step-value">{formatted}</span>
        )}
        <button
          type="button"
          className="vl-step-btn"
          disabled={!canInc}
          aria-label="Increase"
          title={messages.stepper.incTitle(incrementLabel)}
          onClick={() => adjust(step)}
        >
          {incrementLabel}
        </button>
      </div>
    </div>
  )
}

// ─── VlSegmentedControl (1:1 Vue Parity using useNavScrubGesture) ────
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
  const { messages } = useLocale()
  const trackRef = useRef<HTMLDivElement | null>(null)
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([])
  const [ind, setInd] = useState({ x: 0, w: 0, ready: false, animated: false })

  const scrub = useNavScrubGesture({
    axis: 'x',
    getContainer: () => trackRef.current,
    getItems: () => btnRefs.current,
    getActiveIndex: () => options.findIndex((o) => o.value === value),
    maxOvershoot: 14,
    onCommit: (idx, ev) => {
      const opt = options[idx]
      if (!opt) return
      const btn = btnRefs.current[idx]
      if (btn && btn.offsetWidth > 0) {
        setInd({ x: btn.offsetLeft, w: btn.offsetWidth, ready: true, animated: true })
      }
      if (opt.value !== value) {
        onChange?.(opt.value, { nativeEvent: ev } as unknown as ReactMouseEvent<HTMLButtonElement>)
      }
    },
  })

  const measure = useCallback(
    (enableAnim: boolean) => {
      if (variant !== 'sliding') return
      const idx = Math.max(0, options.findIndex((o) => o.value === value))
      const btn = btnRefs.current[idx]
      if (!btn || btn.offsetWidth <= 0) return
      setInd((prev) => ({
        x: btn.offsetLeft,
        w: btn.offsetWidth,
        ready: true,
        animated: enableAnim && prev.ready,
      }))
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

  if (variant === 'morph-grid') {
    const gridCols = columns ?? Math.max(1, options.length)
    return (
      <div
        role="radiogroup"
        aria-label={ariaLabel ?? messages.segmentedControl.ariaLabel}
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
                  className={`vl-morph-option size-${size}${active ? ' active' : ''}${pressed ? ' is-pressed' : ''}`}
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

  const displayValue =
    scrub.dragging || (scrub.pressed && scrub.pressTargetPos !== null)
      ? scrub.coveredIndex !== null
        ? options[scrub.coveredIndex]?.value ?? null
        : null
      : value

  const activeIdx = Math.max(0, options.findIndex((o) => o.value === value))
  const count = Math.max(1, options.length)

  const x =
    scrub.dragging && scrub.dragStartPos !== null
      ? scrub.dragStartPos
      : scrub.pressed && scrub.pressTargetPos !== null
        ? scrub.pressTargetPos
        : ind.x
  const w =
    scrub.dragging && scrub.dragSize !== null
      ? scrub.dragSize
      : scrub.pressed && scrub.pressTargetSize !== null
        ? scrub.pressTargetSize
        : ind.w

  const indicatorStyle: CSSProperties =
    ind.ready && w > 0
      ? { width: `${w}px`, transform: `translate3d(${x}px, 0, 0)` }
      : {
          left: `calc(2px + (${activeIdx} * (100% - 4px) / ${count}))`,
          width: `calc((100% - 4px) / ${count})`,
        }

  return (
    <div
      ref={trackRef}
      role="radiogroup"
      aria-label={ariaLabel ?? messages.segmentedControl.ariaLabel}
      data-no-drawer-gesture=""
      data-no-header-drag=""
      className={`vl-seg-track size-${size} surf-${surface}${fullWidth ? ' full-width' : ''}${compactLabels ? ' compact-labels' : ''}${scrub.pressed ? ' pressed' : ''}${scrub.dragging ? ' dragging' : ''} ${className}`.trim()}
    >
      <span
        className={`vl-seg-indicator${(ind.animated || (scrub.pressed && scrub.pressTargetPos !== null)) && !scrub.dragging ? ' animated' : ''}${scrub.pressed ? ' pressed' : ''}${scrub.dragging ? ' dragging' : ''}`}
        style={indicatorStyle}
        aria-hidden="true"
      />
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
            className={`vl-seg-item${active ? ' active' : ''}`}
            onPointerDown={(e) => scrub.onPointerDown(e, idx)}
            onClick={(e) => {
              if (scrub.consumeSuppressedClick()) return
              onChange?.(opt.value, e)
            }}
          >
            {opt.icon && <VlIcon name={opt.icon} size={size === 'sm' ? 11 : 12} />}
            <span>{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}

// ─── VlTagInput (1:1 Vue Parity) ─────────────────────────────────────
export interface VlTagInputProps {
  value: string[]
  onChange?: (tags: string[]) => void
  label?: string
  hint?: string
  placeholder?: string
  maxTags?: number
  tone?: 'primary' | 'secondary' | 'neutral'
  shape?: 'pill' | 'rect'
  disabled?: boolean
  className?: string
}

export function VlTagInput({
  value,
  onChange,
  label,
  hint,
  placeholder,
  maxTags = 20,
  tone = 'secondary',
  shape = 'pill',
  disabled = false,
  className = '',
}: VlTagInputProps) {
  const { messages } = useLocale()
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLInputElement | null>(null)

  const addTag = (raw: string) => {
    if (disabled) return
    const clean = raw.trim().replace(/^,|,$/g, '')
    if (!clean) return
    if (value.includes(clean)) {
      setDraft('')
      return
    }
    if (value.length >= maxTags) return
    onChange?.([...value, clean])
    setDraft('')
  }

  return (
    <div className={`vl-field ${className}`.trim()}>
      {label && <label className="vl-field-label">{label}</label>}
      <div
        className={`vl-tag-input-box shape-rect${disabled ? ' is-disabled' : ''}`}
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((tag, idx) => (
          <VlTag
            key={tag}
            tone={tone}
            shape={shape}
            closable={!disabled}
            onClose={() => onChange?.(value.filter((_, i) => i !== idx))}
          >
            {tag}
          </VlTag>
        ))}
        <input
          ref={inputRef}
          type="text"
          value={draft}
          disabled={disabled || value.length >= maxTags}
          placeholder={
            value.length < maxTags
              ? placeholder ?? messages.tagInput.placeholder
              : messages.tagInput.maxItems(maxTags)
          }
          className="vl-tag-input-raw"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => addTag(draft)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              addTag(draft)
            } else if (e.key === 'Backspace' && !draft && value.length > 0) {
              onChange?.(value.slice(0, -1))
            }
          }}
        />
        {draft.trim() && !disabled && (
          <button
            type="button"
            className="vl-tag-add-btn shape-circle"
            aria-label={messages.tagInput.addTagAria}
            onClick={(e) => {
              e.stopPropagation()
              addTag(draft)
            }}
          >
            <VlIcon name="plus" size={11} />
          </button>
        )}
      </div>
      {hint && <div className="vl-field-hint">{hint}</div>}
    </div>
  )
}

// ─── VlFileDropzone (1:1 Vue Parity with File List) ──────────────────
export interface DroppedFileItem {
  name: string
  size: number
  type: string
  file: File
  raw: File
}

export interface VlFileDropzoneProps {
  accept?: string
  multiple?: boolean
  disabled?: boolean
  title?: string
  subtitle?: string
  /** Alias for title */
  label?: string
  /** Alias for subtitle */
  hint?: string
  onFiles?: (files: DroppedFileItem[]) => void
  onSelect?: (files: DroppedFileItem[]) => void
  onRemove?: (index: number) => void
  className?: string
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function VlFileDropzone({
  accept,
  multiple = true,
  disabled = false,
  title,
  subtitle,
  label,
  hint,
  onFiles,
  onSelect,
  onRemove,
  className = '',
}: VlFileDropzoneProps) {
  const { messages } = useLocale()
  const [dragActive, setDragActive] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<DroppedFileItem[]>([])
  const inputRef = useRef<HTMLInputElement | null>(null)

  const handleFileList = (list: FileList | null) => {
    if (!list || !list.length || disabled) return
    const incoming: DroppedFileItem[] = Array.from(list).map((f) => ({
      name: f.name,
      size: f.size,
      type: f.type,
      file: f,
      raw: f,
    }))
    const next = multiple ? [...selectedFiles, ...incoming] : incoming.slice(0, 1)
    setSelectedFiles(next)
    onFiles?.(next)
    onSelect?.(next)
  }

  const removeFile = (idx: number) => {
    const next = selectedFiles.filter((_, i) => i !== idx)
    setSelectedFiles(next)
    onRemove?.(idx)
    onFiles?.(next)
    onSelect?.(next)
  }

  return (
    <div className={`vl-dropzone-wrap ${className}`.trim()}>
      <div
        role="button"
        tabIndex={0}
        className={`vl-dropzone shape-rect${dragActive ? ' dragging' : ''}${disabled ? ' disabled' : ''}`}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !disabled) {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(e: DragEvent<HTMLDivElement>) => {
          e.preventDefault()
          if (!disabled) setDragActive(true)
        }}
        onDragLeave={(e: DragEvent<HTMLDivElement>) => {
          e.preventDefault()
          setDragActive(false)
        }}
        onDrop={(e: DragEvent<HTMLDivElement>) => {
          e.preventDefault()
          setDragActive(false)
          handleFileList(e.dataTransfer?.files ?? null)
        }}
      >
        <input
          ref={inputRef}
          type="file"
          className="vl-dropzone-input"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          onChange={(e) => handleFileList(e.target.files)}
        />
        <span className="vl-dropzone-badge shape-circle">
          <VlIcon name="upload" size={18} />
        </span>
        <strong className="vl-dropzone-title">{title ?? label ?? messages.fileDropzone.title}</strong>
        <span className="vl-dropzone-sub">{subtitle ?? hint ?? messages.fileDropzone.subtitle}</span>
      </div>

      {selectedFiles.length > 0 && (
        <div className="vl-dropzone-list">
          {selectedFiles.map((file, idx) => (
            <div key={`${file.name}-${idx}`} className="vl-file-row shape-rect">
              <VlIcon name="doc" size={14} className="vl-file-icon" />
              <span className="vl-file-name">{file.name}</span>
              <span className="vl-file-size">{formatBytes(file.size)}</span>
              <button
                type="button"
                className="vl-file-del shape-circle"
                aria-label={messages.fileDropzone.removeFile}
                onClick={() => removeFile(idx)}
              >
                <VlIcon name="close" size={10} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
