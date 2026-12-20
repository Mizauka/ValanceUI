import { createElasticPressController } from '../../controllers/elasticPressController'
import { MOTION_OVERLAY_CONTEXT } from '../../controllers/motionOverlayController'
import { createNavScrubController } from '../../controllers/navScrubController'
import { defineVlComponent, VlProp } from '../../kernel/component'
import { computed, signal } from '../../kernel/signal'
import { cx, domRef, rawEvent, VlPortal, vl } from '../../kernel/vnode'
import { registerBackHandler } from '../../stores/backStackStore'
import { messagesSignal } from '../../stores/localeStore'
import { VlFocusMemory } from '../../styles/motion'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlElasticPress, VlTag, type VlMouseEvent } from '../primitives'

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
export interface VlInputProps {
  modelValue?: string | number
  value?: string | number
  defaultValue?: string | number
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
  prefix?: any
  suffix?: any
  clearable?: boolean
  elastic?: boolean
  textAlign?: 'left' | 'center' | 'right'
  ariaLabel?: string
  type?: string
  name?: string
  placeholder?: string
  disabled?: boolean
  readOnly?: boolean
  readonly?: boolean
  autoFocus?: boolean
  maxLength?: number
  className?: string
  style?: Record<string, string | number | undefined>
}

export interface VlInputHandle {
  focus: () => void
  blur: () => void
}

export const VlInput = defineVlComponent<VlInputProps, VlInputHandle>({
  name: 'VlInput',
  props: {
    modelValue: VlProp.optional<string | number>(),
    value: VlProp.optional<string | number>(),
    defaultValue: '',
    shape: VlProp.def<'rect' | 'pill'>('rect'),
    size: VlProp.def<'sm' | 'md'>('md'),
    label: VlProp.optional<string>(),
    hint: VlProp.optional<string>(),
    error: VlProp.optional<string>(),
    prefixIcon: VlProp.optional<IconName>(),
    suffixIcon: VlProp.optional<IconName>(),
    suffixText: VlProp.optional<string>(),
    clearable: false,
    elastic: VlProp.bool(),
    textAlign: VlProp.def<'left' | 'center' | 'right'>('left'),
    ariaLabel: VlProp.optional<string>(),
    type: 'text',
    name: VlProp.optional<string>(),
    placeholder: VlProp.optional<string>(),
    disabled: false,
    readOnly: false,
    readonly: false,
    autoFocus: false,
    maxLength: VlProp.optional<number>(),
  },
  slots: ['prefix', 'suffix'],
  emits: ['update:modelValue', 'clear', 'focus', 'blur', 'keydown', 'enter'],
  setup(ctx) {
    const model = ctx.model<string | number>({
      prop: 'modelValue',
      aliases: ['value'],
      defaultProp: 'defaultValue',
      defaultValue: '',
    })

    const boxRef = domRef<HTMLDivElement>()
    const inputRef = domRef<HTMLInputElement>()
    const overlay = ctx.inject(MOTION_OVERLAY_CONTEXT)

    const isElastic = computed(() => {
      if (ctx.props.disabled) return false
      if (ctx.props.elastic !== undefined) return ctx.props.elastic
      return ctx.props.shape === 'pill' || ctx.props.prefixIcon === 'search'
    })

    const elasticCtrl = createElasticPressController(() => boxRef.current, {
      enabled: () => isElastic.value,
      captureDrag: false,
      maxPull: 8,
      promoteZ: overlay.promote,
    })
    ctx.onCleanup(() => elasticCtrl.dispose())

    ctx.expose({
      focus: () => inputRef.current?.focus(),
      blur: () => inputRef.current?.blur(),
    })

    return () => {
      const {
        shape = 'rect',
        size = 'md',
        label,
        hint,
        error,
        prefixIcon,
        suffixIcon,
        suffixText,
        clearable,
        textAlign = 'left',
        ariaLabel,
        type = 'text',
        name,
        placeholder,
        disabled,
        readOnly,
        readonly,
        autoFocus,
        maxLength,
      } = ctx.props
      const ro = Boolean(readOnly || readonly)
      const strVal = model.value == null ? '' : String(model.value)
      const messages = messagesSignal.value

      return (
        <div class={cx('vl-field', Boolean(error) && 'has-error', disabled && 'is-disabled')}>
          {label && <label class="vl-field-label">{label}</label>}
          <div
            ref={boxRef}
            class={cx(
              'vl-input-box',
              `sz-${size}`,
              shape === 'pill' && 'is-pill',
              Boolean(error) && 'has-error',
              disabled && 'is-disabled',
            )}
            style={elasticCtrl.elasticStyle.value}
            data-no-drawer-gesture=""
            data-no-header-drag=""
            onPointerDown={(e) => elasticCtrl.onPointerDown(e)}
          >
            {ctx.hasSlot('prefix')
              ? ctx.slot('prefix')
              : prefixIcon && <VlIcon name={prefixIcon} size={14} className="vl-input-lead" />}
            <input
              ref={inputRef}
              type={type}
              name={name}
              value={strVal}
              disabled={disabled}
              readOnly={ro}
              autoFocus={autoFocus}
              maxLength={maxLength}
              placeholder={placeholder}
              aria-label={ariaLabel ?? label ?? placeholder}
              class="vl-input-native"
              style={textAlign !== 'left' ? { textAlign } : undefined}
              onInput={(e) => {
                model.set((e.target as HTMLInputElement).value)
              }}
              onFocus={(e) => ctx.emit('focus', e)}
              onBlur={(e) => ctx.emit('blur', e)}
              onKeyDown={(e) => {
                ctx.emit('keydown', e)
                if (e.key === 'Enter') ctx.emit('enter', e)
              }}
            />
            {clearable && strVal.length > 0 && !disabled && !ro && (
              <button
                type="button"
                class="vl-input-clear shape-circle"
                title={messages.common.clear}
                aria-label={messages.common.clear}
                onClick={() => {
                  model.set('')
                  ctx.emit('clear')
                  inputRef.current?.focus()
                }}
              >
                <VlIcon name="close" size={10} />
              </button>
            )}
            {suffixText && <span class="vl-input-suffix">{suffixText}</span>}
            {suffixIcon && (
              <VlIcon name={suffixIcon} size={14} style={{ color: 'var(--text-muted)' }} />
            )}
            {ctx.hasSlot('suffix') && ctx.slot('suffix')}
          </div>
          {error ? (
            <div class="vl-field-error">{error}</div>
          ) : (
            hint && <div class="vl-field-hint">{hint}</div>
          )}
        </div>
      )
    }
  },
})

