import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { useBackHandler } from '../../hooks/useBackNavigation'
import { useLocale } from '../../hooks/useLocale'
import { useViewportTier } from '../../hooks/useViewportTier'
import { VlIcon } from '../icons/VlIcon'
import { VlButton, VlIconButton } from '../primitives'

const pad2 = (n: number) => String(n).padStart(2, '0')

function toLocalIso(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

function parseIsoDate(raw?: string): Date | null {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) return null
  const [y, m, d] = raw.trim().split('-').map(Number)
  if (!y || !m || !d) return null
  const dt = new Date(y, m - 1, d)
  return Number.isNaN(dt.getTime()) ? null : dt
}

function parseHHmm(raw?: string): { h: number; m: number } {
  if (!raw || !/^\d{1,2}:\d{2}$/.test(raw.trim())) return { h: 9, m: 30 }
  const [hs, ms] = raw.trim().split(':')
  const h = Math.max(0, Math.min(23, Number(hs) || 0))
  const m = Math.max(0, Math.min(59, Number(ms) || 0))
  return { h, m }
}

// ─── VlCalendar (1:1 Vue Parity) ─────────────────────────────────────
export interface VlCalendarProps {
  value?: string
  onChange?: (isoDate: string) => void
  onSelect?: (isoDate: string) => void
  minDate?: string
  maxDate?: string
  /** Alias for `minDate` */
  min?: string
  /** Alias for `maxDate` */
  max?: string
  /** 1 = Monday (default, matching Vue), 0 = Sunday */
  firstDayOfWeek?: 0 | 1
  /** Alias for `firstDayOfWeek` */
  weekStartsOn?: 0 | 1
  tone?: 'primary' | 'secondary'
  showToday?: boolean
  embedded?: boolean
  className?: string
}

