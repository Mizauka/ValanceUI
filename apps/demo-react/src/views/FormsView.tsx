import './FormsView.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  VlButton,
  VlCalendar,
  VlCard,
  VlCheckbox,
  VlDatePicker,
  VlDateTimePicker,
  VlFileDropzone,
  VlInput,
  VlRadioGroup,
  VlSelect,
  VlSlider,
  VlSwitch,
  VlTagInput,
  VlTextarea,
  VlTimePicker,
  useToast,
  type RadioOption,
  type SelectOption,
} from '@mizauka/valance-ui/react'
import { useDemoI18n } from '../i18n'

export default function FormsView() {
  const { t } = useDemoI18n()
  const toast = useToast()

  const [name, setName] = useState('Valence Workbench')
  const [search, setSearch] = useState('')
  const [errorInput, setErrorInput] = useState('')
  const [bio, setBio] = useState(t.forms.defaultBio)
  const [routeMethod, setRouteMethod] = useState('im')
  const [modelMethod, setModelMethod] = useState('two_compartment')
  const [pickedDate, setPickedDate] = useState('2026-11-26')
  const [pickedTime, setPickedTime] = useState('14:35')
  const [inlineClock24, setInlineClock24] = useState('20:45')
  const [inlineClock12, setInlineClock12] = useState('09:15')
  const [pickedDateTime, setPickedDateTime] = useState('2026-11-26T20:45')
  const [formTags, setFormTags] = useState<string[]>(() => [...t.forms.defaultTags])

  const prevDefaultBioRef = useRef(t.forms.defaultBio)
  const prevDefaultTagsRef = useRef(t.forms.defaultTags)

  useEffect(() => {
    const prev = prevDefaultBioRef.current
    const next = t.forms.defaultBio
    if (prev !== next) {
      setBio((cur) => (cur === prev ? next : cur))
      prevDefaultBioRef.current = next
    }
  }, [t.forms.defaultBio])

  useEffect(() => {
    const prev = prevDefaultTagsRef.current
    const next = t.forms.defaultTags
    if (prev !== next) {
      setFormTags((cur) =>
        cur.length === prev.length && cur.every((v, i) => v === prev[i]) ? [...next] : cur,
      )
      prevDefaultTagsRef.current = next
    }
  }, [t.forms.defaultTags])

  const [switchA, setSwitchA] = useState(true)
  const [switchB, setSwitchB] = useState(false)
  const [checkA, setCheckA] = useState(true)
  const [checkB, setCheckB] = useState(false)
  const [checkIndet, setCheckIndet] = useState(true)
  const [radioVal, setRadioVal] = useState<'ou' | 'ratio'>('ou')
  const [weightSlider, setWeightSlider] = useState(62)
  const [ratioSlider, setRatioSlider] = useState(40)

  const routeOptions = useMemo<SelectOption[]>(
    () => [
      {
        value: 'oral',
        label: t.forms.routes.oral.label,
        description: t.forms.routes.oral.description,
        icon: 'pill',
        badge: t.forms.routes.oral.badge,
      },
      {
        value: 'sublingual',
        label: t.forms.routes.sublingual.label,
        description: t.forms.routes.sublingual.description,
        icon: 'sparkles',
        badge: t.forms.routes.sublingual.badge,
      },
      {
        value: 'im',
        label: t.forms.routes.im.label,
        description: t.forms.routes.im.description,
        icon: 'curve',
        badge: t.forms.routes.im.badge,
      },
      {
        value: 'gel',
        label: t.forms.routes.gel.label,
        description: t.forms.routes.gel.description,
        icon: 'flask',
      },
    ],
    [t],
  )

  const modelOptions = useMemo<SelectOption[]>(
    () => [
      { value: 'one_compartment', label: t.forms.models.one_compartment.label, badge: '1C' },
      { value: 'two_compartment', label: t.forms.models.two_compartment.label, badge: '2C' },
      { value: 'three_compartment', label: t.forms.models.three_compartment.label, badge: '3C' },
      { value: 'ou_kalman', label: t.forms.models.ou_kalman.label, badge: 'ML' },
    ],
    [t],
  )

  const radioOptions = useMemo<RadioOption<'ou' | 'ratio'>[]>(
    () => [
      {
        value: 'ou',
        label: t.forms.radios.ou.label,
        description: t.forms.radios.ou.description,
      },
      {
        value: 'ratio',
        label: t.forms.radios.linear.label,
        description: t.forms.radios.linear.description,
      },
    ],
    [t],
  )

  const submitForm = () => {
    if (!name.trim()) {
      toast.error(t.forms.toasts.emptyName)
      return
    }
    toast.success(t.forms.toasts.submitted(name, pickedDate, pickedTime))
  }

  return (
    <div className="v-forms">
      <div className="two-col">
        {/* Self-Drawn Text Inputs & Custom Select */}
        <VlCard
          title={t.forms.card1Title}
          subtitle={t.forms.card1Subtitle}
          accentSide="left"
          accentTone="primary"
        >
          <div className="form-stack">
            <VlInput
              value={name}
              onChange={setName}
              label={t.forms.rectInputLabel}
              placeholder={t.forms.rectInputPlaceholder}
              clearable
              hint={t.forms.rectInputHint}
            />

            <VlInput
              value={search}
              onChange={setSearch}
              shape="pill"
              prefixIcon="search"
              label={t.forms.pillSearchLabel}
              placeholder={t.forms.pillSearchPlaceholder}
              clearable
            />

            <VlSelect
              value={routeMethod}
              onChange={setRouteMethod}
              label={t.forms.selectRouteLabel}
              options={routeOptions}
            />

            <VlSelect
              value={modelMethod}
              onChange={setModelMethod}
              searchable
              label={t.forms.searchableSelectLabel}
              options={modelOptions}
            />

            <VlTagInput
              value={formTags}
              onChange={setFormTags}
              label={t.forms.tagInputLabel}
              hint={t.forms.tagInputHint}
            />

            <VlInput
              value={errorInput}
              onChange={setErrorInput}
              label={t.forms.errorInputLabel}
              placeholder={t.forms.errorInputPlaceholder}
              error={errorInput.trim() ? '' : t.forms.errorInputMessage}
            />

            <VlTextarea
              value={bio}
              onChange={setBio}
              label={t.forms.textareaLabel}
              maxLength={120}
              showCount
              rows={3}
            />
          </div>
        </VlCard>

        {/* Switch / Checkbox / Radio / File Dropzone */}
        <VlCard title={t.forms.card2Title} accentSide="left" accentTone="secondary">
          <div className="form-stack">
            <VlSwitch
              checked={switchA}
              onChange={setSwitchA}
              label={t.forms.switch1Label}
              description={t.forms.switch1Desc}
            />
            <VlSwitch
              checked={switchB}
              onChange={setSwitchB}
              tone="secondary"
              label={t.forms.switch2Label}
              description={t.forms.switch2Desc}
            />

            <div className="divider-line" />

            <VlCheckbox checked={checkA} onChange={setCheckA} label={t.forms.checkRegex} />
            <VlCheckbox
              checked={checkB}
              onChange={setCheckB}
              tone="secondary"
              label={t.forms.checkAutoCollapse}
            />
            <VlCheckbox
              checked={checkIndet}
              onChange={setCheckIndet}
              indeterminate
              label={t.forms.checkIndet}
            />

            <div className="divider-line" />

            <VlRadioGroup
              value={radioVal}
              onChange={setRadioVal}
              variant="card"
              options={radioOptions}
            />

            <VlSlider
              value={weightSlider}
              onChange={setWeightSlider}
              min={35}
              max={120}
              label={t.forms.weightLabel}
              unit=" kg"
            />
            <VlSlider
              value={ratioSlider}
              onChange={setRatioSlider}
              min={20}
              max={65}
              tone="secondary"
              label={t.forms.splitLabel}
              unit="%"
            />

            <VlFileDropzone
              title={t.forms.dropTitle}
              subtitle={t.forms.dropSubtitle}
              onSelect={(files) => toast.info(t.forms.toasts.filesSelected(files.length))}
            />

            <VlButton variant="primary" icon="check" block onClick={submitForm}>
              {t.forms.submitBtn}
            </VlButton>
          </div>
        </VlCard>
      </div>

      {/* Custom Drawn Calendar + Analog Clock Time Picker Showcase */}
      <VlCard
        title={t.forms.card3Title}
        subtitle={t.forms.card3Subtitle}
        accentSide="top"
        accentTone="primary"
      >
        <div className="pickers-top-bar">
          <VlDatePicker
            value={pickedDate}
            onChange={setPickedDate}
            label={t.forms.datePickerLabel}
            clearable
          />
          <VlTimePicker
            value={pickedTime}
            onChange={setPickedTime}
            label={t.forms.timePickerLabel}
          />
          <VlDateTimePicker
            value={pickedDateTime}
            onChange={setPickedDateTime}
            label={t.forms.dateTimePickerLabel}
          />
        </div>

        <div className="inline-pickers-grid">
          <div className="picker-panel shape-rect">
            <div className="picker-panel-head">
              <strong>{t.forms.inlineCalendarTitle}</strong>
              <code>{pickedDate}</code>
            </div>
            <VlCalendar value={pickedDate} onChange={setPickedDate} />
          </div>

          <div className="picker-panel shape-rect">
            <div className="picker-panel-head">
              <strong>{t.forms.dial24Title}</strong>
              <code>{inlineClock24}</code>
            </div>
            <VlTimePicker
              value={inlineClock24}
              onChange={setInlineClock24}
              inline
              format="24h"
              tone="primary"
            />
          </div>

          <div className="picker-panel shape-rect">
            <div className="picker-panel-head">
              <strong>{t.forms.dial12Title}</strong>
              <code>{inlineClock12}</code>
            </div>
            <VlTimePicker
              value={inlineClock12}
              onChange={setInlineClock12}
              inline
              format="12h"
              tone="secondary"
            />
          </div>
        </div>
      </VlCard>
    </div>
  )
}