// ─── VlTextarea ──────────────────────────────────────────────────────
export interface VlTextareaProps {
  modelValue?: string
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  label?: string
  hint?: string
  error?: string
  placeholder?: string
  rows?: number
  maxLength?: number
  showCount?: boolean
  resize?: 'none' | 'vertical'
  disabled?: boolean
  readOnly?: boolean
  className?: string
  style?: Record<string, string | number | undefined>
}

export const VlTextarea = defineVlComponent<VlTextareaProps>({
  name: 'VlTextarea',
  props: {
    modelValue: VlProp.optional<string>(),
    value: VlProp.optional<string>(),
    defaultValue: '',
    label: VlProp.optional<string>(),
    hint: VlProp.optional<string>(),
    error: VlProp.optional<string>(),
    placeholder: VlProp.optional<string>(),
    rows: 3,
    maxLength: VlProp.optional<number>(),
    showCount: false,
    resize: VlProp.def<'none' | 'vertical'>('vertical'),
    disabled: false,
    readOnly: false,
  },
  emits: ['update:modelValue', 'focus', 'blur'],
  setup(ctx) {
    const model = ctx.model<string>({
      prop: 'modelValue',
      aliases: ['value'],
      defaultProp: 'defaultValue',
      defaultValue: '',
    })

    return () => {
      const {
        label,
        hint,
        error,
        placeholder,
        rows = 3,
        maxLength,
        showCount,
        resize = 'vertical',
        disabled,
        readOnly,
      } = ctx.props
      const val = model.value ?? ''
      const lengthText = maxLength ? `${val.length} / ${maxLength}` : `${val.length}`

      return (
        <div class="vl-field">
          {(label || showCount) && (
            <div class="vl-field-head">
              {label && <label class="vl-field-label">{label}</label>}
              {showCount && <span class="vl-field-count">{lengthText}</span>}
            </div>
          )}
          <div
            class={cx(
              'vl-textarea-box shape-rect',
              Boolean(error) && 'has-error',
              disabled && 'is-disabled',
            )}
            data-no-drawer-gesture=""
            data-no-header-drag=""
          >
            <textarea
              rows={rows}
              maxLength={maxLength}
              value={val}
              disabled={disabled}
              readOnly={readOnly}
              placeholder={placeholder}
              class="vl-textarea-native"
              style={{ resize }}
              onInput={(e) => model.set((e.target as HTMLTextAreaElement).value)}
              onFocus={(e) => ctx.emit('focus', e)}
              onBlur={(e) => ctx.emit('blur', e)}
            />
          </div>
          {error ? (
            <div class="vl-field-error">{error}</div>
          ) : (
            hint && <div class="vl-field-hint">{hint}</div>
          )}
        </div>
      )
    }
  },
})

// ─── VlSelect ────────────────────────────────────────────────────────
export interface SelectOption<V extends string | number = string> {
  value: V
  label: string
  description?: string
  icon?: IconName
  badge?: string
  disabled?: boolean
}

