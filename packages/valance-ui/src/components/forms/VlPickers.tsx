import { createElasticPressController } from '../../controllers/elasticPressController'
import { MOTION_OVERLAY_CONTEXT } from '../../controllers/motionOverlayController'
import { defineVlComponent, VlProp } from '../../kernel/component'
import { computed, signal } from '../../kernel/signal'
import { cx, domRef, rawEvent, VlFragment, VlPortal, vl } from '../../kernel/vnode'
import { registerBackHandler } from '../../stores/backStackStore'
import { messagesSignal } from '../../stores/localeStore'
import { createViewportTierSignals } from '../../stores/viewportStore'
import { VlFocusMemory } from '../../styles/motion'
import { VlIcon } from '../icons/VlIcon'
import { VlButton, VlIconButton } from '../primitives'

const pad2 = (n: number) => String(n).padStart(2, '0')

function formatIso(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, '0')}-${pad2(m)}-${pad2(d)}`
}

function parseIsoDate(iso?: string): { y: number; m: number; d: number } | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso.trim())) return null
  const [ys, ms, ds] = iso.trim().split('-')
  const y = Number(ys)
  const m = Number(ms)
  const d = Number(ds)
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null
  return { y, m, d }
}

function parseHHmm(raw?: string): { h: number; m: number } {
  if (!raw || !/^\d{1,2}:\d{2}$/.test(raw.trim())) return { h: 9, m: 30 }
  const [hs, ms] = raw.trim().split(':')
  const h = Math.max(0, Math.min(23, Number(hs) || 0))
  const m = Math.max(0, Math.min(59, Number(ms) || 0))
  return { h, m }
}

function registerScopedBack(
  ctx: { watch: any; onCleanup: any },
  isActive: () => boolean,
  onBack: () => boolean | void,
  priority = 280,
) {
  let unreg: (() => void) | null = null
  ctx.watch(
    isActive,
    (active: boolean) => {
      if (active && !unreg) {
        unreg = registerBackHandler(onBack, priority)
      } else if (!active && unreg) {
        unreg()
        unreg = null
      }
    },
    { immediate: true },
  )
  ctx.onCleanup(() => {
    unreg?.()
    unreg = null
  })
}

// ─── VlCalendar ──────────────────────────────────────────────────────
export interface VlCalendarProps {
  modelValue?: string
  value?: string
  onChange?: (isoDate: string) => void
  onSelect?: (isoDate: string) => void
  min?: string
  max?: string
  minDate?: string
  maxDate?: string
  firstDayOfWeek?: 0 | 1
  weekStartsOn?: 0 | 1
  tone?: 'primary' | 'secondary'
  showToday?: boolean
  embedded?: boolean
  className?: string
}

interface DayCell {
  iso: string
  day: number
  inMonth: boolean
  isToday: boolean
  isSelected: boolean
  disabled: boolean
}

export const VlCalendar = defineVlComponent<VlCalendarProps>({
  name: 'VlCalendar',
  props: {
    modelValue: VlProp.optional<string>(),
    value: VlProp.optional<string>(),
    min: VlProp.optional<string>(),
    max: VlProp.optional<string>(),
    minDate: VlProp.optional<string>(),
    maxDate: VlProp.optional<string>(),
    firstDayOfWeek: VlProp.optional<0 | 1>(),
    weekStartsOn: VlProp.optional<0 | 1>(),
    tone: VlProp.def<'primary' | 'secondary'>('primary'),
    showToday: true,
    embedded: false,
  },
  emits: ['update:modelValue', 'select'],
  setup(ctx) {
    const model = ctx.model<string>({
      prop: 'modelValue',
      aliases: ['value'],
      defaultValue: '',
    })

    const now = new Date()
    const todayIso = formatIso(now.getFullYear(), now.getMonth() + 1, now.getDate())
    const initial = parseIsoDate(model.value)
    const viewYear = signal(initial?.y ?? now.getFullYear())
    const viewMonth = signal(initial?.m ?? now.getMonth() + 1)
    const pickerMode = signal<'days' | 'months'>('days')

    ctx.watch(
      () => model.value,
      (val) => {
        const parsed = parseIsoDate(val)
        if (parsed) {
          viewYear.value = parsed.y
          viewMonth.value = parsed.m
        }
      },
    )

    function isIsoDisabled(iso: string): boolean {
      const minVal = ctx.props.min ?? ctx.props.minDate
      const maxVal = ctx.props.max ?? ctx.props.maxDate
      if (minVal && iso < minVal) return true
      if (maxVal && iso > maxVal) return true
      return false
    }

    function stepYear(delta: number) {
      viewYear.value = viewYear.peek() + delta
    }

    function stepMonth(delta: number) {
      let y = viewYear.peek()
      let m = viewMonth.peek() + delta
      if (m < 1) {
        m = 12
        y--
      } else if (m > 12) {
        m = 1
        y++
      }
      viewYear.value = y
      viewMonth.value = m
    }

    function selectDay(cell: DayCell) {
      if (cell.disabled) return
      if (!cell.inMonth) {
        const parsed = parseIsoDate(cell.iso)
        if (parsed) {
          viewYear.value = parsed.y
          viewMonth.value = parsed.m
        }
      }
      model.set(cell.iso)
      ctx.emit('select', cell.iso)
    }

    function selectMonth(monthIdx: number) {
      viewMonth.value = monthIdx
      pickerMode.value = 'days'
    }

    function jumpToday() {
      const n = new Date()
      viewYear.value = n.getFullYear()
      viewMonth.value = n.getMonth() + 1
      pickerMode.value = 'days'
      if (!isIsoDisabled(todayIso)) {
        model.set(todayIso)
        ctx.emit('select', todayIso)
      }
    }

    return () => {
      const { tone = 'primary', showToday = true, embedded, firstDayOfWeek, weekStartsOn } = ctx.props
      const resolvedFirstDay: 0 | 1 = firstDayOfWeek ?? weekStartsOn ?? 1
      const messages = messagesSignal.value
      const weekdays =
        resolvedFirstDay === 0 ? messages.calendar.weekdaysSun : messages.calendar.weekdaysMon
      const monthNames = messages.calendar.months
      const curVal = model.value

      const y = viewYear.value
      const m = viewMonth.value
      const firstDate = new Date(y, m - 1, 1)
      const jsDow = firstDate.getDay()
      const lead = resolvedFirstDay === 1 ? (jsDow === 0 ? 6 : jsDow - 1) : jsDow

      const daysInMonth = new Date(y, m, 0).getDate()
      const prevMonthDays = new Date(y, m - 1, 0).getDate()
      const prevY = m === 1 ? y - 1 : y
      const prevM = m === 1 ? 12 : m - 1
      const nextY = m === 12 ? y + 1 : y
      const nextM = m === 12 ? 1 : m + 1

      const dayCells: DayCell[] = []
      for (let i = lead - 1; i >= 0; i--) {
        const day = prevMonthDays - i
        const iso = formatIso(prevY, prevM, day)
        dayCells.push({
          iso,
          day,
          inMonth: false,
          isToday: iso === todayIso,
          isSelected: iso === curVal,
          disabled: isIsoDisabled(iso),
        })
      }
      for (let day = 1; day <= daysInMonth; day++) {
        const iso = formatIso(y, m, day)
        dayCells.push({
          iso,
          day,
          inMonth: true,
          isToday: iso === todayIso,
          isSelected: iso === curVal,
          disabled: isIsoDisabled(iso),
        })
      }
      let tailDay = 1
      while (dayCells.length < 42) {
        const iso = formatIso(nextY, nextM, tailDay)
        dayCells.push({
          iso,
          day: tailDay,
          inMonth: false,
          isToday: iso === todayIso,
          isSelected: iso === curVal,
          disabled: isIsoDisabled(iso),
        })
        tailDay++
      }

      const mode = pickerMode.value

      return (
        <div
          class={cx('vl-calendar shape-rect', `t-${tone}`, embedded && 'is-embedded')}
          role="group"
          aria-label={messages.calendar.ariaLabel}
        >
          <div class="vl-cal-head">
            <button
              type="button"
              class="vl-cal-nav shape-circle"
              aria-label={messages.calendar.prevYear}
              title={messages.calendar.prevYear}
              onClick={() => stepYear(-1)}
            >
              <VlIcon name="chevron-left" size={12} />
            </button>
            {mode === 'days' && (
              <button
                type="button"
                class="vl-cal-nav shape-circle"
                aria-label={messages.calendar.prevMonth}
                title={messages.calendar.prevMonth}
                onClick={() => stepMonth(-1)}
              >
                <VlIcon name="arrow-left" size={11} />
              </button>
            )}

            <button
              type="button"
              class="vl-cal-title shape-pill"
              onClick={() => {
                pickerMode.value = mode === 'days' ? 'months' : 'days'
              }}
            >
              <span>{messages.calendar.formatYearMonth(y, m)}</span>
              <VlIcon
                name="chevron-down"
                size={11}
                className={cx('vl-cal-title-caret', mode === 'months' && 'flipped')}
              />
            </button>

            {mode === 'days' && (
              <button
                type="button"
                class="vl-cal-nav shape-circle"
                aria-label={messages.calendar.nextMonth}
                title={messages.calendar.nextMonth}
                onClick={() => stepMonth(1)}
              >
                <VlIcon name="arrow-right" size={11} />
              </button>
            )}
            <button
              type="button"
              class="vl-cal-nav shape-circle"
              aria-label={messages.calendar.nextYear}
              title={messages.calendar.nextYear}
              onClick={() => stepYear(1)}
            >
              <VlIcon name="chevron-right" size={12} />
            </button>
          </div>

          <div class="vl-cal-stage">
            {mode === 'months' ? (
              <div class="vl-cal-months">
                {monthNames.map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    class={cx('vl-cal-month-btn shape-pill', idx + 1 === m && 'active')}
                    onClick={() => selectMonth(idx + 1)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            ) : (
              <div class="vl-cal-days-stage">
                <div class="vl-cal-weekdays">
                  {weekdays.map((wd) => (
                    <span key={wd} class="vl-cal-wd">
                      {wd}
                    </span>
                  ))}
                </div>
                <div class="vl-cal-grid">
                  {dayCells.map((cell) => (
                    <button
                      key={cell.iso}
                      type="button"
                      class={cx(
                        'vl-cal-cell',
                        cell.isSelected
                          ? 'shape-circle is-selected'
                          : cell.isToday
                            ? 'shape-circle is-today'
                            : 'shape-rect',
                        !cell.inMonth && 'is-muted',
                        cell.disabled && 'is-disabled',
                      )}
                      disabled={cell.disabled}
                      aria-label={cell.iso}
                      aria-pressed={cell.isSelected}
                      onClick={() => selectDay(cell)}
                    >
                      {cell.day}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {showToday && (
            <div class="vl-cal-foot">
              <span class="vl-cal-sel-readout">{curVal || messages.calendar.unselected}</span>
              <VlButton
                size="xs"
                variant="secondary"
                shape="morph"
                className="vl-cal-today-btn"
                onClick={jumpToday}
              >
                {messages.common.today}
              </VlButton>
            </div>
          )}
        </div>
      )
    }
  },
})

// ─── VlDatePicker ────────────────────────────────────────────────────
export interface VlDatePickerProps {
  modelValue?: string
  value?: string
  onChange?: (isoDate: string) => void
  label?: string
  hint?: string
  placeholder?: string
  min?: string
  max?: string
  minDate?: string
  maxDate?: string
  tone?: 'primary' | 'secondary'
  disabled?: boolean
  clearable?: boolean
  teleport?: boolean
  mobileMode?: 'dialog' | 'popover'
  className?: string
}

export const VlDatePicker = defineVlComponent<VlDatePickerProps>({
  name: 'VlDatePicker',
  props: {
    modelValue: VlProp.optional<string>(),
    value: VlProp.optional<string>(),
    label: VlProp.optional<string>(),
    hint: VlProp.optional<string>(),
    placeholder: VlProp.optional<string>(),
    min: VlProp.optional<string>(),
    max: VlProp.optional<string>(),
    minDate: VlProp.optional<string>(),
    maxDate: VlProp.optional<string>(),
    tone: VlProp.def<'primary' | 'secondary'>('primary'),
    disabled: false,
    clearable: false,
    teleport: true,
    mobileMode: VlProp.def<'dialog' | 'popover'>('dialog'),
  },
  emits: ['update:modelValue'],
  setup(ctx) {
    const model = ctx.model<string>({
      prop: 'modelValue',
      aliases: ['value'],
      defaultValue: '',
    })

    const vp = createViewportTierSignals({ phoneMaxWidth: 640 })
    const isDialogMode = computed(() => (ctx.props.mobileMode ?? 'dialog') === 'dialog' && vp.isPhone.value)

    const hostRef = domRef<HTMLDivElement>()
    const triggerRef = domRef<HTMLButtonElement>()
    const popoverRef = domRef<HTMLDivElement>()
    const open = signal(false)
    const floatingStyle = signal<Record<string, string>>({})

    registerScopedBack(
      ctx,
      () => open.value,
      () => {
        open.value = false
        return true
      },
      280,
    )

    function updatePosition() {
      if (typeof window === 'undefined' || !triggerRef.current || !(ctx.props.teleport ?? true) || isDialogMode.peek()) {
        return
      }
      const rect = triggerRef.current.getBoundingClientRect()
      const vw = window.innerWidth || 1024
      const vh = window.innerHeight || 768
      const spaceBelow = vh - rect.bottom - 10
      const preferUp = spaceBelow < 340 && rect.top > spaceBelow
      const left = Math.max(8, Math.min(rect.left, vw - 320))
      floatingStyle.value = preferUp
        ? { position: 'fixed', left: `${left}px`, bottom: `${vh - rect.top + 4}px`, zIndex: '260' }
        : { position: 'fixed', left: `${left}px`, top: `${rect.bottom + 4}px`, zIndex: '260' }
    }

    ctx.onMount(() => {
      const onDocClick = (e: MouseEvent) => {
        if (!open.peek() || isDialogMode.peek()) return
        const target = e.target as Node
        if (hostRef.current?.contains(target) || popoverRef.current?.contains(target)) return
        open.value = false
      }
      const onKeydown = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && open.peek()) open.value = false
      }
      if (typeof document !== 'undefined') document.addEventListener('mousedown', onDocClick)
      if (typeof window !== 'undefined') {
        window.addEventListener('resize', updatePosition, { passive: true })
        window.addEventListener('keydown', onKeydown)
      }
      return () => {
        if (typeof document !== 'undefined') document.removeEventListener('mousedown', onDocClick)
        if (typeof window !== 'undefined') {
          window.removeEventListener('resize', updatePosition)
          window.removeEventListener('keydown', onKeydown)
        }
      }
    })

    return () => {
      const {
        label,
        hint,
        placeholder,
        min,
        max,
        minDate,
        maxDate,
        tone = 'primary',
        disabled,
        clearable,
        teleport = true,
      } = ctx.props
      const messages = messagesSignal.value
      const curVal = model.value
      const isOpen = open.value
      const dialog = isDialogMode.value

      return (
        <div ref={hostRef} class="vl-date-field">
          {label && <label class="vl-field-label">{label}</label>}

          <button
            ref={triggerRef}
            type="button"
            class={cx(
              'vl-date-trigger shape-rect',
              isOpen && 'is-open',
              disabled && 'is-disabled',
              !curVal && 'is-placeholder',
            )}
            disabled={disabled}
            aria-expanded={isOpen}
            onClick={() => {
              if (disabled) return
              open.value = !open.peek()
              if (open.peek()) updatePosition()
            }}
          >
            <VlIcon name="calendar" size={14} className="vl-date-icon" />
            <span class="vl-date-val">{curVal || placeholder || messages.datePicker.placeholder}</span>
            {clearable && curVal && !disabled && (
              <span
                role="button"
                tabIndex={-1}
                class="vl-date-clear shape-circle"
                aria-label={messages.datePicker.clearLabel}
                onClick={(e) => {
                  e.stopPropagation()
                  model.set('')
                }}
              >
                <VlIcon name="close" size={10} />
              </span>
            )}
            <VlIcon name="chevron-down" size={12} className="vl-date-caret" />
          </button>

          {isOpen && (
            <VlPortal target="body" disabled={!teleport}>
              <div
                class={dialog ? 'vl-picker-dialog-overlay shape-rect' : 'vl-date-pop-host'}
                role={dialog ? 'dialog' : undefined}
                aria-modal={dialog ? 'true' : undefined}
                aria-label={dialog ? label || messages.datePicker.selectDate : undefined}
                onClick={(e) => {
                  if (dialog && e.target === e.currentTarget) open.value = false
                }}
              >
                <div
                  ref={popoverRef}
                  class={cx(
                    'vl-date-pop shape-rect',
                    !teleport && !dialog && 'is-inline',
                    dialog && 'is-dialog',
                  )}
                  style={teleport && !dialog ? floatingStyle.value : undefined}
                >
                  {dialog && (
                    <VlFragment>
                      <div class={cx('vl-date-dialog-bar shape-rect', `t-${tone}`)} />
                      <div class="vl-date-dialog-head">
                        <span class="vl-date-dialog-title">
                          {label || messages.datePicker.selectDate}
                        </span>
                        <VlIconButton
                          icon="close"
                          size="sm"
                          morphOnHover
                          title={messages.common.close}
                          ariaLabel={messages.common.close}
                          className="vl-date-dialog-close"
                          onClick={() => {
                            open.value = false
                          }}
                        />
                      </div>
                    </VlFragment>
                  )}
                  <VlCalendar
                    modelValue={curVal}
                    min={min ?? minDate}
                    max={max ?? maxDate}
                    tone={tone}
                    embedded={dialog}
                    onSelect={(val: string) => {
                      model.set(val)
                      open.value = false
                    }}
                  />
                </div>
              </div>
            </VlPortal>
          )}

          {hint && <div class="vl-field-hint">{hint}</div>}
        </div>
      )
    }
  },
})

// ─── VlTimePicker ────────────────────────────────────────────────────
export interface VlTimePickerProps {
  modelValue?: string
  value?: string
  onChange?: (hhmm: string) => void
  onConfirm?: (hhmm: string) => void
  label?: string
  hint?: string
  placeholder?: string
  format?: '24h' | '12h'
  use12Hour?: boolean
  tone?: 'primary' | 'secondary'
  inline?: boolean
  embedded?: boolean
  disabled?: boolean
  teleport?: boolean
  dialog?: boolean
  mobileMode?: 'dialog' | 'popover'
  className?: string
}

interface DialTick {
  value: number
  label: string
  x: number
  y: number
  inner?: boolean
}

const CENTER = 110
const OUTER_R = 84
const INNER_R = 54

export const VlTimePicker = defineVlComponent<VlTimePickerProps>({
  name: 'VlTimePicker',
  props: {
    modelValue: VlProp.optional<string>(),
    value: VlProp.optional<string>(),
    label: VlProp.optional<string>(),
    hint: VlProp.optional<string>(),
    placeholder: VlProp.optional<string>(),
    format: VlProp.def<'24h' | '12h'>('24h'),
    use12Hour: VlProp.bool(),
    tone: VlProp.def<'primary' | 'secondary'>('primary'),
    inline: false,
    embedded: false,
    disabled: false,
    teleport: true,
    dialog: false,
    mobileMode: VlProp.def<'dialog' | 'popover'>('dialog'),
  },
  emits: ['update:modelValue', 'confirm'],
  setup(ctx) {
    const model = ctx.model<string>({
      prop: 'modelValue',
      aliases: ['value'],
      defaultValue: '09:30',
    })

    const vp = createViewportTierSignals({ phoneMaxWidth: 640 })
    const isDialogMode = computed(
      () =>
        !ctx.props.inline &&
        (Boolean(ctx.props.dialog) ||
          ((ctx.props.mobileMode ?? 'dialog') === 'dialog' && vp.isPhone.value)),
    )

    const hostRef = domRef<HTMLDivElement>()
    const triggerRef = domRef<HTMLButtonElement>()
    const popoverRef = domRef<HTMLDivElement>()
    const dialRef = domRef<SVGSVGElement>()

    const open = signal(false)
    const activeMode = signal<'hour' | 'minute'>('hour')
    const entryMode = signal<'dial' | 'input'>('dial')
    const dragging = signal(false)
    const floatingStyle = signal<Record<string, string>>({})

    const initial = parseHHmm(model.value)
    const draftHour = signal(initial.h)
    const draftMinute = signal(initial.m)
    const manualHourText = signal(pad2(initial.h))
    const manualMinText = signal(pad2(initial.m))

    registerScopedBack(
      ctx,
      () => !ctx.props.inline && open.value,
      () => {
        open.value = false
        return true
      },
      280,
    )

    ctx.watch(
      () => model.value,
      (val) => {
        const parsed = parseHHmm(val)
        draftHour.value = parsed.h
        draftMinute.value = parsed.m
        manualHourText.value = pad2(parsed.h)
        manualMinText.value = pad2(parsed.m)
      },
    )

    const activeDialAngleDeg = computed(() =>
      activeMode.value === 'hour' ? (draftHour.value % 12) * 30 : draftMinute.value * 6,
    )
    const continuousHandDeg = signal(activeDialAngleDeg.peek())

    ctx.watch(
      () => activeDialAngleDeg.value,
      (target) => {
        const curr = continuousHandDeg.peek()
        const normCurr = ((curr % 360) + 360) % 360
        let delta = (((target - normCurr) % 360) + 360) % 360
        if (delta > 180) delta -= 360
        continuousHandDeg.value = curr + delta
      },
    )

    function resolvedFormat(): '24h' | '12h' {
      if (ctx.props.use12Hour) return '12h'
      return ctx.props.format ?? '24h'
    }

    function commitDraft(emitConfirm = false) {
      const next = `${pad2(draftHour.peek())}:${pad2(draftMinute.peek())}`
      manualHourText.value = pad2(draftHour.peek())
      manualMinText.value = pad2(draftMinute.peek())
      model.set(next)
      if (emitConfirm) ctx.emit('confirm', next)
    }

    function updateFromPointer(e: PointerEvent) {
      const svg = dialRef.current
      if (!svg) return
      const rect = svg.getBoundingClientRect()
      const scaleX = 220 / Math.max(1, rect.width)
      const scaleY = 220 / Math.max(1, rect.height)
      const dx = (e.clientX - rect.left) * scaleX - CENTER
      const dy = (e.clientY - rect.top) * scaleY - CENTER

      let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90
      if (deg < 0) deg += 360

      const fmt = resolvedFormat()
      const pm = draftHour.peek() >= 12

      if (activeMode.peek() === 'hour') {
        const sector = Math.round(deg / 30) % 12
        if (fmt === '12h') {
          const baseH = sector === 0 ? 0 : sector
          draftHour.value = pm ? (baseH === 0 ? 12 : baseH + 12) : baseH
        } else {
          const dist = Math.hypot(dx, dy)
          const isInner = dist < (INNER_R + OUTER_R) / 2
          draftHour.value = isInner ? (sector === 0 ? 0 : sector + 12) : sector === 0 ? 12 : sector
        }
      } else {
        draftMinute.value = Math.round(deg / 6) % 60
      }
      commitDraft(false)
    }

    function setPeriod(pm: boolean) {
      if (pm && draftHour.peek() < 12) draftHour.value = draftHour.peek() + 12
      else if (!pm && draftHour.peek() >= 12) draftHour.value = draftHour.peek() - 12
      commitDraft(false)
    }

    function setNow() {
      const n = new Date()
      draftHour.value = n.getHours()
      draftMinute.value = n.getMinutes()
      commitDraft(false)
    }

    function applyManualInputs() {
      const h = Math.max(0, Math.min(23, parseInt(manualHourText.peek(), 10) || 0))
      const m = Math.max(0, Math.min(59, parseInt(manualMinText.peek(), 10) || 0))
      draftHour.value = h
      draftMinute.value = m
      commitDraft(false)
    }

    function updatePosition() {
      if (
        typeof window === 'undefined' ||
        !triggerRef.current ||
        !(ctx.props.teleport ?? true) ||
        isDialogMode.peek()
      ) {
        return
      }
      const rect = triggerRef.current.getBoundingClientRect()
      const vw = window.innerWidth || 1024
      const vh = window.innerHeight || 768
      const popH = 380
      const spaceBelow = vh - rect.bottom - 10
      const preferUp = spaceBelow < popH && rect.top > spaceBelow
      const width = Math.min(vw - 16, 288)
      const left = Math.max(8, Math.min(rect.left, vw - width - 8))
      floatingStyle.value = preferUp
        ? {
            position: 'fixed',
            left: `${left}px`,
            bottom: `${vh - rect.top + 4}px`,
            width: `${width}px`,
            zIndex: '260',
          }
        : {
            position: 'fixed',
            left: `${left}px`,
            top: `${rect.bottom + 4}px`,
            width: `${width}px`,
            zIndex: '260',
          }
    }

    ctx.onMount(() => {
      const onDocClick = (e: MouseEvent) => {
        if (!open.peek() || ctx.props.inline || isDialogMode.peek()) return
        const target = e.target as Node
        if (hostRef.current?.contains(target) || popoverRef.current?.contains(target)) return
        open.value = false
      }
      const onKeydown = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && open.peek() && !ctx.props.inline) {
          open.value = false
        }
      }
      if (typeof document !== 'undefined') document.addEventListener('mousedown', onDocClick)
      if (typeof window !== 'undefined') {
        window.addEventListener('resize', updatePosition, { passive: true })
        window.addEventListener('keydown', onKeydown)
      }
      return () => {
        if (typeof document !== 'undefined') document.removeEventListener('mousedown', onDocClick)
        if (typeof window !== 'undefined') {
          window.removeEventListener('resize', updatePosition)
          window.removeEventListener('keydown', onKeydown)
        }
      }
    })

    return () => {
      const {
        label,
        hint,
        placeholder,
        tone = 'primary',
        inline,
        embedded,
        disabled,
        teleport = true,
      } = ctx.props
      const fmt = resolvedFormat()
      const messages = messagesSignal.value
      const hVal = draftHour.value
      const mVal = draftMinute.value
      const pm = hVal >= 12
      const isOpen = open.value
      const dialog = isDialogMode.value
      const mode = activeMode.value
      const entry = entryMode.value

      const formattedValue = `${pad2(hVal)}:${pad2(mVal)}`
      const displayText =
        !model.value && !inline
          ? ''
          : fmt === '12h'
            ? `${pad2(hVal % 12 || 12)}:${pad2(mVal)} ${pm ? 'PM' : 'AM'}`
            : formattedValue
      const displayHourBox = fmt === '12h' ? pad2(hVal % 12 || 12) : pad2(hVal)

      const hourTicks: DialTick[] = []
      if (fmt === '12h') {
        for (let i = 1; i <= 12; i++) {
          const ang = ((i * 30 - 90) * Math.PI) / 180
          hourTicks.push({
            value: i % 12,
            label: String(i),
            x: CENTER + Math.cos(ang) * OUTER_R,
            y: CENTER + Math.sin(ang) * OUTER_R,
          })
        }
      } else {
        for (let i = 1; i <= 12; i++) {
          const ang = ((i * 30 - 90) * Math.PI) / 180
          hourTicks.push({
            value: i === 12 ? 12 : i,
            label: String(i),
            x: CENTER + Math.cos(ang) * OUTER_R,
            y: CENTER + Math.sin(ang) * OUTER_R,
            inner: false,
          })
        }
        for (let i = 1; i <= 12; i++) {
          const val = i === 12 ? 0 : i + 12
          const ang = ((i * 30 - 90) * Math.PI) / 180
          hourTicks.push({
            value: val,
            label: val === 0 ? '00' : String(val),
            x: CENTER + Math.cos(ang) * INNER_R,
            y: CENTER + Math.sin(ang) * INNER_R,
            inner: true,
          })
        }
      }

      const minuteTicks: DialTick[] = []
      for (let i = 0; i < 12; i++) {
        const val = i * 5
        const ang = ((val * 6 - 90) * Math.PI) / 180
        minuteTicks.push({
          value: val,
          label: pad2(val),
          x: CENTER + Math.cos(ang) * OUTER_R,
          y: CENTER + Math.sin(ang) * OUTER_R,
        })
      }

      const dialRadius =
        mode === 'minute' || fmt === '12h' ? OUTER_R : hVal === 0 || hVal >= 13 ? INNER_R : OUTER_R

      const handGroupStyle = {
        transform: `rotate(${continuousHandDeg.value}deg)`,
        transformOrigin: `${CENTER}px ${CENTER}px`,
        transition: dragging.value ? 'none' : 'transform 0.22s var(--ease-decel)',
      }

      return (
        <div ref={hostRef} class={cx('vl-time-field', `t-${tone}`, inline && 'is-inline')}>
          {label && !inline && <label class="vl-field-label">{label}</label>}

          {!inline && (
            <button
              ref={triggerRef}
              type="button"
              class={cx('vl-time-trigger shape-rect', isOpen && 'is-open', disabled && 'is-disabled')}
              disabled={disabled}
              aria-expanded={isOpen}
              onClick={() => {
                if (disabled) return
                if (open.peek()) {
                  open.value = false
                } else {
                  activeMode.value = 'hour'
                  open.value = true
                  updatePosition()
                }
              }}
            >
              <VlIcon name="clock" size={14} className="vl-time-icon" />
              <span class="vl-time-val">
                {displayText || placeholder || messages.timePicker.placeholder}
              </span>
              <VlIcon name="chevron-down" size={12} className="vl-time-caret" />
            </button>
          )}

          {(inline || isOpen) && (
            <VlPortal target="body" disabled={Boolean(inline || !teleport)}>
              <div
                class={dialog ? 'vl-picker-dialog-overlay shape-rect' : 'vl-picker-pop-host'}
                role={dialog ? 'dialog' : undefined}
                aria-modal={dialog ? 'true' : undefined}
                aria-label={dialog ? label || messages.timePicker.selectTime : undefined}
                onClick={(e) => {
                  if (dialog && e.target === e.currentTarget) open.value = false
                }}
              >
                <div
                  ref={popoverRef}
                  class={cx(
                    'vl-time-card shape-rect',
                    `t-${tone}`,
                    embedded && 'is-embedded',
                    dialog && 'is-dialog',
                    !inline && !dialog && teleport && 'is-popover',
                    !inline && !dialog && !teleport && 'is-floating-inline',
                  )}
                  style={!inline && !dialog && teleport ? floatingStyle.value : undefined}
                >
                  {dialog && (
                    <VlFragment>
                      <div class={cx('vl-picker-dialog-bar shape-rect', `t-${tone}`)} />
                      <div class="vl-picker-dialog-head">
                        <span class="vl-picker-dialog-title">
                          {label || messages.timePicker.selectTime}
                        </span>
                        <VlIconButton
                          icon="close"
                          size="sm"
                          morphOnHover
                          title={messages.common.close}
                          ariaLabel={messages.common.close}
                          className="vl-picker-dialog-close"
                          onClick={() => {
                            open.value = false
                          }}
                        />
                      </div>
                    </VlFragment>
                  )}

                  <div class="vl-time-header">
                    <div class="vl-time-digits">
                      <button
                        type="button"
                        class={cx('vl-digit-box shape-rect', mode === 'hour' && 'active')}
                        aria-label={messages.timePicker.selectHour}
                        onClick={() => {
                          activeMode.value = 'hour'
                        }}
                      >
                        {displayHourBox}
                      </button>
                      <span class="vl-digit-colon">:</span>
                      <button
                        type="button"
                        class={cx('vl-digit-box shape-rect', mode === 'minute' && 'active')}
                        aria-label={messages.timePicker.selectMinute}
                        onClick={() => {
                          activeMode.value = 'minute'
                        }}
                      >
                        {pad2(mVal)}
                      </button>
                    </div>

                    {fmt === '12h' ? (
                      <div class="vl-ampm-pill shape-pill">
                        <button
                          type="button"
                          class={cx('vl-ampm-btn shape-pill', !pm && 'active')}
                          onClick={() => setPeriod(false)}
                        >
                          AM
                        </button>
                        <button
                          type="button"
                          class={cx('vl-ampm-btn shape-pill', pm && 'active')}
                          onClick={() => setPeriod(true)}
                        >
                          PM
                        </button>
                      </div>
                    ) : (
                      <span class="vl-24h-badge shape-pill">24H</span>
                    )}
                  </div>

                  {entry === 'dial' ? (
                    <div class="vl-clock-stage">
                      <svg
                        ref={dialRef}
                        class="vl-clock-svg"
                        viewBox="0 0 220 220"
                        role="slider"
                        data-no-drawer-gesture=""
                        data-no-header-drag=""
                        aria-label={
                          mode === 'hour'
                            ? messages.timePicker.dialHourAria
                            : messages.timePicker.dialMinuteAria
                        }
                        aria-valuenow={mode === 'hour' ? hVal : mVal}
                        onPointerDown={(ev) => {
                          if (disabled) return
                          const e = rawEvent<PointerEvent>(ev)
                          dragging.value = true
                          dialRef.current?.setPointerCapture?.(e.pointerId)
                          updateFromPointer(e)
                        }}
                        onPointerMove={(ev) => {
                          if (!dragging.peek()) return
                          updateFromPointer(rawEvent<PointerEvent>(ev))
                        }}
                        onPointerUp={() => {
                          if (!dragging.peek()) return
                          dragging.value = false
                          if (activeMode.peek() === 'hour') {
                            activeMode.value = 'minute'
                          }
                        }}
                        onPointerCancel={() => {
                          if (!dragging.peek()) return
                          dragging.value = false
                        }}
                      >
                        <circle cx={CENTER} cy={CENTER} r={102} class="vl-clock-face" />
                        {mode === 'hour' && fmt === '24h' && (
                          <circle
                            cx={CENTER}
                            cy={CENTER}
                            r={INNER_R}
                            class="vl-clock-inner-guide"
                          />
                        )}
                        <g class="vl-clock-hand-group" style={handGroupStyle}>
                          <line
                            x1={CENTER}
                            y1={CENTER}
                            x2={CENTER}
                            y2={CENTER - dialRadius}
                            class="vl-clock-hand"
                          />
                          <circle
                            cx={CENTER}
                            cy={CENTER - dialRadius}
                            r={16}
                            class="vl-clock-knob"
                          />
                          {mode === 'minute' && mVal % 5 !== 0 && (
                            <circle
                              cx={CENTER}
                              cy={CENTER - dialRadius}
                              r={2.8}
                              class="vl-clock-knob-dot"
                            />
                          )}
                        </g>
                        <circle cx={CENTER} cy={CENTER} r={4} class="vl-clock-pivot" />

                        {mode === 'hour' ? (
                          <g class="vl-ticks-fade">
                            {hourTicks.map((t) => (
                              <g key={`${t.value}-${t.inner ? 'in' : 'out'}`}>
                                <text
                                  x={t.x}
                                  y={t.y + 4}
                                  textAnchor="middle"
                                  class={cx(
                                    'vl-clock-num',
                                    (t.value === hVal ||
                                      (fmt === '12h' && t.value === hVal % 12)) &&
                                      'selected',
                                    t.inner && 'inner',
                                  )}
                                >
                                  {t.label}
                                </text>
                              </g>
                            ))}
                          </g>
                        ) : (
                          <g class="vl-ticks-fade">
                            {minuteTicks.map((t) => (
                              <g key={t.value}>
                                <text
                                  x={t.x}
                                  y={t.y + 4}
                                  textAnchor="middle"
                                  class={cx('vl-clock-num', t.value === mVal && 'selected')}
                                >
                                  {t.label}
                                </text>
                              </g>
                            ))}
                          </g>
                        )}
                      </svg>
                    </div>
                  ) : (
                    <div class="vl-manual-stage">
                      <div class="vl-manual-pair">
                        <div class="vl-manual-col">
                          <label class="vl-manual-lbl">{messages.timePicker.hourLabel}</label>
                          <input
                            type="number"
                            min={0}
                            max={23}
                            value={manualHourText.value}
                            class="vl-manual-input shape-rect"
                            onInput={(e) => {
                              manualHourText.value = (e.target as HTMLInputElement).value
                            }}
                            onBlur={applyManualInputs}
                          />
                        </div>
                        <span class="vl-digit-colon">:</span>
                        <div class="vl-manual-col">
                          <label class="vl-manual-lbl">{messages.timePicker.minuteLabel}</label>
                          <input
                            type="number"
                            min={0}
                            max={59}
                            value={manualMinText.value}
                            class="vl-manual-input shape-rect"
                            onInput={(e) => {
                              manualMinText.value = (e.target as HTMLInputElement).value
                            }}
                            onBlur={applyManualInputs}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div class="vl-time-footer">
                    <VlIconButton
                      icon={entry === 'dial' ? 'type' : 'clock'}
                      size="sm"
                      morphOnHover
                      title={
                        entry === 'dial'
                          ? messages.timePicker.switchToInput
                          : messages.timePicker.switchToDial
                      }
                      className="vl-time-mode-btn"
                      onClick={() => {
                        entryMode.value = entry === 'dial' ? 'input' : 'dial'
                      }}
                    />

                    <div class="vl-time-actions">
                      <VlButton
                        size="sm"
                        variant="neutral"
                        shape="morph"
                        className="vl-time-ghost"
                        onClick={setNow}
                      >
                        {messages.common.now}
                      </VlButton>
                      {!inline && (
                        <VlButton
                          size="sm"
                          variant="primary"
                          shape="morph"
                          className="vl-time-confirm"
                          onClick={() => {
                            commitDraft(true)
                            open.value = false
                          }}
                        >
                          {messages.common.ok}
                        </VlButton>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </VlPortal>
          )}

          {hint && !inline && <div class="vl-field-hint">{hint}</div>}
        </div>
      )
    }
  },
})

// ─── VlDateTimePicker ────────────────────────────────────────────────
export interface VlDateTimePickerProps {
  modelValue?: string
  value?: string
  onChange?: (isoDateTime: string) => void
  label?: string
  hint?: string
  placeholder?: string
  tone?: 'primary' | 'secondary'
  format?: '24h' | '12h'
  disabled?: boolean
  teleport?: boolean
  compact?: boolean
  doneText?: string
  todayText?: string
  nowText?: string
  mobileMode?: 'dialog' | 'popover'
  className?: string
}

export const VlDateTimePicker = defineVlComponent<VlDateTimePickerProps>({
  name: 'VlDateTimePicker',
  props: {
    modelValue: VlProp.optional<string>(),
    value: VlProp.optional<string>(),
    label: VlProp.optional<string>(),
    hint: VlProp.optional<string>(),
    placeholder: VlProp.optional<string>(),
    tone: VlProp.def<'primary' | 'secondary'>('primary'),
    format: VlProp.def<'24h' | '12h'>('24h'),
    disabled: false,
    teleport: true,
    compact: false,
    doneText: VlProp.optional<string>(),
    todayText: VlProp.optional<string>(),
    nowText: VlProp.optional<string>(),
    mobileMode: VlProp.def<'dialog' | 'popover'>('dialog'),
  },
  emits: ['update:modelValue'],
  setup(ctx) {
    const model = ctx.model<string>({
      prop: 'modelValue',
      aliases: ['value'],
      defaultValue: '',
    })

    const vp = createViewportTierSignals({ phoneMaxWidth: 640 })
    const isDialogMode = computed(
      () => (ctx.props.mobileMode ?? 'dialog') === 'dialog' && vp.isPhone.value,
    )

    const hostRef = domRef<HTMLDivElement>()
    const triggerRef = domRef<HTMLButtonElement>()
    const popoverRef = domRef<HTMLDivElement>()
    const open = signal(false)
    const activeTab = signal<'date' | 'time'>('date')
    const floatingStyle = signal<Record<string, string>>({})
    const focusMem = new VlFocusMemory()
    const overlay = ctx.inject(MOTION_OVERLAY_CONTEXT)
    const elastic = createElasticPressController(() => triggerRef.current, {
      enabled: () => Boolean(ctx.props.compact && !ctx.props.disabled),
      promoteZ: overlay.promote,
    })
    ctx.onCleanup(() => elastic.dispose())

    function closePicker() {
      if (!open.peek()) return
      open.value = false
      focusMem.restore()
    }

    registerScopedBack(
      ctx,
      () => open.value,
      () => {
        closePicker()
        return true
      },
      280,
    )

    function updatePosition() {
      if (
        typeof window === 'undefined' ||
        !triggerRef.current ||
        !(ctx.props.teleport ?? true) ||
        isDialogMode.peek()
      ) {
        return
      }
      const rect = triggerRef.current.getBoundingClientRect()
      const vw = window.innerWidth || 1024
      const vh = window.innerHeight || 768
      const spaceBelow = vh - rect.bottom - 10
      const preferUp = spaceBelow < 430 && rect.top > spaceBelow
      const width = Math.min(vw - 16, 312)
      const left = Math.max(8, Math.min(rect.left, vw - width - 8))
      floatingStyle.value = preferUp
        ? {
            position: 'fixed',
            left: `${left}px`,
            bottom: `${vh - rect.top + 4}px`,
            width: `${width}px`,
            zIndex: '260',
          }
        : {
            position: 'fixed',
            left: `${left}px`,
            top: `${rect.bottom + 4}px`,
            width: `${width}px`,
            zIndex: '260',
          }
    }

    ctx.onMount(() => {
      const onDocClick = (e: MouseEvent) => {
        if (!open.peek() || isDialogMode.peek()) return
        const target = e.target as Node
        if (hostRef.current?.contains(target) || popoverRef.current?.contains(target)) return
        closePicker()
      }
      const onKeydown = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && open.peek()) closePicker()
      }
      if (typeof document !== 'undefined') document.addEventListener('mousedown', onDocClick)
      if (typeof window !== 'undefined') {
        window.addEventListener('resize', updatePosition, { passive: true })
        window.addEventListener('keydown', onKeydown)
      }
      return () => {
        if (typeof document !== 'undefined') document.removeEventListener('mousedown', onDocClick)
        if (typeof window !== 'undefined') {
          window.removeEventListener('resize', updatePosition)
          window.removeEventListener('keydown', onKeydown)
        }
      }
    })

    return () => {
      const {
        label,
        hint,
        placeholder,
        tone = 'primary',
        format = '24h',
        disabled,
        teleport = true,
        compact,
        doneText,
        todayText,
        nowText,
      } = ctx.props
      const messages = messagesSignal.value
      const curVal = model.value
      const isOpen = open.value
      const dialog = isDialogMode.value
      const tab = activeTab.value

      const n = new Date()
      const todayStr = formatIso(n.getFullYear(), n.getMonth() + 1, n.getDate())
      const datePart = curVal ? curVal.split('T')[0] ?? todayStr : todayStr
      const timePart =
        curVal && curVal.includes('T') ? (curVal.split('T')[1] ?? '09:30').slice(0, 5) : '09:30'

      let displayFormatted = ''
      if (curVal) {
        if (compact) {
          const parsed = new Date(`${datePart}T${timePart}:00`)
          if (!Number.isNaN(parsed.getTime()) && Math.abs(Date.now() - parsed.getTime()) <= 90_000) {
            displayFormatted = nowText ?? messages.common.now
          } else if (datePart === todayStr) {
            displayFormatted = `${todayText ?? messages.common.today} ${timePart}`
          } else {
            const parts = datePart.split('-')
            displayFormatted =
              parts.length === 3 ? `${Number(parts[1])}/${Number(parts[2])} ${timePart}` : `${datePart} ${timePart}`
          }
        } else {
          displayFormatted = `${datePart} ${timePart}`
        }
      }

      return (
        <div ref={hostRef} class="vl-dt-field">
          {label && <label class="vl-field-label">{label}</label>}

          <button
            ref={triggerRef}
            type="button"
            class={cx(
              'vl-dt-trigger',
              compact ? 'is-compact shape-pill' : 'shape-rect',
              isOpen && 'is-open',
              disabled && 'is-disabled',
              !curVal && 'is-placeholder',
            )}
            style={compact ? elastic.elasticStyle.value : undefined}
            disabled={disabled}
            aria-expanded={isOpen}
            onPointerDown={(e) => elastic.onPointerDown(e)}
            onClick={() => {
              if (disabled) return
              if (open.peek()) {
                closePicker()
                return
              }
              focusMem.capture()
              open.value = true
              activeTab.value = 'date'
              updatePosition()
            }}
          >
            <VlIcon name={compact ? 'clock' : 'calendar'} size={compact ? 13 : 14} className="vl-dt-icon" />
            <span class="vl-dt-val">
              {displayFormatted || placeholder || messages.dateTimePicker.placeholder}
            </span>
            {!compact && <VlIcon name="clock" size={13} className="vl-dt-clock" />}
          </button>

          {isOpen && (
            <VlPortal target="body" disabled={!teleport}>
              <div
                class={dialog ? 'vl-picker-dialog-overlay shape-rect' : 'vl-dt-pop-host'}
                role={dialog ? 'dialog' : undefined}
                aria-modal={dialog ? 'true' : undefined}
                aria-label={dialog ? label || messages.dateTimePicker.selectDateTime : undefined}
                onClick={(e) => {
                  if (dialog && e.target === e.currentTarget) open.value = false
                }}
              >
                <div
                  ref={popoverRef}
                  class={cx(
                    'vl-dt-pop shape-rect',
                    !teleport && !dialog && 'is-inline',
                    dialog && 'is-dialog',
                  )}
                  style={teleport && !dialog ? floatingStyle.value : undefined}
                >
                  {dialog && (
                    <VlFragment>
                      <div class={cx('vl-dt-dialog-bar shape-rect', `t-${tone}`)} />
                      <div class="vl-dt-dialog-head">
                        <span class="vl-dt-dialog-title">
                          {label || messages.dateTimePicker.selectDateTime}
                        </span>
                        <VlIconButton
                          icon="close"
                          size="sm"
                          morphOnHover
                          title={messages.common.close}
                          ariaLabel={messages.common.close}
                          className="vl-dt-dialog-close"
                          onClick={() => {
                            open.value = false
                          }}
                        />
                      </div>
                    </VlFragment>
                  )}

                  <div class="vl-dt-tabs">
                    <span
                      class="vl-dt-tab-bar shape-pill"
                      style={{ transform: `translateX(${tab === 'time' ? '100%' : '0%'})` }}
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      class={cx('vl-dt-tab shape-rect', tab === 'date' && 'active')}
                      onClick={() => {
                        activeTab.value = 'date'
                      }}
                    >
                      <VlIcon name="calendar" size={12} />
                      <span>{datePart}</span>
                    </button>
                    <button
                      type="button"
                      class={cx('vl-dt-tab shape-rect', tab === 'time' && 'active')}
                      onClick={() => {
                        activeTab.value = 'time'
                      }}
                    >
                      <VlIcon name="clock" size={12} />
                      <span>{timePart}</span>
                    </button>
                  </div>

                  <div class="vl-dt-body">
                    {tab === 'date' ? (
                      <VlCalendar
                        modelValue={datePart}
                        tone={tone}
                        embedded
                        onSelect={(d: string) => {
                          model.set(`${d}T${timePart}`)
                          activeTab.value = 'time'
                        }}
                      />
                    ) : (
                      <VlTimePicker
                        modelValue={timePart}
                        tone={tone}
                        format={format}
                        inline
                        embedded
                        onChange={(t: string) => {
                          model.set(`${datePart}T${t}`)
                        }}
                      />
                    )}
                  </div>

                  <div class="vl-dt-foot">
                    <VlButton
                      variant="primary"
                      size="sm"
                      shape="morph"
                      className="vl-dt-done"
                      onClick={closePicker}
                    >
                      {doneText ?? messages.common.done}
                    </VlButton>
                  </div>
                </div>
              </div>
            </VlPortal>
          )}

          {hint && <div class="vl-field-hint">{hint}</div>}
        </div>
      )
    }
  },
})
