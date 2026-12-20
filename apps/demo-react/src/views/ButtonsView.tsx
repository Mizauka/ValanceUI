import './ButtonsView.css'
import { useMemo, useState } from 'react'
import {
  VlBadge,
  VlButton,
  VlCard,
  VlIconButton,
  VlSegmentedControl,
  VlStepper,
  VlTag,
  useToast,
  type SegmentOption,
} from '@mizauka/valance-ui/react'
import { useDemoI18n } from '../i18n'

const DEFAULT_TAGS = ['React 19', 'Flat Geometric', 'No Shadow', 'Dock-to-Sheet', 'Push Drawer']

export default function ButtonsView() {
  const { t } = useDemoI18n()
  const toast = useToast()

  const [activeIconBtn, setActiveIconBtn] = useState(true)
  const [stepperSize, setStepperSize] = useState(18)
  const [stepperRatio, setStepperRatio] = useState(1.95)
  const [segSlide, setSegSlide] = useState<'tree' | 'tiles' | 'list'>('tree')
  const [segMorph, setSegMorph] = useState<'system' | 'light' | 'dark'>('light')
  const [tags, setTags] = useState<string[]>(DEFAULT_TAGS)

  const slideOpts = useMemo<SegmentOption<'tree' | 'tiles' | 'list'>[]>(
    () => [
      { value: 'tree', label: t.buttons.slideOpts.tree, icon: 'tree' },
      { value: 'tiles', label: t.buttons.slideOpts.tiles, icon: 'tiles' },
      { value: 'list', label: t.buttons.slideOpts.list, icon: 'list' },
    ],
    [t],
  )

  const morphOpts = useMemo<SegmentOption<'system' | 'light' | 'dark'>[]>(
    () => [
      { value: 'system', label: t.buttons.morphOpts.system },
      { value: 'light', label: t.buttons.morphOpts.light },
      { value: 'dark', label: t.buttons.morphOpts.dark },
    ],
    [t],
  )

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((item) => item !== tag))
  }

  return (
    <div className="v-buttons">
      <VlCard
        title={t.buttons.matrixTitle}
        subtitle={t.buttons.matrixSubtitle}
        accentSide="left"
        accentTone="primary"
      >
        <div className="btn-matrix">
          <div className="btn-row">
            <span className="row-tag">{t.buttons.variantsTag}</span>
            <VlButton variant="primary" icon="plus" onClick={() => toast.info(t.buttons.primaryToast)}>
              {t.buttons.primary}
            </VlButton>
            <VlButton
              variant="secondary"
              icon="sparkles"
              onClick={() => toast.success(t.buttons.secondaryToast)}
            >
              {t.buttons.secondary}
            </VlButton>
            <VlButton variant="neutral">{t.buttons.neutral}</VlButton>
            <VlButton variant="outline">{t.buttons.outline}</VlButton>
            <VlButton variant="ghost">{t.buttons.ghost}</VlButton>
            <VlButton variant="danger" icon="trash" onClick={() => toast.error(t.buttons.dangerToast)}>
              {t.buttons.danger}
            </VlButton>
          </div>

          <div className="btn-row">
            <span className="row-tag">{t.buttons.shapesTag}</span>
            <VlButton variant="primary" shape="morph">
              {t.buttons.morphBtn}
            </VlButton>
            <VlButton variant="primary" shape="rect">
              {t.buttons.rectBtn}
            </VlButton>
            <VlButton variant="primary" shape="pill">
              {t.buttons.pillBtn}
            </VlButton>
            <VlButton
              variant="secondary"
              shape="circle"
              icon="plus"
              title={t.buttons.circleBtnTitle}
            />
          </div>

          <div className="btn-row">
            <span className="row-tag">{t.buttons.sizeStateTag}</span>
            <VlButton variant="primary" size="xs">
              XS
            </VlButton>
            <VlButton variant="primary" size="sm">
              SM
            </VlButton>
            <VlButton variant="primary" size="md">
              MD
            </VlButton>
            <VlButton variant="primary" size="lg">
              {t.buttons.lgBtn}
            </VlButton>
            <VlButton variant="secondary" loading>
              {t.buttons.loadingBtn}
            </VlButton>
            <VlButton variant="neutral" disabled>
              {t.buttons.disabledBtn}
            </VlButton>
          </div>
        </div>
      </VlCard>

      <div className="two-col">
        <VlCard title={t.buttons.iconBtnCardTitle} accentSide="left" accentTone="secondary">
          <div className="btn-row">
            <VlIconButton
              icon="panel-left"
              tone="primary"
              active={activeIconBtn}
              title={t.buttons.iconBtnToggleTitle}
              onClick={() => setActiveIconBtn((v) => !v)}
            />
            <VlIconButton
              icon="panel-right"
              tone="secondary"
              active
              title={t.buttons.iconBtnSecondaryTitle}
            />
            <VlIconButton
              icon="trash"
              tone="danger"
              morphOnHover
              title={t.buttons.iconBtnDangerTitle}
            />
            <VlIconButton
              icon="settings"
              tone="primary"
              morphOnHover
              title={t.buttons.iconBtnPrimaryTitle}
            />
            <VlIconButton
              icon="sun"
              tone="neutral"
              size="lg"
              morphOnHover
              title={t.buttons.iconBtnLargeTitle}
            />
            <VlIconButton
              icon="close"
              tone="danger"
              size="xs"
              morphOnHover
              title={t.buttons.iconBtnXsTitle}
            />
          </div>
        </VlCard>

        <VlCard title={t.buttons.stepperCardTitle} accentSide="left" accentTone="primary">
          <div className="steppers-stack">
            <VlStepper
              value={stepperSize}
              onChange={setStepperSize}
              min={14}
              max={26}
              step={1}
              precision={0}
              label={t.buttons.fontSizeLabel}
              hint={`${stepperSize} px`}
              decrementLabel="A-"
              incrementLabel="A+"
            />
            <VlStepper
              value={stepperRatio}
              onChange={setStepperRatio}
              min={1.5}
              max={2.4}
              step={0.1}
              precision={2}
              label={t.buttons.lineHeightLabel}
              showValue
              unit="x"
            />
          </div>
        </VlCard>
      </div>

      <VlCard title={t.buttons.segmentedCardTitle} accentSide="top" accentTone="secondary">
        <div className="seg-demos">
          <div className="seg-block">
            <span className="row-tag">{t.buttons.slidingTag}</span>
            <VlSegmentedControl
              value={segSlide}
              onChange={setSegSlide}
              options={slideOpts}
              surface="activity"
            />
          </div>
          <div className="seg-block">
            <span className="row-tag">{t.buttons.morphGridTag}</span>
            <VlSegmentedControl
              value={segMorph}
              onChange={setSegMorph}
              options={morphOpts}
              variant="morph-grid"
              columns={3}
            />
          </div>
        </div>
      </VlCard>

      <VlCard title={t.buttons.badgeTagCardTitle} surface="surface">
        <div className="btn-row">
          <VlBadge tone="primary" variant="solid">
            SOLID PRIMARY
          </VlBadge>
          <VlBadge tone="secondary" variant="solid">
            SOLID SECONDARY
          </VlBadge>
          <VlBadge tone="primary" dot>
            {t.buttons.badges.inProgress}
          </VlBadge>
          <VlBadge tone="success" dot>
            {t.buttons.badges.verified}
          </VlBadge>
          <VlBadge tone="warning" dot>
            {t.buttons.badges.pending}
          </VlBadge>
          <VlBadge tone="danger" dot>
            {t.buttons.badges.error}
          </VlBadge>
          <VlBadge tone="info" dot>
            {t.buttons.badges.info}
          </VlBadge>
        </div>

        <div className="btn-row" style={{ marginTop: 12 }}>
          {tags.map((tagItem) => (
            <VlTag
              key={tagItem}
              clickable
              closable
              tone="secondary"
              onClose={() => removeTag(tagItem)}
            >
              # {tagItem}
            </VlTag>
          ))}
          {tags.length < 5 && (
            <VlButton
              size="xs"
              variant="ghost"
              icon="refresh"
              onClick={() => setTags(DEFAULT_TAGS)}
            >
              {t.buttons.restoreTags}
            </VlButton>
          )}
        </div>
      </VlCard>
    </div>
  )
}
