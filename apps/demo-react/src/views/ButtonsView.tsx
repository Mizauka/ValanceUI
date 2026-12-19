import { useState } from 'react'
import {
  VlBadge,
  VlButton,
  VlCard,
  VlFieldLabel,
  VlIconButton,
  VlSegmentedControl,
  VlStepper,
  VlTag,
  useToast,
  type SegmentOption,
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from '../i18n'

export function ButtonsView() {
  const { t } = useDemoI18n()
  const toast = useToast()

  const [iconActive, setIconActive] = useState(true)
  const [fontSize, setFontSize] = useState(14)
  const [lineHeight, setLineHeight] = useState(1.6)
  const [slideMode, setSlideMode] = useState<'tree' | 'tiles' | 'list'>('tree')
  const [morphMode, setMorphMode] = useState<'system' | 'light' | 'dark'>('system')
  const [tags, setTags] = useState<string[]>(['Valance UI', 'React 19', 'Zero Shadow', 'M3E'])

  const slideOpts: SegmentOption<'tree' | 'tiles' | 'list'>[] = [
    { value: 'tree', label: t.buttons.slideOpts.tree, icon: 'files' },
    { value: 'tiles', label: t.buttons.slideOpts.tiles, icon: 'grid' },
    { value: 'list', label: t.buttons.slideOpts.list, icon: 'menu' },
  ]

  const morphOpts: SegmentOption<'system' | 'light' | 'dark'>[] = [
    { value: 'system', label: t.buttons.morphOpts.system, icon: 'monitor' },
    { value: 'light', label: t.buttons.morphOpts.light, icon: 'sun' },
    { value: 'dark', label: t.buttons.morphOpts.dark, icon: 'moon' },
  ]

  return (
    <div className="demo-view">
      <VlCard className="demo-col" style={{ gap: 14 }}>
        <div className="demo-section-title" style={{ marginBottom: 0 }}>
          <span>{t.buttons.matrixTitle}</span>
          <VlBadge tone="primary">{t.buttons.matrixSubtitle}</VlBadge>
        </div>

        <div>
          <VlFieldLabel label={t.buttons.variantsTag} />
          <div className="demo-row">
            <VlButton variant="primary" icon="check" onClick={() => toast.success(t.buttons.primaryToast)}>
              {t.buttons.primary}
            </VlButton>
            <VlButton variant="primary-soft" icon="sparkles">
              Primary Soft
            </VlButton>
            <VlButton variant="secondary" icon="sliders" onClick={() => toast.info(t.buttons.secondaryToast)}>
              {t.buttons.secondary}
            </VlButton>
            <VlButton variant="neutral">{t.buttons.neutral}</VlButton>
            <VlButton variant="outline">{t.buttons.outline}</VlButton>
            <VlButton variant="ghost">{t.buttons.ghost}</VlButton>
            <VlButton variant="danger" icon="trash" onClick={() => toast.error(t.buttons.dangerToast)}>
              {t.buttons.danger}
            </VlButton>
          </div>
        </div>

        <div>
          <VlFieldLabel label={t.buttons.shapesTag} />
          <div className="demo-row">
            <VlButton variant="primary" shape="morph">
              {t.buttons.morphBtn}
            </VlButton>
            <VlButton variant="neutral" shape="rect">
              {t.buttons.rectBtn}
            </VlButton>
            <VlButton variant="secondary" shape="pill">
              {t.buttons.pillBtn}
            </VlButton>
            <VlButton variant="primary" shape="circle" icon="plus" title={t.buttons.circleBtnTitle} />
          </div>
        </div>

        <div>
          <VlFieldLabel label={t.buttons.sizeStateTag} />
          <div className="demo-row">
            <VlButton size="xs" variant="neutral">XS</VlButton>
            <VlButton size="sm" variant="neutral">SM</VlButton>
            <VlButton size="md" variant="neutral">MD</VlButton>
            <VlButton size="lg" variant="primary">{t.buttons.lgBtn}</VlButton>
            <VlButton variant="primary" loading>{t.buttons.loadingBtn}</VlButton>
            <VlButton variant="neutral" disabled>{t.buttons.disabledBtn}</VlButton>
          </div>
        </div>
      </VlCard>

      <div className="demo-grid-2">
        <VlCard>
          <div className="demo-section-title">{t.buttons.iconBtnCardTitle}</div>
          <div className="demo-row">
            <VlIconButton
              icon="star"
              variant="neutral"
              shape="morph"
              active={iconActive}
              title={t.buttons.iconBtnToggleTitle}
              onClick={() => setIconActive((v) => !v)}
            />
            <VlIconButton icon="sliders" variant="outline" title={t.buttons.iconBtnSecondaryTitle} />
            <VlIconButton icon="trash" variant="danger" title={t.buttons.iconBtnDangerTitle} />
            <VlIconButton icon="plus" variant="primary" title={t.buttons.iconBtnPrimaryTitle} />
            <VlIconButton icon="search" variant="primary-soft" size="lg" title={t.buttons.iconBtnLargeTitle} />
            <VlIconButton icon="close" variant="ghost" size="xs" title={t.buttons.iconBtnXsTitle} />
          </div>
        </VlCard>

        <VlCard>
          <div className="demo-section-title">{t.buttons.stepperCardTitle}</div>
          <div className="demo-row" style={{ gap: 20 }}>
            <div>
              <VlFieldLabel label={t.buttons.fontSizeLabel} />
              <VlStepper value={fontSize} min={10} max={24} step={1} unit="px" onChange={setFontSize} />
            </div>
            <div>
              <VlFieldLabel label={t.buttons.lineHeightLabel} />
              <VlStepper value={lineHeight} min={1.2} max={2.4} step={0.1} onChange={setLineHeight} />
            </div>
          </div>
        </VlCard>
      </div>

      <VlCard className="demo-col" style={{ gap: 14 }}>
        <div className="demo-section-title" style={{ marginBottom: 0 }}>
          {t.buttons.segmentedCardTitle}
        </div>
        <div>
          <VlFieldLabel label={t.buttons.slidingTag} />
          <VlSegmentedControl value={slideMode} options={slideOpts} onChange={setSlideMode} />
        </div>
        <div>
          <VlFieldLabel label={t.buttons.morphGridTag} />
          <VlSegmentedControl
            variant="morph-grid"
            columns={3}
            value={morphMode}
            options={morphOpts}
            onChange={setMorphMode}
          />
        </div>
      </VlCard>

      <VlCard className="demo-col" style={{ gap: 12 }}>
        <div className="demo-section-title" style={{ marginBottom: 0 }}>
          {t.buttons.badgeTagCardTitle}
        </div>
        <div className="demo-row">
          <VlBadge tone="primary" dot>{t.buttons.badges.inProgress}</VlBadge>
          <VlBadge tone="success" dot>{t.buttons.badges.verified}</VlBadge>
          <VlBadge tone="warning">{t.buttons.badges.pending}</VlBadge>
          <VlBadge tone="danger">{t.buttons.badges.error}</VlBadge>
          <VlBadge tone="info">{t.buttons.badges.info}</VlBadge>
        </div>
        <div className="demo-row">
          {tags.map((tag) => (
            <VlTag
              key={tag}
              tone="primary"
              closable
              onClose={() => setTags((prev) => prev.filter((x) => x !== tag))}
            >
              {tag}
            </VlTag>
          ))}
          {tags.length < 4 && (
            <VlButton
              size="xs"
              variant="outline"
              onClick={() => setTags(['Valance UI', 'React 19', 'Zero Shadow', 'M3E'])}
            >
              {t.buttons.restoreTags}
            </VlButton>
          )}
        </div>
      </VlCard>
    </div>
  )
}
