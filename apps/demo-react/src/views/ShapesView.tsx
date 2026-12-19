import './ShapesView.css'
import { useMemo, useState } from 'react'
import {
  M3_EXPRESSIVE_SHAPES,
  VlAvatar,
  VlBadge,
  VlButton,
  VlCard,
  VlIcon,
  VlSegmentedControl,
  VlShape,
  VlSlider,
  getLocalizedShapeLabel,
  type M3ShapeCategory,
  type M3ShapeName,
  type SegmentOption,
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from '../i18n'

const AUTO_CYCLE_SHAPES: M3ShapeName[] = [
  'circle',
  'clover-4',
  'sunny',
  'flower',
  'cookie-9',
  'heart',
  'puffy',
]

export default function ShapesView() {
  const { t } = useDemoI18n()

  const [categoryFilter, setCategoryFilter] = useState<'all' | M3ShapeCategory>('all')
  const [previewTone, setPreviewTone] = useState<'primary' | 'secondary' | 'neutral'>('primary')
  const [previewVariant, setPreviewVariant] = useState<'solid' | 'soft' | 'outline'>('solid')
  const [selectedShape, setSelectedShape] = useState<M3ShapeName>('clover-4')
  const [morphActive, setMorphActive] = useState(false)
  const [morphToShape, setMorphToShape] = useState<M3ShapeName>('flower')
  const [morphManualRatio, setMorphManualRatio] = useState(35)
  const [autoCycleEnabled, setAutoCycleEnabled] = useState(true)

  const categoryOptions = useMemo<SegmentOption<'all' | M3ShapeCategory>[]>(
    () => [
      { value: 'all', label: t.shapes.categories.all },
      { value: 'basic', label: t.shapes.categories.basic },
      { value: 'polygon', label: t.shapes.categories.polygon },
      { value: 'scalloped', label: t.shapes.categories.scalloped },
      { value: 'organic', label: t.shapes.categories.organic },
      { value: 'expressive', label: t.shapes.categories.expressive },
    ],
    [t],
  )

  const variantOptions = useMemo<SegmentOption<'solid' | 'soft' | 'outline'>[]>(
    () => [
      { value: 'solid', label: t.shapes.variants.solid },
      { value: 'soft', label: t.shapes.variants.soft },
      { value: 'outline', label: t.shapes.variants.outline },
    ],
    [t],
  )

  const toneOptions = useMemo<SegmentOption<'primary' | 'secondary' | 'neutral'>[]>(
    () => [
      { value: 'primary', label: t.shapes.tones.primary },
      { value: 'secondary', label: t.shapes.tones.secondary },
      { value: 'neutral', label: t.shapes.tones.neutral },
    ],
    [t],
  )

  const filteredShapes = useMemo(
    () =>
      categoryFilter === 'all'
        ? M3_EXPRESSIVE_SHAPES
        : M3_EXPRESSIVE_SHAPES.filter((s) => s.category === categoryFilter),
    [categoryFilter],
  )

  const activeMeta = useMemo(
    () => M3_EXPRESSIVE_SHAPES.find((s) => s.id === selectedShape) ?? M3_EXPRESSIVE_SHAPES[0]!,
    [selectedShape],
  )

  const activeLocalized = getLocalizedShapeLabel(activeMeta.id)

  return (
    <div className="v-shapes">
      <VlCard
        title={t.shapes.cardTitle}
        subtitle={t.shapes.cardSubtitle}
        accentSide="left"
        accentTone="primary"
        extra={
          <VlBadge tone="secondary" size="xs">
            35 M3E SHAPES
          </VlBadge>
        }
      >
        <div className="controls-bar">
          <VlSegmentedControl
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={categoryOptions}
            size="sm"
            surface="activity"
          />
          <div className="controls-right">
            <VlSegmentedControl
              value={previewVariant}
              onChange={setPreviewVariant}
              options={variantOptions}
              size="sm"
            />
            <VlSegmentedControl
              value={previewTone}
              onChange={setPreviewTone}
              options={toneOptions}
              size="sm"
            />
          </div>
        </div>

        {/* Interactive Inspector */}
        <div className="inspector-band shape-rect">
          <VlShape
            shape={selectedShape}
            hoverShape="sunny"
            active={morphActive}
            activeShape="flower"
            tone={previewTone}
            variant={previewVariant}
            size={92}
            interactive
            onClick={() => setMorphActive((v) => !v)}
          >
            <VlIcon name="sparkles" size={24} />
          </VlShape>

          <div className="inspector-meta">
            <div className="inspector-title">
              <strong>{activeMeta.label}</strong>
              {activeLocalized !== activeMeta.label && (
                <span className="zh-sub">{activeLocalized}</span>
              )}
              <VlBadge tone="primary" size="xs">
                {activeMeta.category}
              </VlBadge>
            </div>
            <p className="inspector-desc">{t.shapes.inspectorDesc(activeMeta.id)}</p>
          </div>

          <div className="inspector-avatars">
            <VlAvatar name="VU" size="lg" m3Shape={selectedShape} tone="primary" />
            <VlAvatar name="M3" size="lg" m3Shape="cookie-6" tone="secondary" />
            <VlAvatar name="EX" size="lg" m3Shape="heart" tone="primary" />
          </div>
        </div>

        {/* Continuous M3E Vertex Morphing Lab */}
        <div className="morph-lab shape-rect">
          <div className="morph-lab-preview">
            <VlShape
              shape={selectedShape}
              morphTo={morphToShape}
              morphProgress={morphManualRatio / 100}
              tone={previewTone}
              variant={previewVariant}
              size={84}
            />
            <VlShape
              shape="circle"
              autoMorph={autoCycleEnabled ? AUTO_CYCLE_SHAPES : undefined}
              cycleInterval={950}
              morphDuration={520}
              tone="secondary"
              variant="solid"
              size={84}
            >
              <VlIcon name="refresh" size={20} />
            </VlShape>
          </div>

          <div className="morph-lab-controls">
            <div className="inspector-title">
              <strong>{t.shapes.morphEngineTitle}</strong>
              <VlBadge tone="secondary" size="xs">
                {selectedShape} → {morphToShape}
              </VlBadge>
            </div>
            <p className="inspector-desc">{t.shapes.morphEngineDesc}</p>
            <VlSlider
              value={morphManualRatio}
              onChange={setMorphManualRatio}
              min={0}
              max={100}
              label={t.shapes.morphRatioLabel}
              unit="%"
            />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              <VlButton
                size="xs"
                variant="outline"
                shape="pill"
                onClick={() => setMorphToShape('flower')}
              >
                {t.shapes.targets.flower}
              </VlButton>
              <VlButton
                size="xs"
                variant="outline"
                shape="pill"
                onClick={() => setMorphToShape('heart')}
              >
                {t.shapes.targets.heart}
              </VlButton>
              <VlButton
                size="xs"
                variant="outline"
                shape="pill"
                onClick={() => setMorphToShape('sunny')}
              >
                {t.shapes.targets.sunny}
              </VlButton>
              <VlButton
                size="xs"
                variant="outline"
                shape="pill"
                onClick={() => setMorphToShape('burst')}
              >
                {t.shapes.targets.burst}
              </VlButton>
              <VlButton
                size="xs"
                variant="secondary"
                shape="pill"
                onClick={() => setAutoCycleEnabled((v) => !v)}
              >
                {autoCycleEnabled ? t.shapes.autoCyclePause : t.shapes.autoCycleStart}
              </VlButton>
            </div>
          </div>
        </div>

        {/* Complete 7x5 M3 Expressive Shape Grid */}
        <div className="m3-grid">
          {filteredShapes.map((item) => {
            const loc = getLocalizedShapeLabel(item.id)
            return (
              <button
                key={item.id}
                type="button"
                className={`m3-cell shape-rect${selectedShape === item.id ? ' active' : ''}`}
                onClick={() => setSelectedShape(item.id)}
              >
                <VlShape
                  shape={item.id}
                  tone={selectedShape === item.id ? 'secondary' : previewTone}
                  variant={previewVariant}
                  size={48}
                />
                <span className="m3-name">{item.label}</span>
                <span className="m3-zh">{loc !== item.label ? loc : item.id}</span>
              </button>
            )
          })}
        </div>
      </VlCard>
    </div>
  )
}
