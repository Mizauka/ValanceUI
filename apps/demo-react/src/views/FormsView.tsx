import { useState } from 'react'
import {
  VlBadge,
  VlButton,
  VlCalendar,
  VlCard,
  VlCheckbox,
  VlDatePicker,
  VlDateTimePicker,
  VlFieldLabel,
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
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from '../i18n'

export function FormsView() {
  const { t } = useDemoI18n()
  const toast = useToast()

  const [name, setName] = useState('Estradiol Valerate')
  const [search, setSearch] = useState('')
  const [route, setRoute] = useState('im')
  const [model, setModel] = useState('two_compartment')
  const [tags, setTags] = useState<string[]>(t.forms.defaultTags)
  const [bio, setBio] = useState(t.forms.defaultBio)

  const [sw1, setSw1] = useState(true)
  const [sw2, setSw2] = useState(false)
  const [ck1, setCk1] = useState(true)
  const [ck2, setCk2] = useState(false)
  const [radio, setRadio] = useState('ou')
  const [weight, setWeight] = useState(58)
  const [split, setSplit] = useState(65)

  const [date, setDate] = useState('2026-12-20')
  const [time, setTime] = useState('09:30')
  const [time12, setTime12] = useState('21:15')
  const [dateTime, setDateTime] = useState('2026-12-20T09:30')

  const routeOptions: SelectOption[] = [
    { value: 'oral', label: t.forms.routes.oral.label, description: t.forms.routes.oral.description },
    { value: 'sublingual', label: t.forms.routes.sublingual.label, description: t.forms.routes.sublingual.description },
    { value: 'im', label: t.forms.routes.im.label, description: t.forms.routes.im.description },
    { value: 'gel', label: t.forms.routes.gel.label, description: t.forms.routes.gel.description },
  ]

  const modelOptions: SelectOption[] = [
    { value: 'one_compartment', label: t.forms.models.one_compartment.label },
    { value: 'two_compartment', label: t.forms.models.two_compartment.label },
    { value: 'three_compartment', label: t.forms.models.three_compartment.label },
    { value: 'ou_kalman', label: t.forms.models.ou_kalman.label },
  ]

  const radioOptions: RadioOption[] = [
    { value: 'ou', label: t.forms.radios.ou.label, description: t.forms.radios.ou.description },
    { value: 'linear', label: t.forms.radios.linear.label, description: t.forms.radios.linear.description },
  ]

  return (
    <div className="demo-view">
      <div className="demo-grid-2">
        <VlCard className="demo-col" style={{ gap: 12 }}>
          <div className="demo-section-title" style={{ marginBottom: 0 }}>
            <span>{t.forms.card1Title}</span>
            <VlBadge tone="secondary">{t.forms.card1Subtitle}</VlBadge>
          </div>

          <div>
            <VlFieldLabel label={t.forms.rectInputLabel} hint={t.forms.rectInputHint} />
            <VlInput
              value={name}
              onChange={setName}
              clearable
              placeholder={t.forms.rectInputPlaceholder}
            />
          </div>

          <div>
            <VlFieldLabel label={t.forms.pillSearchLabel} />
            <VlInput
              value={search}
              onChange={setSearch}
              shape="pill"
              prefixIcon="search"
              clearable
              placeholder={t.forms.pillSearchPlaceholder}
            />
          </div>

          <div>
            <VlFieldLabel label={t.forms.selectRouteLabel} />
            <VlSelect value={route} options={routeOptions} onChange={setRoute} />
          </div>

          <div>
            <VlFieldLabel label={t.forms.searchableSelectLabel} />
            <VlSelect value={model} options={modelOptions} searchable onChange={setModel} />
          </div>

          <div>
            <VlFieldLabel label={t.forms.tagInputLabel} hint={t.forms.tagInputHint} />
            <VlTagInput value={tags} onChange={setTags} />
          </div>

          <div>
            <VlFieldLabel label={t.forms.textareaLabel} />
            <VlTextarea value={bio} rows={3} onChange={setBio} />
          </div>
        </VlCard>

        <VlCard className="demo-col" style={{ gap: 14 }}>
          <div className="demo-section-title" style={{ marginBottom: 0 }}>
            {t.forms.card2Title}
          </div>

          <VlSwitch
            checked={sw1}
            onChange={setSw1}
            size="md"
            label={t.forms.switch1Label}
            description={t.forms.switch1Desc}
          />

          <VlSwitch
            checked={sw2}
            onChange={setSw2}
            size="sm"
            tone="secondary"
            label={t.forms.switch2Label}
            description={t.forms.switch2Desc}
          />

          <div className="demo-col" style={{ gap: 8 }}>
            <VlCheckbox checked={ck1} onChange={setCk1} label={t.forms.checkRegex} />
            <VlCheckbox checked={ck2} onChange={setCk2} label={t.forms.checkAutoCollapse} />
            <VlCheckbox checked={false} indeterminate label={t.forms.checkIndet} />
          </div>

          <VlRadioGroup
            value={radio}
            options={radioOptions}
            direction="vertical"
            onChange={setRadio}
          />

          <VlSlider
            label={t.forms.weightLabel}
            value={weight}
            min={35}
            max={120}
            unit=" kg"
            showValue
            onChange={setWeight}
          />

          <VlSlider
            label={t.forms.splitLabel}
            value={split}
            min={0}
            max={100}
            unit="%"
            tone="secondary"
            showValue
            onChange={setSplit}
          />

          <VlFileDropzone
            multiple
            label={t.forms.dropTitle}
            hint={t.forms.dropSubtitle}
            onFiles={(files) => toast.info(t.forms.toasts.filesSelected(files.length))}
          />

          <VlButton
            variant="primary"
            icon="check"
            block
            onClick={() => {
              if (!name.trim()) {
                toast.error(t.forms.toasts.emptyName)
                return
              }
              toast.success(t.forms.toasts.submitted(name.trim(), date, time))
            }}
          >
            {t.forms.submitBtn}
          </VlButton>
        </VlCard>
      </div>

      <VlCard className="demo-col" style={{ gap: 14 }}>
        <div className="demo-section-title" style={{ marginBottom: 0 }}>
          <span>{t.forms.card3Title}</span>
          <VlBadge tone="primary">{t.forms.card3Subtitle}</VlBadge>
        </div>

        <div className="demo-grid-3">
          <div>
            <VlFieldLabel label={t.forms.datePickerLabel} />
            <VlDatePicker value={date} onChange={setDate} clearable />
          </div>
          <div>
            <VlFieldLabel label={t.forms.timePickerLabel} />
            <VlTimePicker value={time} onChange={setTime} />
          </div>
          <div>
            <VlFieldLabel label={t.forms.dateTimePickerLabel} />
            <VlDateTimePicker value={dateTime} onChange={setDateTime} />
          </div>
        </div>

        <div className="demo-row" style={{ alignItems: 'flex-start', gap: 16 }}>
          <div>
            <VlFieldLabel label={t.forms.inlineCalendarTitle} />
            <VlCalendar value={date} onChange={setDate} />
          </div>
          <div>
            <VlFieldLabel label={t.forms.dial24Title} />
            <VlTimePicker inline format="24h" value={time} onChange={setTime} />
          </div>
          <div>
            <VlFieldLabel label={t.forms.dial12Title} />
            <VlTimePicker inline format="12h" tone="secondary" value={time12} onChange={setTime12} />
          </div>
        </div>
      </VlCard>
    </div>
  )
}