export interface VlSelectProps<V extends string | number = string> {
  modelValue?: V
  value?: V
  defaultValue?: V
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

export const VlSelect = defineVlComponent<VlSelectProps<any>>({
  name: 'VlSelect',
  props: {
    modelValue: VlProp.optional<any>(),
    value: VlProp.optional<any>(),
    defaultValue: VlProp.optional<any>(),
    options: VlProp.def<SelectOption<any>[]>(() => []),
    shape: VlProp.def<'rect' | 'pill'>('rect'),
    label: VlProp.optional<string>(),
    hint: VlProp.optional<string>(),
    error: VlProp.optional<string>(),
    placeholder: VlProp.optional<string>(),
    searchable: false,
    searchPlaceholder: VlProp.optional<string>(),
    emptyText: VlProp.optional<string>(),
    clearable: false,
    disabled: false,
    teleport: true,
    ariaLabel: VlProp.optional<string>(),
  },
  emits: ['update:modelValue', 'change'],
  setup(ctx) {
    const model = ctx.model<any>({
      prop: 'modelValue',
      aliases: ['value'],
      defaultProp: 'defaultValue',
      defaultValue: '',
    })

    const focusMem = new VlFocusMemory()
    const open = signal(false)
    const query = signal('')
    const highlightedIndex = signal(-1)
    const floatingStyle = signal<Record<string, string | number>>({})
    const hoverBandStyle = signal<Record<string, string> | null>(null)

    const hostRef = domRef<HTMLDivElement>()
    const triggerRef = domRef<HTMLButtonElement>()
    const menuRef = domRef<HTMLDivElement>()
    const searchInputRef = domRef<HTMLInputElement>()
    const optionEls: Array<HTMLButtonElement | null> = []

    const filteredOptions = computed(() => {
      const opts = ctx.props.options ?? []
      const q = query.value.trim().toLowerCase()
      if (!q) return opts
      return opts.filter(
        (o) =>
          o.label.toLowerCase().includes(q) ||
          String(o.value).toLowerCase().includes(q) ||
          (o.description && o.description.toLowerCase().includes(q)),
      )
    })

    function closeMenu(restore = false) {
      open.value = false
      query.value = ''
      highlightedIndex.value = -1
      hoverBandStyle.value = null
      if (restore) {
        focusMem.restore()
        triggerRef.current?.focus()
      }
    }

    let unregBack: (() => void) | null = null
    ctx.watch(
      () => open.value,
      (isOpen) => {
        if (isOpen && !unregBack) {
          unregBack = registerBackHandler(() => {
            closeMenu(true)
            return true
          }, 260)
        } else if (!isOpen && unregBack) {
          unregBack()
          unregBack = null
        }
      },
    )

    function updatePosition() {
      if (typeof window === 'undefined' || !triggerRef.current || !(ctx.props.teleport ?? true)) {
        return
      }
      const rect = triggerRef.current.getBoundingClientRect()
      const vw = window.innerWidth || 1024
      const vh = window.innerHeight || 768
      const maxHeight = Math.max(140, Math.min(320, vh - 24))
      const width = Math.min(vw - 16, Math.max(rect.width, 180))
      const left = Math.max(8, Math.min(rect.left, vw - width - 8))
      const fOpts = filteredOptions.peek()
      const curVal = model.value
      const selIdx = Math.max(
        0,
        fOpts.findIndex((o) => String(o.value) === String(curVal ?? '')),
      )
      const estItemH = Math.max(34, Math.round(rect.height || 34)) + 2
      const searchHeaderH = ctx.props.searchable ? estItemH + 14 : 0
      const estMenuH = Math.max(
        54,
        Math.min(maxHeight, searchHeaderH + Math.max(1, fOpts.length) * estItemH + 10),
      )
      const desiredTop = rect.top - (searchHeaderH + selIdx * estItemH + 5)
      const clampedTop = Math.max(8, Math.min(desiredTop, vh - estMenuH - 8))
      floatingStyle.value = {
        position: 'fixed',
        left: `${left}px`,
        top: `${clampedTop}px`,
        width: `${width}px`,
        maxHeight: `${maxHeight}px`,
        zIndex: 260,
      }
    }

    function syncHoverBand(idx: number) {
      if (!open.peek() || idx < 0) {
        hoverBandStyle.value = null
        return
      }
      const el = optionEls[idx]
      if (!el || el.offsetHeight <= 0) {
        hoverBandStyle.value = null
        return
      }
      hoverBandStyle.value = {
        transform: `translate3d(0, ${el.offsetTop}px, 0)`,
        height: `${el.offsetHeight}px`,
      }
    }

    ctx.watch(
      () => `${open.value}|${highlightedIndex.value}|${filteredOptions.value.length}`,
      () => {
        Promise.resolve().then(() => syncHoverBand(highlightedIndex.peek()))
      },
    )

    ctx.onMount(() => {
      const onDocDown = (e: MouseEvent) => {
        if (!open.peek()) return
        const target = e.target as Node
        if (
          hostRef.current &&
          !hostRef.current.contains(target) &&
          (!menuRef.current || !menuRef.current.contains(target))
        ) {
          closeMenu(false)
        }
      }
      const onWinScroll = () => {
        if (open.peek()) updatePosition()
      }
      if (typeof document !== 'undefined') document.addEventListener('pointerdown', onDocDown)
      if (typeof window !== 'undefined') {
        window.addEventListener('resize', onWinScroll, { passive: true })
        window.addEventListener('scroll', onWinScroll, { passive: true, capture: true })
      }
      return () => {
        unregBack?.()
        if (typeof document !== 'undefined') document.removeEventListener('pointerdown', onDocDown)
        if (typeof window !== 'undefined') {
          window.removeEventListener('resize', onWinScroll)
          window.removeEventListener('scroll', onWinScroll, true)
        }
      }
    })

    function openMenu() {
      if (ctx.props.disabled) return
      focusMem.capture()
      open.value = true
      query.value = ''
      const fOpts = filteredOptions.peek()
      const curVal = model.value
      const idx = fOpts.findIndex((o) => !o.disabled && String(o.value) === String(curVal ?? ''))
      highlightedIndex.value = idx >= 0 ? idx : fOpts.findIndex((o) => !o.disabled)
      updatePosition()
      if (ctx.props.searchable) {
        queueMicrotask(() => searchInputRef.current?.focus())
      }
    }

    function commitIdx(idx: number) {
      const opt = filteredOptions.peek()[idx]
      if (!opt || opt.disabled) return
      if (ctx.framework === 'react' && typeof ctx.rawProps.onChange === 'function') {
        ctx.rawProps.onChange(opt.value, opt)
      } else {
        model.set(opt.value)
        ctx.emit('change', opt.value, opt)
      }
      closeMenu(true)
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (ctx.props.disabled) return
      if (!open.peek()) {
        if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          openMenu()
        }
        return
      }
      const fOpts = filteredOptions.peek()
      if (e.key === 'Escape') {
        e.preventDefault()
        closeMenu(true)
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        highlightedIndex.value = Math.min(fOpts.length - 1, highlightedIndex.peek() + 1)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        highlightedIndex.value = Math.max(0, highlightedIndex.peek() - 1)
      } else if (e.key === 'Home') {
        e.preventDefault()
        highlightedIndex.value = 0
      } else if (e.key === 'End') {
        e.preventDefault()
        highlightedIndex.value = Math.max(0, fOpts.length - 1)
      } else if (e.key === 'Enter' && highlightedIndex.peek() >= 0) {
        e.preventDefault()
        commitIdx(highlightedIndex.peek())
      }
    }

    return () => {
      const {
        options = [],
        label,
        hint,
        error,
        placeholder,
        searchable,
        searchPlaceholder,
        emptyText,
        clearable,
        disabled,
        teleport = true,
        ariaLabel,
      } = ctx.props
      const messages = messagesSignal.value
      const curVal = model.value
      const isOpen = open.value
      const selectedOption = options.find((o) => String(o.value) === String(curVal ?? '')) ?? null
      const fOpts = filteredOptions.value
      const hi = highlightedIndex.value
      const hb = hoverBandStyle.value
      optionEls.length = fOpts.length

      return (
        <div ref={hostRef} class="vl-select-host" onKeyDown={handleKeyDown}>
          {label && <label class="vl-field-label">{label}</label>}
          <button
            ref={triggerRef}
            type="button"
            disabled={disabled}
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-label={ariaLabel ?? label}
            class={cx(
              'vl-select-trigger shape-rect',
              isOpen && 'is-open',
              Boolean(error) && 'has-error',
              disabled && 'is-disabled',
              !selectedOption && 'is-placeholder',
            )}
            onClick={() => (isOpen ? closeMenu(true) : openMenu())}
          >
            {selectedOption?.icon && (
              <VlIcon name={selectedOption.icon} size={14} className="vl-select-lead-icon" />
            )}
            <span class="vl-select-value-text">
              {selectedOption?.label ?? placeholder ?? messages.select.placeholder}
            </span>
            {selectedOption?.badge && (
              <span class="vl-select-val-badge shape-pill">{selectedOption.badge}</span>
            )}
            {clearable && selectedOption && !disabled && (
              <span
                role="button"
                tabIndex={-1}
                aria-label={messages.common.clear}
                onClick={(e) => {
                  e.stopPropagation()
                  model.set('')
                }}
                style={{ display: 'inline-flex', color: 'var(--text-muted)' }}
              >
                <VlIcon name="close" size={12} />
              </span>
            )}
            <VlIcon
              name="chevron-down"
              size={14}
              className={cx('vl-select-caret', isOpen && 'flipped')}
            />
          </button>

          {error ? (
            <div class="vl-field-error">{error}</div>
          ) : (
            hint && <div class="vl-field-hint">{hint}</div>
          )}

          {isOpen && (
            <VlPortal target="body" disabled={!teleport}>
              <div
                ref={menuRef}
                role="listbox"
                class={cx('vl-select-menu shape-rect', !teleport && 'is-inline')}
                style={teleport ? floatingStyle.value : undefined}
                onKeyDown={handleKeyDown}
              >
                {searchable && (
                  <div class="vl-select-search-row">
                    <div class="vl-select-search-pill">
                      <VlIcon name="search" size={13} className="vl-select-search-icon" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={query.value}
                        placeholder={searchPlaceholder ?? messages.select.searchPlaceholder}
                        aria-label={messages.select.filterAria}
                        class="vl-select-search-input"
                        onInput={(e) => {
                          query.value = (e.target as HTMLInputElement).value
                          highlightedIndex.value = 0
                        }}
                      />
                    </div>
                  </div>
                )}
                <div class="vl-select-scroll">
                  {fOpts.length === 0 ? (
                    <div class="vl-select-empty">{emptyText ?? messages.select.emptyText}</div>
                  ) : (
                    <div class="vl-select-options-stage">
                      {hb && (
                        <span class="vl-select-hover-band" style={hb} aria-hidden="true" />
                      )}
                      {fOpts.map((opt, idx) => {
                        const isSelected = String(opt.value) === String(curVal ?? '')
                        const isHighlighted = idx === hi
                        return (
                          <button
                            key={String(opt.value)}
                            ref={(el: HTMLButtonElement | null) => {
                              optionEls[idx] = el
                            }}
                            type="button"
                            role="option"
                            disabled={opt.disabled}
                            aria-selected={isSelected}
                            style={{ '--vl-opt-delay': `${Math.min(idx, 6) * 18}ms` }}
                            class={cx(
                              'vl-select-option',
                              isSelected && 'selected is-active',
                              isHighlighted && 'highlighted is-highlight',
                              opt.disabled && 'disabled',
                            )}
                            onMouseEnter={() => {
                              highlightedIndex.value = idx
                              syncHoverBand(idx)
                            }}
                            onClick={() => commitIdx(idx)}
                          >
                            <span class="vl-opt-bar" aria-hidden="true" />
                            {opt.icon && (
                              <VlIcon name={opt.icon} size={14} className="vl-opt-icon" />
                            )}
                            <span class="vl-opt-body">
                              <span class="vl-opt-label">{opt.label}</span>
                              {opt.description && (
                                <span class="vl-opt-desc">{opt.description}</span>
                              )}
                            </span>
                            {opt.badge && (
                              <span class="vl-opt-badge shape-pill">{opt.badge}</span>
                            )}
                            {isSelected && (
                              <VlIcon name="check" size={14} className="vl-opt-check" />
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </VlPortal>
          )}
        </div>
      )
    }
  },
})

// ─── VlCheckbox ──────────────────────────────────────────────────────
export interface VlCheckboxProps {
  modelValue?: boolean
  checked?: boolean
  indeterminate?: boolean
  onChange?: (checked: boolean) => void
  label?: string
  description?: string
  tone?: 'primary' | 'secondary'
  disabled?: boolean
  className?: string
}

export const VlCheckbox = defineVlComponent<VlCheckboxProps>({
  name: 'VlCheckbox',
  props: {
    modelValue: VlProp.bool(),
    checked: VlProp.bool(),
    indeterminate: false,
    label: VlProp.optional<string>(),
    description: VlProp.optional<string>(),
    tone: VlProp.def<'primary' | 'secondary'>('primary'),
    disabled: false,
  },
  emits: ['update:modelValue', 'change'],
  setup(ctx) {
    const model = ctx.model<boolean>({
      prop: 'modelValue',
      aliases: ['checked'],
      defaultValue: false,
    })

    return () => {
      const { indeterminate, label, description, tone = 'primary', disabled } = ctx.props
      const isChecked = Boolean(model.value)

      return (
        <button
          type="button"
          role="checkbox"
          aria-checked={indeterminate ? 'mixed' : isChecked}
          aria-label={label}
          disabled={disabled}
          class={cx('vl-check-row shape-rect', disabled && 'is-disabled')}
          onClick={() => {
            if (!disabled) model.set(!isChecked)
          }}
        >
          <span
            class={cx(
              'vl-check-box shape-rect',
              `t-${tone}`,
              (isChecked || indeterminate) && 'checked',
            )}
            aria-hidden="true"
          >
            {indeterminate ? (
              <VlIcon name="minus" size={11} />
            ) : (
              isChecked && <VlIcon name="check" size={11} />
            )}
          </span>
          {(label || description) && (
            <span class="vl-check-text">
              {label && <span class="vl-check-label">{label}</span>}
              {description && <span class="vl-check-desc">{description}</span>}
            </span>
          )}
        </button>
      )
    }
  },
})

// ─── VlRadioGroup ────────────────────────────────────────────────────
export interface RadioOption<V extends string = string> {
  value: V
  label: string
  description?: string
  disabled?: boolean
}

export interface VlRadioGroupProps<V extends string = string> {
  modelValue?: V
  value?: V
  options: RadioOption<V>[]
  onChange?: (value: V) => void
  direction?: 'horizontal' | 'vertical' | 'row' | 'column'
  variant?: 'circle' | 'card'
  tone?: 'primary' | 'secondary'
  disabled?: boolean
  ariaLabel?: string
  className?: string
}

export const VlRadioGroup = defineVlComponent<VlRadioGroupProps<any>>({
  name: 'VlRadioGroup',
  props: {
    modelValue: VlProp.optional<string>(),
    value: VlProp.optional<string>(),
    options: VlProp.def<RadioOption<any>[]>(() => []),
    direction: VlProp.def<'horizontal' | 'vertical' | 'row' | 'column'>('column'),
    variant: VlProp.def<'circle' | 'card'>('circle'),
    tone: VlProp.def<'primary' | 'secondary'>('primary'),
    disabled: false,
    ariaLabel: VlProp.optional<string>(),
  },
  emits: ['update:modelValue', 'change'],
  setup(ctx) {
    const model = ctx.model<any>({
      prop: 'modelValue',
      aliases: ['value'],
      defaultProp: 'defaultValue',
      defaultValue: '',
    })

    return () => {
      const {
        options = [],
        direction = 'column',
        variant = 'circle',
        tone = 'primary',
        disabled,
        ariaLabel,
      } = ctx.props
      const messages = messagesSignal.value
      const curVal = model.value
      const dirClass = direction === 'horizontal' || direction === 'row' ? 'dir-row' : 'dir-column'

      return (
        <div
          role="radiogroup"
          aria-label={ariaLabel ?? messages.radioGroup.ariaLabel}
          class={cx('vl-radio-group', dirClass, `v-${variant}`)}
        >
          {options.map((opt) => {
            const active = opt.value === curVal
            const isDis = Boolean(disabled || opt.disabled)
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={isDis}
                class={cx(
                  'vl-radio-item shape-rect',
                  `t-${tone}`,
                  active && 'active',
                  isDis && 'is-disabled',
                )}
                onClick={() => {
                  if (!isDis && !active) model.set(opt.value)
                }}
              >
                <span class="vl-radio-outer shape-circle" aria-hidden="true">
                  <span class="vl-radio-inner shape-circle" />
                </span>
                <span class="vl-radio-text">
                  <span class="vl-radio-label">{opt.label}</span>
                  {opt.description && <span class="vl-radio-desc">{opt.description}</span>}
                </span>
              </button>
            )
          })}
        </div>
      )
    }
  },
})

// ─── VlSlider ────────────────────────────────────────────────────────
export interface VlSliderProps {
  modelValue?: number
  value?: number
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

export const VlSlider = defineVlComponent<VlSliderProps>({
  name: 'VlSlider',
  props: {
    modelValue: VlProp.optional<number>(),
    value: VlProp.optional<number>(),
    min: 0,
    max: 100,
    step: 1,
    label: VlProp.optional<string>(),
    unit: '',
    showValue: true,
    tone: VlProp.def<'primary' | 'secondary'>('primary'),
    disabled: false,
  },
  emits: ['update:modelValue', 'change'],
  setup(ctx) {
    const model = ctx.model<number>({
      prop: 'modelValue',
      aliases: ['value'],
      defaultValue: 0,
    })
    const dragging = signal(false)

    ctx.onMount(() => {
      const stop = () => {
        dragging.value = false
      }
      if (typeof window !== 'undefined') {
        window.addEventListener('pointerup', stop)
        window.addEventListener('pointercancel', stop)
      }
      return () => {
        if (typeof window !== 'undefined') {
          window.removeEventListener('pointerup', stop)
          window.removeEventListener('pointercancel', stop)
        }
      }
    })

    return () => {
      const {
        min = 0,
        max = 100,
        step = 1,
        label,
        unit = '',
        showValue = true,
        tone = 'primary',
        disabled,
      } = ctx.props
      const val = Number(model.value ?? 0)
      const pct = Math.max(0, Math.min(100, ((val - min) / Math.max(1e-9, max - min)) * 100))

      return (
        <div
          class={cx(
            'vl-slider',
            `t-${tone}`,
            disabled && 'is-disabled',
            dragging.value && 'is-dragging',
          )}
          data-no-drawer-gesture=""
          data-no-header-drag=""
        >
          {(label || showValue) && (
            <div class="vl-slider-head">
              {label && <span class="vl-slider-label">{label}</span>}
              {showValue && (
                <span class="vl-slider-val">
                  {val}
                  {unit}
                </span>
              )}
            </div>
          )}
          <div class="vl-slider-rail-wrap">
            <div class="vl-slider-track shape-rect">
              <div class="vl-slider-fill shape-rect" style={{ width: `${pct}%` }} />
            </div>
            <div class="vl-slider-thumb" style={{ left: `${pct}%` }} aria-hidden="true" />
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={val}
              disabled={disabled}
              aria-label={label}
              class="vl-slider-native"
              onPointerDown={() => {
                if (!disabled) dragging.value = true
              }}
              onInput={(e) => {
                const num = Number((e.target as HTMLInputElement).value)
                if (Number.isFinite(num)) model.set(num)
              }}
            />
          </div>
        </div>
      )
    }
  },
})

// ─── VlStepper ───────────────────────────────────────────────────────
export interface VlStepperProps {
  modelValue?: number
  value?: number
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

export const VlStepper = defineVlComponent<VlStepperProps>({
  name: 'VlStepper',
  props: {
    modelValue: VlProp.optional<number>(),
    value: VlProp.optional<number>(),
    min: -Infinity,
    max: Infinity,
    step: 1,
    precision: 2,
    label: VlProp.optional<string>(),
    hint: VlProp.optional<string>(),
    unit: '',
    decrementLabel: '-',
    incrementLabel: '+',
    showValue: true,
    editable: false,
    disabled: false,
  },
  emits: ['update:modelValue', 'change'],
  setup(ctx) {
    const model = ctx.model<number>({
      prop: 'modelValue',
      aliases: ['value'],
      defaultValue: 0,
    })
    const draft = signal(String(model.value ?? 0))

    ctx.watch(
      () => model.value,
      (v) => {
        draft.value = String(v ?? 0)
      },
    )

    function adjust(delta: number) {
      if (ctx.props.disabled) return
      const factor = 10 ** (ctx.props.precision ?? 2)
      const val = Number(model.value ?? 0)
      const raw = Math.round((val + delta) * factor) / factor
      const min = ctx.props.min ?? -Infinity
      const max = ctx.props.max ?? Infinity
      model.set(Math.max(min, Math.min(max, raw)))
    }

    function commitDraft() {
      const factor = 10 ** (ctx.props.precision ?? 2)
      const min = ctx.props.min ?? -Infinity
      const max = ctx.props.max ?? Infinity
      const num = Number(draft.peek().trim())
      if (Number.isFinite(num)) {
        const rounded = Math.round(num * factor) / factor
        const clamped = Math.max(min, Math.min(max, rounded))
        model.set(clamped)
        draft.value = String(clamped)
      } else {
        draft.value = String(model.value ?? 0)
      }
    }

    return () => {
      const {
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
        editable,
        disabled,
      } = ctx.props
      const messages = messagesSignal.value
      const val = Number(model.value ?? 0)
      const factor = 10 ** precision
      const canDec = !disabled && val - step >= min - 1e-9
      const canInc = !disabled && val + step <= max + 1e-9
      const formatted = `${Math.round(val * factor) / factor}${unit}`

      return (
        <div class={cx('vl-stepper-wrap', Boolean(label) && 'has-label')}>
          {(label || hint) && (
            <div class="vl-stepper-meta">
              {label && <span class="vl-stepper-label">{label}</span>}
              {hint && <span class="vl-stepper-hint">{hint}</span>}
            </div>
          )}
          <div class="vl-stepper-controls">
            <button
              type="button"
              class="vl-step-btn"
              disabled={!canDec}
              aria-label="Decrease"
              title={messages.stepper.decTitle(decrementLabel)}
              onClick={() => adjust(-step)}
            >
              {decrementLabel}
            </button>
            {editable ? (
              <span class="vl-step-edit-box">
                <input
                  type="text"
                  value={draft.value}
                  disabled={disabled}
                  aria-label={label || 'Value'}
                  class="vl-step-input"
                  onInput={(e) => {
                    draft.value = (e.target as HTMLInputElement).value
                  }}
                  onBlur={commitDraft}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      commitDraft()
                    }
                  }}
                />
                {unit && <span class="vl-step-unit">{unit}</span>}
              </span>
            ) : (
              showValue && <span class="vl-step-value">{formatted}</span>
            )}
            <button
              type="button"
              class="vl-step-btn"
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
  },
})

// ─── VlSegmentedControl ──────────────────────────────────────────────
export interface SegmentOption<V extends string = string> {
  value: V
  label: string
  icon?: IconName
  title?: string
}

export interface VlSegmentedControlProps<V extends string = string> {
  modelValue?: V
  value?: V
  defaultValue?: V
  options: SegmentOption<V>[]
  onChange?: (value: V, event?: VlMouseEvent) => void
  size?: 'sm' | 'md'
  surface?: 'activity' | 'surface' | 'base'
  fullWidth?: boolean
  variant?: 'sliding' | 'morph-grid'
  columns?: number
  compactLabels?: boolean
  ariaLabel?: string
  className?: string
}

export const VlSegmentedControl = defineVlComponent<VlSegmentedControlProps<any>>({
  name: 'VlSegmentedControl',
  props: {
    modelValue: VlProp.optional<string>(),
    value: VlProp.optional<string>(),
    options: VlProp.def<SegmentOption<any>[]>(() => []),
    size: VlProp.def<'sm' | 'md'>('md'),
    surface: VlProp.def<'activity' | 'surface' | 'base'>('activity'),
    fullWidth: false,
    variant: VlProp.def<'sliding' | 'morph-grid'>('sliding'),
    columns: VlProp.optional<number>(),
    compactLabels: false,
    ariaLabel: VlProp.optional<string>(),
  },
  emits: ['update:modelValue', 'change'],
  setup(ctx) {
    const model = ctx.model<any>({
      prop: 'modelValue',
      aliases: ['value'],
      defaultProp: 'defaultValue',
      defaultValue: '',
    })

    const trackRef = domRef<HTMLDivElement>()
    const btnEls: Array<HTMLButtonElement | null> = []
    const ind = signal({ x: 0, w: 0, ready: false, animated: false })

    function emitSelect(val: any, ev?: unknown) {
      if (ctx.framework === 'react' && typeof ctx.rawProps.onChange === 'function') {
        const reactEv =
          ev && typeof ev === 'object' && !('nativeEvent' in ev)
            ? Object.assign(ev, { nativeEvent: ev })
            : ev
        ctx.rawProps.onChange(val, reactEv)
      } else {
        model.set(val)
        ctx.emit('change', val, ev !== undefined ? rawEvent<MouseEvent>(ev) : undefined)
      }
    }

    const scrub = createNavScrubController({
      axis: 'x',
      getContainer: () => trackRef.current,
      getItems: () => btnEls,
      getActiveIndex: () => (ctx.props.options ?? []).findIndex((o) => o.value === model.value),
      maxOvershoot: 14,
      onCommit: (idx, ev) => {
        const opt = (ctx.props.options ?? [])[idx]
        if (!opt) return
        const btn = btnEls[idx]
        if (btn && btn.offsetWidth > 0) {
          ind.value = { x: btn.offsetLeft, w: btn.offsetWidth, ready: true, animated: true }
        }
        if (opt.value !== model.value) {
          emitSelect(opt.value, ev)
        }
      },
    })
    ctx.onCleanup(() => scrub.dispose())

    function measure(enableAnim: boolean) {
      if ((ctx.props.variant ?? 'sliding') !== 'sliding') return
      const opts = ctx.props.options ?? []
      const idx = Math.max(0, opts.findIndex((o) => o.value === model.value))
      const btn = btnEls[idx]
      if (!btn || btn.offsetWidth <= 0) return
      const prev = ind.peek()
      ind.value = {
        x: btn.offsetLeft,
        w: btn.offsetWidth,
        ready: true,
        animated: enableAnim && prev.ready,
      }
    }

    ctx.watch(
      () => `${model.value}|${(ctx.props.options ?? []).length}|${ctx.props.variant}`,
      () => {
        Promise.resolve().then(() => measure(true))
      },
    )

    ctx.onMount(() => {
      measure(false)
      let ro: ResizeObserver | null = null
      if (typeof ResizeObserver !== 'undefined' && trackRef.current) {
        ro = new ResizeObserver(() => measure(false))
        ro.observe(trackRef.current)
      }
      const onWinResize = () => measure(false)
      if (typeof window !== 'undefined') {
        window.addEventListener('resize', onWinResize, { passive: true })
      }
      return () => {
        ro?.disconnect()
        if (typeof window !== 'undefined') {
          window.removeEventListener('resize', onWinResize)
        }
      }
    })

    return () => {
      const {
        options = [],
        size = 'md',
        surface = 'activity',
        fullWidth,
        variant = 'sliding',
        columns,
        compactLabels,
        ariaLabel,
      } = ctx.props
      const messages = messagesSignal.value
      const curVal = model.value

      if (variant === 'morph-grid') {
        const gridCols = columns ?? Math.max(1, options.length)
        return (
          <div
            role="radiogroup"
            aria-label={ariaLabel ?? messages.segmentedControl.ariaLabel}
            class="vl-morph-grid"
            style={{ gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))` }}
          >
            {options.map((opt) => {
              const active = opt.value === curVal
              return (
                <VlElasticPress key={opt.value} block>
                  {({ pressed }: { pressed: boolean }) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={active}
                      title={opt.title ?? opt.label}
                      class={cx(
                        'vl-morph-option',
                        `size-${size}`,
                        active && 'active',
                        pressed && 'is-pressed',
                      )}
                      onClick={(e) => emitSelect(opt.value, e)}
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

      const isDragging = scrub.dragging.value
      const isPressed = scrub.pressed.value
      const pressPos = scrub.pressTargetPos.value
      const pressSz = scrub.pressTargetSize.value
      const dragPos = scrub.dragStartPos.value
      const dragSz = scrub.dragSize.value
      const covered = scrub.coveredIndex.value
      const indState = ind.value

      const displayValue =
        isDragging || (isPressed && pressPos !== null)
          ? covered !== null
            ? options[covered]?.value ?? null
            : null
          : curVal

      const activeIdx = Math.max(0, options.findIndex((o) => o.value === curVal))
      const count = Math.max(1, options.length)

      const x =
        isDragging && dragPos !== null
          ? dragPos
          : isPressed && pressPos !== null
            ? pressPos
            : indState.x
      const w =
        isDragging && dragSz !== null
          ? dragSz
          : isPressed && pressSz !== null
            ? pressSz
            : indState.w

      const hasOverride =
        (isDragging && dragSz !== null && dragSz > 0) ||
        (isPressed && pressSz !== null && pressSz > 0)

      const indicatorStyle =
        (indState.ready || hasOverride) && w > 0
          ? { width: `${w}px`, transform: `translate3d(${x}px, 0, 0)` }
          : {
              left: `calc(2px + (${activeIdx} * (100% - 4px) / ${count}))`,
              width: `calc((100% - 4px) / ${count})`,
            }

      btnEls.length = options.length

      return (
        <div
          ref={trackRef}
          role="radiogroup"
          aria-label={ariaLabel ?? messages.segmentedControl.ariaLabel}
          data-no-drawer-gesture=""
          data-no-header-drag=""
          class={cx(
            'vl-seg-track',
            `size-${size}`,
            `surf-${surface}`,
            fullWidth && 'full-width',
            compactLabels && 'compact-labels',
            isPressed && 'pressed',
            isDragging && 'dragging',
          )}
        >
          <span
            class={cx(
              'vl-seg-indicator',
              (indState.animated || (isPressed && pressPos !== null)) && !isDragging && 'animated',
              isPressed && 'pressed',
              isDragging && 'dragging',
            )}
            style={indicatorStyle}
            aria-hidden="true"
          />
          {options.map((opt, idx) => {
            const active = opt.value === displayValue
            return (
              <button
                key={opt.value}
                ref={(el: HTMLButtonElement | null) => {
                  btnEls[idx] = el
                }}
                type="button"
                role="radio"
                aria-checked={opt.value === curVal}
                title={opt.title ?? opt.label}
                class={cx('vl-seg-item', active && 'active')}
                onPointerDown={(e) => scrub.onPointerDown(e, idx)}
                onClick={(e) => {
                  if (scrub.consumeSuppressedClick()) return
                  emitSelect(opt.value, e)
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
  },
})

// ─── VlTagInput ──────────────────────────────────────────────────────
export interface VlTagInputProps {
  modelValue?: string[]
  value?: string[]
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

export const VlTagInput = defineVlComponent<VlTagInputProps>({
  name: 'VlTagInput',
  props: {
    modelValue: VlProp.optional<string[]>(),
    value: VlProp.optional<string[]>(),
    label: VlProp.optional<string>(),
    hint: VlProp.optional<string>(),
    placeholder: VlProp.optional<string>(),
    maxTags: 20,
    tone: VlProp.def<'primary' | 'secondary' | 'neutral'>('secondary'),
    shape: VlProp.def<'pill' | 'rect'>('pill'),
    disabled: false,
  },
  emits: ['update:modelValue'],
  setup(ctx) {
    const model = ctx.model<string[]>({
      prop: 'modelValue',
      aliases: ['value'],
      defaultValue: [],
    })
    const draft = signal('')
    const inputRef = domRef<HTMLInputElement>()

    function addTag(raw: string) {
      if (ctx.props.disabled) return
      const clean = raw.trim().replace(/^,|,$/g, '')
      if (!clean) return
      const cur = model.value ?? []
      if (cur.includes(clean)) {
        draft.value = ''
        return
      }
      if (cur.length >= (ctx.props.maxTags ?? 20)) return
      model.set([...cur, clean])
      draft.value = ''
    }

    return () => {
      const {
        label,
        hint,
        placeholder,
        maxTags = 20,
        tone = 'secondary',
        shape = 'pill',
        disabled,
      } = ctx.props
      const messages = messagesSignal.value
      const cur = model.value ?? []
      const curDraft = draft.value

      return (
        <div class="vl-field">
          {label && <label class="vl-field-label">{label}</label>}
          <div
            class={cx('vl-tag-input-box shape-rect', disabled && 'is-disabled')}
            onClick={() => inputRef.current?.focus()}
          >
            {cur.map((tag, idx) => (
              <VlTag
                key={tag}
                tone={tone}
                shape={shape}
                closable={!disabled}
                onClose={() => model.set(cur.filter((_, i) => i !== idx))}
              >
                {tag}
              </VlTag>
            ))}
            <input
              ref={inputRef}
              type="text"
              value={curDraft}
              disabled={disabled || cur.length >= maxTags}
              placeholder={
                cur.length < maxTags
                  ? placeholder ?? messages.tagInput.placeholder
                  : messages.tagInput.maxItems(maxTags)
              }
              class="vl-tag-input-raw"
              onInput={(e) => {
                draft.value = (e.target as HTMLInputElement).value
              }}
              onBlur={() => addTag(draft.peek())}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault()
                  addTag(draft.peek())
                } else if (e.key === 'Backspace' && !draft.peek() && cur.length > 0) {
                  model.set(cur.slice(0, -1))
                }
              }}
            />
            {curDraft.trim() && !disabled && (
              <button
                type="button"
                class="vl-tag-add-btn shape-circle"
                aria-label={messages.tagInput.addTagAria}
                onClick={(e) => {
                  e.stopPropagation()
                  addTag(draft.peek())
                }}
              >
                <VlIcon name="plus" size={11} />
              </button>
            )}
          </div>
          {hint && <div class="vl-field-hint">{hint}</div>}
        </div>
      )
    }
  },
})

// ─── VlFileDropzone ──────────────────────────────────────────────────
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
  label?: string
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

export const VlFileDropzone = defineVlComponent<VlFileDropzoneProps>({
  name: 'VlFileDropzone',
  props: {
    accept: VlProp.optional<string>(),
    multiple: true,
    disabled: false,
    title: VlProp.optional<string>(),
    subtitle: VlProp.optional<string>(),
    label: VlProp.optional<string>(),
    hint: VlProp.optional<string>(),
  },
  emits: ['files', 'select', 'remove'],
  setup(ctx) {
    const dragActive = signal(false)
    const selectedFiles = signal<DroppedFileItem[]>([])
    const inputRef = domRef<HTMLInputElement>()

    function handleFileList(list: FileList | null) {
      if (!list || !list.length || ctx.props.disabled) return
      const incoming: DroppedFileItem[] = Array.from(list).map((f) => ({
        name: f.name,
        size: f.size,
        type: f.type,
        file: f,
        raw: f,
      }))
      const next = (ctx.props.multiple ?? true)
        ? [...selectedFiles.peek(), ...incoming]
        : incoming.slice(0, 1)
      selectedFiles.value = next
      ctx.emit('files', next)
      ctx.emit('select', next)
    }

    function removeFile(idx: number) {
      const next = selectedFiles.peek().filter((_, i) => i !== idx)
      selectedFiles.value = next
      ctx.emit('remove', idx)
      ctx.emit('files', next)
      ctx.emit('select', next)
    }

    return () => {
      const { accept, multiple = true, disabled, title, subtitle, label, hint } = ctx.props
      const messages = messagesSignal.value
      const files = selectedFiles.value

      return (
        <div class="vl-dropzone-wrap">
          <div
            role="button"
            tabIndex={0}
            class={cx(
              'vl-dropzone shape-rect',
              dragActive.value && 'dragging',
              disabled && 'disabled',
            )}
            onClick={() => !disabled && inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !disabled) {
                e.preventDefault()
                inputRef.current?.click()
              }
            }}
            onDragOver={(e) => {
              e.preventDefault()
              if (!disabled) dragActive.value = true
            }}
            onDragLeave={(e) => {
              e.preventDefault()
              dragActive.value = false
            }}
            onDrop={(e) => {
              e.preventDefault()
              dragActive.value = false
              handleFileList(rawEvent<DragEvent>(e).dataTransfer?.files ?? null)
            }}
          >
            <input
              ref={inputRef}
              type="file"
              class="vl-dropzone-input"
              accept={accept}
              multiple={multiple}
              disabled={disabled}
              onChange={(e) => handleFileList((e.target as HTMLInputElement).files)}
            />
            <span class="vl-dropzone-badge shape-circle">
              <VlIcon name="upload" size={18} />
            </span>
            <strong class="vl-dropzone-title">
              {title ?? label ?? messages.fileDropzone.title}
            </strong>
            <span class="vl-dropzone-sub">
              {subtitle ?? hint ?? messages.fileDropzone.subtitle}
            </span>
          </div>

          {files.length > 0 && (
            <div class="vl-dropzone-list">
              {files.map((item, idx) => (
                <div key={`${item.name}-${idx}`} class="vl-dropzone-item shape-rect">
                  <VlIcon name="file-text" size={14} className="vl-dropzone-file-icon" />
                  <span class="vl-dropzone-file-name">{item.name}</span>
                  <span class="vl-dropzone-file-size">{formatBytes(item.size)}</span>
                  <button
                    type="button"
                    class="vl-dropzone-remove shape-circle"
                    aria-label={`${messages.fileDropzone.removeFile}: ${item.name}`}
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
  },
})