export function VlCalendar({
  value,
  onChange,
  onSelect,
  minDate,
  maxDate,
  min,
  max,
  firstDayOfWeek,
  weekStartsOn,
  tone = 'primary',
  showToday = true,
  embedded = false,
  className = '',
}: VlCalendarProps) {
  const { messages } = useLocale()
  const resolvedFirstDay: 0 | 1 = firstDayOfWeek ?? weekStartsOn ?? 1
  const resolvedMin = min ?? minDate
  const resolvedMax = max ?? maxDate
  const todayIso = useMemo(() => toLocalIso(new Date()), [])
  const parsed = useMemo(() => parseIsoDate(value), [value])

  const [year, setYear] = useState(() => (parsed ?? new Date()).getFullYear())
  /** 1-based month (1..12, 1:1 with VlCalendar.vue) */
  const [month, setMonth] = useState(() => (parsed ?? new Date()).getMonth() + 1)
  const [pickerMode, setPickerMode] = useState<'days' | 'months'>('days')

  useEffect(() => {
    if (parsed) {
      setYear(parsed.getFullYear())
      setMonth(parsed.getMonth() + 1)
    }
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps

  const weekdays = useMemo(
    () => (resolvedFirstDay === 0 ? messages.calendar.weekdaysSun : messages.calendar.weekdaysMon),
    [messages.calendar.weekdaysMon, messages.calendar.weekdaysSun, resolvedFirstDay],
  )

  const monthNames = messages.calendar.months

  const isOutOfBounds = useCallback(
    (iso: string) => Boolean((resolvedMin && iso < resolvedMin) || (resolvedMax && iso > resolvedMax)),
    [resolvedMin, resolvedMax],
  )

  const cells = useMemo(() => {
    const firstDate = new Date(year, month - 1, 1)
    const jsDow = firstDate.getDay()
    const lead = resolvedFirstDay === 1 ? (jsDow === 0 ? 6 : jsDow - 1) : jsDow
    const daysInMonth = new Date(year, month, 0).getDate()
    const prevMonthDays = new Date(year, month - 1, 0).getDate()
    const prevY = month === 1 ? year - 1 : year
    const prevM = month === 1 ? 12 : month - 1
    const nextY = month === 12 ? year + 1 : year
    const nextM = month === 12 ? 1 : month + 1

    const fmt = (y: number, m: number, d: number) =>
      `${String(y).padStart(4, '0')}-${pad2(m)}-${pad2(d)}`

    const out: Array<{ label: number; iso: string; inMonth: boolean; disabled: boolean }> = []

    for (let i = lead - 1; i >= 0; i--) {
      const d = prevMonthDays - i
      const iso = fmt(prevY, prevM, d)
      out.push({ label: d, iso, inMonth: false, disabled: isOutOfBounds(iso) })
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = fmt(year, month, d)
      out.push({ label: d, iso, inMonth: true, disabled: isOutOfBounds(iso) })
    }
    let tailDay = 1
    while (out.length < 42) {
      const iso = fmt(nextY, nextM, tailDay)
      out.push({ label: tailDay, iso, inMonth: false, disabled: isOutOfBounds(iso) })
      tailDay++
    }
    return out
  }, [year, month, resolvedFirstDay, isOutOfBounds])

  const stepYear = (delta: number) => setYear((y) => y + delta)

  const stepMonth = (delta: number) => {
    let y = year
    let m = month + delta
    if (m < 1) {
      m = 12
      y--
    } else if (m > 12) {
      m = 1
      y++
    }
    setYear(y)
    setMonth(m)
  }

  const selectDay = (cell: { iso: string; inMonth: boolean; disabled: boolean }) => {
    if (cell.disabled) return
    if (!cell.inMonth) {
      const p = parseIsoDate(cell.iso)
      if (p) {
        setYear(p.getFullYear())
        setMonth(p.getMonth() + 1)
      }
    }
    onChange?.(cell.iso)
    onSelect?.(cell.iso)
  }

  const jumpToday = () => {
    const now = new Date()
    setYear(now.getFullYear())
    setMonth(now.getMonth() + 1)
    setPickerMode('days')
    if (!isOutOfBounds(todayIso)) {
      onChange?.(todayIso)
      onSelect?.(todayIso)
    }
  }

  const monthTitle = messages.calendar.formatYearMonth(year, month)

  return (
    <div
      className={`vl-calendar shape-rect t-${tone}${embedded ? ' is-embedded' : ''} ${className}`.trim()}
      role="group"
      aria-label={messages.calendar.ariaLabel}
    >
      <div className="vl-cal-head">
        <button
          type="button"
          className="vl-cal-nav shape-circle"
          aria-label={messages.calendar.prevYear}
          title={messages.calendar.prevYear}
          onClick={() => stepYear(-1)}
        >
          <VlIcon name="chevron-left" size={12} />
        </button>
        {pickerMode === 'days' && (
          <button
            type="button"
            className="vl-cal-nav shape-circle"
            aria-label={messages.calendar.prevMonth}
            title={messages.calendar.prevMonth}
            onClick={() => stepMonth(-1)}
          >
            <VlIcon name="arrow-left" size={11} />
          </button>
        )}

        <button
          type="button"
          className="vl-cal-title shape-pill"
          onClick={() => setPickerMode((m) => (m === 'days' ? 'months' : 'days'))}
        >
          <span>{monthTitle}</span>
          <VlIcon
            name="chevron-down"
            size={11}
            className={`vl-cal-title-caret${pickerMode === 'months' ? ' flipped' : ''}`}
          />
        </button>

        {pickerMode === 'days' && (
          <button
            type="button"
            className="vl-cal-nav shape-circle"
            aria-label={messages.calendar.nextMonth}
            title={messages.calendar.nextMonth}
            onClick={() => stepMonth(1)}
          >
            <VlIcon name="arrow-right" size={11} />
          </button>
        )}
        <button
          type="button"
          className="vl-cal-nav shape-circle"
          aria-label={messages.calendar.nextYear}
          title={messages.calendar.nextYear}
          onClick={() => stepYear(1)}
        >
          <VlIcon name="chevron-right" size={12} />
        </button>
      </div>

      <div className="vl-cal-stage">
        {pickerMode === 'months' ? (
          <div className="vl-cal-months">
            {monthNames.map((label, idx) => (
              <button
                key={label}
                type="button"
                className={`vl-cal-month-btn shape-pill${idx + 1 === month ? ' active' : ''}`}
                onClick={() => {
                  setMonth(idx + 1)
                  setPickerMode('days')
                }}
              >
                {label}
              </button>
            ))}
          </div>
        ) : (
          <div className="vl-cal-days-stage">
            <div className="vl-cal-weekdays">
              {weekdays.map((w) => (
                <span key={w} className="vl-cal-wd">
                  {w}
                </span>
              ))}
            </div>
            <div className="vl-cal-grid">
              {cells.map((c) => {
                const isSelected = c.iso === value
                const isToday = c.iso === todayIso
                const shapeCls = isSelected
                  ? 'shape-circle is-selected'
                  : isToday
                    ? 'shape-circle is-today'
                    : 'shape-rect'
                return (
                  <button
                    key={c.iso}
                    type="button"
                    disabled={c.disabled}
                    aria-label={c.iso}
                    aria-pressed={isSelected}
                    className={`vl-cal-cell ${shapeCls}${!c.inMonth ? ' is-muted' : ''}${c.disabled ? ' is-disabled' : ''}`}
                    onClick={() => selectDay(c)}
                  >
                    {c.label}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {showToday && (
        <div className="vl-cal-foot">
          <span className="vl-cal-sel-readout">{value || messages.calendar.unselected}</span>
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

// ─── VlDatePicker ────────────────────────────────────────────────────
export interface VlDatePickerProps {
  value?: string
  onChange?: (isoDate: string) => void
  label?: string
  hint?: string
  placeholder?: string
  minDate?: string
  maxDate?: string
  clearable?: boolean
  disabled?: boolean
  tone?: 'primary' | 'secondary'
  className?: string
}

export function VlDatePicker({
  value = '',
  onChange,
  label,
  hint,
  placeholder,
  minDate,
  maxDate,
  clearable = false,
  disabled = false,
  tone = 'primary',
  className = '',
}: VlDatePickerProps) {
  const { messages } = useLocale()
  const { isPhone } = useViewportTier({ phoneMaxWidth: 640 })
  const [open, setOpen] = useState(false)
  const hostRef = useRef<HTMLDivElement | null>(null)

  useBackHandler(open, () => {
    setOpen(false)
    return true
  }, 275)

  useEffect(() => {
    if (!open || isPhone) return
    const onDocDown = (e: MouseEvent) => {
      if (hostRef.current && !hostRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDocDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDocDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, isPhone])

  const labelText = value || placeholder || messages.datePicker.placeholder

  return (
    <div ref={hostRef} className={`vl-picker-host ${className}`.trim()}>
      {label && <div className="vl-field-label">{label}</div>}
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        className={`vl-select-trigger${!value ? ' is-placeholder' : ''}`}
        onClick={() => !disabled && setOpen((v) => !v)}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <VlIcon name="calendar" size={14} style={{ color: 'var(--text-muted)' }} />
          <span style={{ fontFamily: value ? 'var(--font-mono)' : undefined }}>{labelText}</span>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          {clearable && value && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear"
              onClick={(e) => {
                e.stopPropagation()
                onChange?.('')
              }}
              style={{ display: 'inline-flex', color: 'var(--text-muted)' }}
            >
              <VlIcon name="close" size={13} />
            </span>
          )}
          <VlIcon name={open ? 'chevron-up' : 'chevron-down'} size={14} />
        </span>
      </button>
      {hint && <div className="vl-field-hint">{hint}</div>}

      {open &&
        (isPhone ? (
          <div className="vl-overlay-backdrop" onClick={() => setOpen(false)}>
            <div className="vl-picker-dialog" onClick={(e) => e.stopPropagation()}>
              <VlCalendar
                value={value}
                minDate={minDate}
                maxDate={maxDate}
                tone={tone}
                onChange={(iso) => {
                  onChange?.(iso)
                  setOpen(false)
                }}
              />
            </div>
          </div>
        ) : (
          <div className="vl-picker-popover">
            <VlCalendar
              value={value}
              minDate={minDate}
              maxDate={maxDate}
              tone={tone}
              onChange={(iso) => {
                onChange?.(iso)
                setOpen(false)
              }}
            />
          </div>
        ))}
    </div>
  )
}

// ─── VlTimePicker (Material 3 / Valance Radial SVG Clock Dial) ───────
export interface VlTimePickerProps {
  value?: string
  onChange?: (hhmm: string) => void
  onConfirm?: (hhmm: string) => void
  label?: string
  hint?: string
  placeholder?: string
  format?: '24h' | '12h'
  tone?: 'primary' | 'secondary'
  inline?: boolean
  disabled?: boolean
  dialog?: boolean
  className?: string
}

const DIAL_CENTER = 110
const OUTER_R = 84
const INNER_R = 54

interface DialTick {
  value: number
  label: string
  x: number
  y: number
  inner?: boolean
}

export function VlTimePicker({
  value = '09:30',
  onChange,
  onConfirm,
  label,
  hint,
  placeholder,
  format = '24h',
  tone = 'primary',
  inline = false,
  disabled = false,
  dialog = false,
  className = '',
}: VlTimePickerProps) {
  const { messages } = useLocale()
  const { isPhone } = useViewportTier({ phoneMaxWidth: 640 })
  const isDialogMode = !inline && (dialog || isPhone)

  const [open, setOpen] = useState(false)
  const [activeMode, setActiveMode] = useState<'hour' | 'minute'>('hour')
  const [entryMode, setEntryMode] = useState<'dial' | 'input'>('dial')
  const [dragging, setDragging] = useState(false)

  const parsed = useMemo(() => parseHHmm(value), [value])
  const [draftHour, setDraftHour] = useState(parsed.h)
  const [draftMinute, setDraftMinute] = useState(parsed.m)
  const [manualH, setManualH] = useState(pad2(parsed.h))
  const [manualM, setManualM] = useState(pad2(parsed.m))

  const hostRef = useRef<HTMLDivElement | null>(null)
  const dialRef = useRef<SVGSVGElement | null>(null)
  const handDegRef = useRef((parsed.h % 12) * 30)
  const [continuousHandDeg, setContinuousHandDeg] = useState((parsed.h % 12) * 30)

  useEffect(() => {
    setDraftHour(parsed.h)
    setDraftMinute(parsed.m)
    setManualH(pad2(parsed.h))
    setManualM(pad2(parsed.m))
  }, [parsed.h, parsed.m])

  useBackHandler(!inline && open, () => {
    setOpen(false)
    return true
  }, 280)

  useEffect(() => {
    if (!open || inline || isDialogMode) return
    const onDocDown = (e: MouseEvent) => {
      if (hostRef.current && !hostRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDocDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDocDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, inline, isDialogMode])

  const targetAngleDeg = activeMode === 'hour' ? (draftHour % 12) * 30 : draftMinute * 6

  useEffect(() => {
    const curr = handDegRef.current
    const normCurr = ((curr % 360) + 360) % 360
    let delta = ((targetAngleDeg - normCurr) % 360 + 360) % 360
    if (delta > 180) delta -= 360
    const next = curr + delta
    handDegRef.current = next
    setContinuousHandDeg(next)
  }, [targetAngleDeg])

  const hourTicks = useMemo<DialTick[]>(() => {
    const ticks: DialTick[] = []
    if (format === '12h') {
      for (let i = 1; i <= 12; i++) {
        const ang = ((i * 30 - 90) * Math.PI) / 180
        ticks.push({
          value: i % 12,
          label: String(i),
          x: DIAL_CENTER + Math.cos(ang) * OUTER_R,
          y: DIAL_CENTER + Math.sin(ang) * OUTER_R,
        })
      }
      return ticks
    }
    for (let i = 1; i <= 12; i++) {
      const ang = ((i * 30 - 90) * Math.PI) / 180
      ticks.push({
        value: i === 12 ? 12 : i,
        label: String(i),
        x: DIAL_CENTER + Math.cos(ang) * OUTER_R,
        y: DIAL_CENTER + Math.sin(ang) * OUTER_R,
        inner: false,
      })
    }
    for (let i = 1; i <= 12; i++) {
      const val = i === 12 ? 0 : i + 12
      const ang = ((i * 30 - 90) * Math.PI) / 180
      ticks.push({
        value: val,
        label: val === 0 ? '00' : String(val),
        x: DIAL_CENTER + Math.cos(ang) * INNER_R,
        y: DIAL_CENTER + Math.sin(ang) * INNER_R,
        inner: true,
      })
    }
    return ticks
  }, [format])

  const minuteTicks = useMemo<DialTick[]>(() => {
    const ticks: DialTick[] = []
    for (let i = 0; i < 12; i++) {
      const val = i * 5
      const ang = ((val * 6 - 90) * Math.PI) / 180
      ticks.push({
        value: val,
        label: pad2(val),
        x: DIAL_CENTER + Math.cos(ang) * OUTER_R,
        y: DIAL_CENTER + Math.sin(ang) * OUTER_R,
      })
    }
    return ticks
  }, [])

  const commit = useCallback(
    (h: number, m: number, confirm = false) => {
      const next = `${pad2(h)}:${pad2(m)}`
      setManualH(pad2(h))
      setManualM(pad2(m))
      onChange?.(next)
      if (confirm) onConfirm?.(next)
    },
    [onChange, onConfirm],
  )

  const applyPointerOnDial = useCallback(
    (clientX: number, clientY: number) => {
      const svg = dialRef.current
      if (!svg) return
      const rect = svg.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      const x = ((clientX - rect.left) / rect.width) * (DIAL_CENTER * 2) - DIAL_CENTER
      const y = ((clientY - rect.top) / rect.height) * (DIAL_CENTER * 2) - DIAL_CENTER
      const dist = Math.hypot(x, y)
      let deg = (Math.atan2(y, x) * 180) / Math.PI + 90
      if (deg < 0) deg += 360

      if (activeMode === 'hour') {
        const step = Math.round(deg / 30) % 12
        let nextH: number
        if (format === '12h') {
          const pm = draftHour >= 12
          nextH = pm ? step + 12 : step
        } else {
          const isInner = dist < (OUTER_R + INNER_R) / 2
          if (isInner) {
            nextH = step === 0 ? 0 : step + 12
          } else {
            nextH = step === 0 ? 12 : step
          }
        }
        setDraftHour(nextH)
        if (inline) commit(nextH, draftMinute)
      } else {
        const nextM = Math.round(deg / 6) % 60
        setDraftMinute(nextM)
        if (inline) commit(draftHour, nextM)
      }
    },
    [activeMode, commit, draftHour, draftMinute, format, inline],
  )

  const handleDialPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (disabled) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDragging(true)
    applyPointerOnDial(e.clientX, e.clientY)
  }

  const handleDialPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!dragging || disabled) return
    applyPointerOnDial(e.clientX, e.clientY)
  }

  const handleDialPointerUp = () => {
    if (!dragging) return
    setDragging(false)
    if (activeMode === 'hour') {
      setActiveMode('minute')
    }
  }

  const isPm = draftHour >= 12
  const displayHourBox = format === '12h' ? pad2(draftHour % 12 || 12) : pad2(draftHour)
  const displayText =
    format === '12h'
      ? `${pad2(draftHour % 12 || 12)}:${pad2(draftMinute)} ${isPm ? 'PM' : 'AM'}`
      : `${pad2(draftHour)}:${pad2(draftMinute)}`

  const activeRadius =
    activeMode === 'minute' || format === '12h'
      ? OUTER_R
      : draftHour === 0 || draftHour >= 13
        ? INNER_R
        : OUTER_R

  const ticks = activeMode === 'hour' ? hourTicks : minuteTicks

  const panelBody = (
    <div className={`vl-timepicker-panel t-${tone}`}>
      <div className="vl-tp-header">
        <div className="vl-tp-digits">
          <button
            type="button"
            className={`vl-tp-digit${activeMode === 'hour' ? ' is-active' : ''}`}
            onClick={() => setActiveMode('hour')}
          >
            {displayHourBox}
          </button>
          <span className="vl-tp-colon">:</span>
          <button
            type="button"
            className={`vl-tp-digit${activeMode === 'minute' ? ' is-active' : ''}`}
            onClick={() => setActiveMode('minute')}
          >
            {pad2(draftMinute)}
          </button>
        </div>

        {format === '12h' && (
          <div className="vl-tp-ampm">
            <button
              type="button"
              className={`vl-tp-ampm-btn${!isPm ? ' is-active' : ''}`}
              onClick={() => {
                const nh = draftHour >= 12 ? draftHour - 12 : draftHour
                setDraftHour(nh)
                if (inline) commit(nh, draftMinute)
              }}
            >
              AM
            </button>
            <button
              type="button"
              className={`vl-tp-ampm-btn${isPm ? ' is-active' : ''}`}
              onClick={() => {
                const nh = draftHour < 12 ? draftHour + 12 : draftHour
                setDraftHour(nh)
                if (inline) commit(nh, draftMinute)
              }}
            >
              PM
            </button>
          </div>
        )}
      </div>

      {entryMode === 'dial' ? (
        <div className="vl-tp-dial-wrap">
          <svg
            ref={dialRef}
            className="vl-tp-dial"
            viewBox="0 0 220 220"
            width={220}
            height={220}
            onPointerDown={handleDialPointerDown}
            onPointerMove={handleDialPointerMove}
            onPointerUp={handleDialPointerUp}
            onPointerCancel={() => setDragging(false)}
          >
            <circle cx={DIAL_CENTER} cy={DIAL_CENTER} r={104} className="vl-tp-dial-face" />
            <g
              style={{
                transform: `rotate(${continuousHandDeg}deg)`,
                transformOrigin: `${DIAL_CENTER}px ${DIAL_CENTER}px`,
                transition: dragging ? 'none' : 'transform 220ms var(--ease-decel)',
              }}
            >
              <line
                x1={DIAL_CENTER}
                y1={DIAL_CENTER}
                x2={DIAL_CENTER}
                y2={DIAL_CENTER - activeRadius}
                className="vl-tp-hand"
              />
              <circle cx={DIAL_CENTER} cy={DIAL_CENTER} r={4} className="vl-tp-center-dot" />
              <circle
                cx={DIAL_CENTER}
                cy={DIAL_CENTER - activeRadius}
                r={17}
                className="vl-tp-selector"
              />
            </g>
            {ticks.map((t) => {
              const selected =
                activeMode === 'hour'
                  ? format === '12h'
                    ? draftHour % 12 === t.value
                    : draftHour === t.value
                  : draftMinute === t.value
              return (
                <text
                  key={`${activeMode}-${t.value}`}
                  x={t.x}
                  y={t.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={`vl-tp-tick${t.inner ? ' is-inner' : ''}${selected ? ' is-selected' : ''}`}
                >
                  {t.label}
                </text>
              )
            })}
          </svg>
        </div>
      ) : (
        <div className="vl-tp-manual">
          <input
            type="number"
            min={0}
            max={23}
            value={manualH}
            className="vl-tp-manual-input"
            aria-label="Hour"
            onChange={(e) => {
              setManualH(e.target.value)
              const n = Number(e.target.value)
              if (!Number.isNaN(n) && n >= 0 && n <= 23) {
                setDraftHour(n)
                if (inline) commit(n, draftMinute)
              }
            }}
          />
          <span className="vl-tp-colon">:</span>
          <input
            type="number"
            min={0}
            max={59}
            value={manualM}
            className="vl-tp-manual-input"
            aria-label="Minute"
            onChange={(e) => {
              setManualM(e.target.value)
              const n = Number(e.target.value)
              if (!Number.isNaN(n) && n >= 0 && n <= 59) {
                setDraftMinute(n)
                if (inline) commit(draftHour, n)
              }
            }}
          />
        </div>
      )}

      <div className="vl-tp-footer">
        <VlIconButton
          icon={entryMode === 'dial' ? 'edit' : 'clock'}
          size="sm"
          title={entryMode === 'dial' ? 'Manual input' : 'Clock dial'}
          onClick={() => setEntryMode((m) => (m === 'dial' ? 'input' : 'dial'))}
        />
        <div style={{ display: 'flex', gap: 6 }}>
          <VlButton
            size="xs"
            variant="ghost"
            onClick={() => {
              const now = new Date()
              setDraftHour(now.getHours())
              setDraftMinute(now.getMinutes())
              if (inline) commit(now.getHours(), now.getMinutes())
            }}
          >
            {messages.common.now}
          </VlButton>
          {!inline && (
            <VlButton
              size="xs"
              variant="primary"
              onClick={() => {
                commit(draftHour, draftMinute, true)
                setOpen(false)
              }}
            >
              {messages.common.confirm}
            </VlButton>
          )}
        </div>
      </div>
    </div>
  )

  if (inline) {
    return <div className={`vl-timepicker-inline ${className}`.trim()}>{panelBody}</div>
  }

  return (
    <div ref={hostRef} className={`vl-picker-host ${className}`.trim()}>
      {label && <div className="vl-field-label">{label}</div>}
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        className="vl-select-trigger"
        onClick={() => !disabled && setOpen((v) => !v)}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <VlIcon name="clock" size={14} style={{ color: 'var(--text-muted)' }} />
          <span style={{ fontFamily: 'var(--font-mono)' }}>
            {value ? displayText : placeholder ?? messages.timePicker.placeholder}
          </span>
        </span>
        <VlIcon name={open ? 'chevron-up' : 'chevron-down'} size={14} />
      </button>
      {hint && <div className="vl-field-hint">{hint}</div>}

      {open &&
        (isDialogMode ? (
          <div className="vl-overlay-backdrop" onClick={() => setOpen(false)}>
            <div className="vl-picker-dialog" onClick={(e) => e.stopPropagation()}>
              {panelBody}
            </div>
          </div>
        ) : (
          <div className="vl-picker-popover">{panelBody}</div>
        ))}
    </div>
  )
}

// ─── VlDateTimePicker ────────────────────────────────────────────────
export interface VlDateTimePickerProps {
  value?: string
  onChange?: (dateTime: string) => void
  label?: string
  hint?: string
  placeholder?: string
  format?: '24h' | '12h'
  tone?: 'primary' | 'secondary'
  disabled?: boolean
  className?: string
}

export function VlDateTimePicker({
  value = '',
  onChange,
  label,
  hint,
  placeholder,
  format = '24h',
  tone = 'primary',
  disabled = false,
  className = '',
}: VlDateTimePickerProps) {
  const { messages } = useLocale()
  const { isPhone } = useViewportTier({ phoneMaxWidth: 640 })
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<'date' | 'time'>('date')
  const hostRef = useRef<HTMLDivElement | null>(null)

  const [datePart, timePart] = useMemo(() => {
    const clean = value.trim().replace(' ', 'T')
    const parts = clean.split('T')
    const d = parts[0] && /^\d{4}-\d{2}-\d{2}$/.test(parts[0]) ? parts[0] : toLocalIso(new Date())
    const t = parts[1] && /^\d{1,2}:\d{2}/.test(parts[1]) ? parts[1].slice(0, 5) : '09:30'
    return [d, t]
  }, [value])

  const [draftDate, setDraftDate] = useState(datePart)
  const [draftTime, setDraftTime] = useState(timePart)

  useEffect(() => {
    setDraftDate(datePart)
    setDraftTime(timePart)
  }, [datePart, timePart])

  useBackHandler(open, () => {
    setOpen(false)
    return true
  }, 280)

  useEffect(() => {
    if (!open || isPhone) return
    const onDocDown = (e: MouseEvent) => {
      if (hostRef.current && !hostRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDocDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDocDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, isPhone])

  const commit = (d: string, t: string) => {
    onChange?.(`${d}T${t}`)
  }

  const content = (
    <div className="vl-dtp-panel">
      <div className="vl-dtp-tabs">
        <button
          type="button"
          className={`vl-dtp-tab${tab === 'date' ? ' is-active' : ''}`}
          onClick={() => setTab('date')}
        >
          <VlIcon name="calendar" size={13} />
          <span>{draftDate}</span>
        </button>
        <button
          type="button"
          className={`vl-dtp-tab${tab === 'time' ? ' is-active' : ''}`}
          onClick={() => setTab('time')}
        >
          <VlIcon name="clock" size={13} />
          <span>{draftTime}</span>
        </button>
      </div>

      {tab === 'date' ? (
        <VlCalendar
          value={draftDate}
          tone={tone}
          onChange={(d) => {
            setDraftDate(d)
            commit(d, draftTime)
            setTab('time')
          }}
        />
      ) : (
        <VlTimePicker
          inline
          value={draftTime}
          format={format}
          tone={tone}
          onChange={(t) => {
            setDraftTime(t)
            commit(draftDate, t)
          }}
        />
      )}

      <div className="vl-dtp-foot">
        <VlButton
          size="xs"
          variant="ghost"
          onClick={() => {
            const now = new Date()
            const d = toLocalIso(now)
            const t = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`
            setDraftDate(d)
            setDraftTime(t)
            commit(d, t)
          }}
        >
          {messages.common.now}
        </VlButton>
        <VlButton
          size="xs"
          variant="primary"
          onClick={() => {
            commit(draftDate, draftTime)
            setOpen(false)
          }}
        >
          {messages.common.confirm}
        </VlButton>
      </div>
    </div>
  )

  return (
    <div ref={hostRef} className={`vl-picker-host ${className}`.trim()}>
      {label && <div className="vl-field-label">{label}</div>}
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        className={`vl-select-trigger${!value ? ' is-placeholder' : ''}`}
        onClick={() => !disabled && setOpen((v) => !v)}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <VlIcon name="calendar" size={14} style={{ color: 'var(--text-muted)' }} />
          <span style={{ fontFamily: value ? 'var(--font-mono)' : undefined }}>
            {value ? value.replace('T', ' ') : placeholder ?? messages.dateTimePicker.placeholder}
          </span>
        </span>
        <VlIcon name={open ? 'chevron-up' : 'chevron-down'} size={14} />
      </button>
      {hint && <div className="vl-field-hint">{hint}</div>}

      {open &&
        (isPhone ? (
          <div className="vl-overlay-backdrop" onClick={() => setOpen(false)}>
            <div className="vl-picker-dialog" onClick={(e) => e.stopPropagation()}>
              {content}
            </div>
          </div>
        ) : (
          <div className="vl-picker-popover">{content}</div>
        ))}
    </div>
  )
}
