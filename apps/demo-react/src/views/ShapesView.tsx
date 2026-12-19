import { useEffect, useMemo, useState } from 'react'
import {
  ALL_M3_SHAPES,
  VlBadge,
  VlButton,
  VlCard,
  VlSegmentedControl,
  VlShape,
  VlSlider,
  useLocale,
  type M3ShapeCategory,
  type M3ShapeName,
  type SegmentOption,
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from '../i18n'

type CatFilter = 'all' | M3ShapeCategory
type FillMode = 'solid' | 'soft' | 'outline'
type ToneMode = 'primary' | 'secondary' | 'neutral'

export function ShapesView() {
  const { t } = useDemoI18n()
  const { getLocalizedShapeName } = useLocale()

  const [cat, setCat] = useState<CatFilter>('all')
  const [variant, setVariant] = useState<FillMode>('soft')
  const [tone, setTone] = useState<ToneMode>('primary')
  const [selected, setSelected] = useState<M3ShapeName>('flower')
  const [morphTarget, setMorphTarget] = useState<M3ShapeName>('sunny')
  const [morphProgress, setMorphProgress] = useState(35)
  const [autoCycle, setAutoCycle] = useState(false)

  useEffect(() => {
    if (!autoCycle) return
    const cycle: M3ShapeName[] = ['flower', 'heart', 'sunny', 'burst', 'clover-8', 'gem']
    let idx = 0
    const id = window.setInterval(() => {
      idx = (idx + 1) % cycle.length
      setMorphTarget(cycle[idx]!)
    }, 1100)
    return () => window.clearInterval(id)
  }, [autoCycle])

  const filtered = useMemo(
    () => (cat === 'all' ? ALL_M3_SHAPES : ALL_M3_SHAPES.filter((s) => s.category === cat)),
    [cat],
  )

  const colorToken =
    tone === 'primary'
      ? variant === 'soft'
        ? 'var(--accent-primary-soft)'
        : 'var(--accent-primary)'
      : tone === 'secondary'
        ? variant === 'soft'
          ? 'var(--accent-secondary-soft)'
          : 'var(--accent-secondary)'
        : variant === 'soft'
          ? 'var(--bg-chip)'
          : 'var(--text-primary)'

  const strokeToken =
    variant === 'outline'
      ? tone === 'primary'
        ? 'var(--accent-primary)'
        : tone === 'secondary'
          ? 'var(--accent-secondary)'
          : 'var(--text-primary)'
      : 'none'

  const catOpts: SegmentOption<CatFilter>[] = [
    { value: 'all', label: t.shapes.categories.all },
    { value: 'basic', label: t.shapes.categories.basic },
    { value: 'polygon', label: t.shapes.categories.polygon },
    { value: 'scalloped', label: t.shapes.categories.scalloped },
    { value: 'organic', label: t.shapes.categories.organic },
    { value: 'expressive', label: t.shapes.categories.expressive },
  ]

  const varOpts: SegmentOption<FillMode>[] = [
    { value: 'solid', label: t.shapes.variants.solid },
    { value: 'soft', label: t.shapes.variants.soft },
    { value: 'outline', label: t.shapes.variants.outline },
  ]

  const toneOpts: SegmentOption<ToneMode>[] = [
    { value: 'primary', label: t.shapes.tones.primary },
    { value: 'secondary', label: t.shapes.tones.secondary },
    { value: 'neutral', label: t.shapes.tones.neutral },
  ]

  const morphTargets: Array<{ id: M3ShapeName; label: string }> = [
    { id: 'flower', label: t.shapes.targets.flower },
    { id: 'heart', label: t.shapes.targets.heart },
    { id: 'sunny', label: t.shapes.targets.sunny },
    { id: 'burst', label: t.shapes.targets.burst },
  ]

  return (
    <div className="demo-view">
      <VlCard>
        <div className="demo-section-title">
          <span>{t.shapes.morphEngineTitle}</span>
          <VlButton
            size="sm"
            variant={autoCycle ? 'primary' : 'outline'}
            onClick={() => setAutoCycle((v) => !v)}
          >
            {autoCycle ? t.shapes.autoCyclePause : t.shapes.autoCycleStart}
          </VlButton>
        </div>
        <p className="demo-muted" style={{ marginTop: 0 }}>
          {t.shapes.morphEngineDesc}
        </p>

        <div className="demo-grid-2" style={{ alignItems: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', padding: 16, background: 'var(--bg-editor)', border: '1px solid var(--divider-hairline)' }}>
            <VlShape
              shape={selected}
              morphTo={morphTarget}
              morphProgress={morphProgress / 100}
              size={140}
              fill="var(--accent-primary)"
            />
          </div>
          <div className="demo-col">
            <div className="demo-row">
              {morphTargets.map((item) => (
                <VlButton
                  key={item.id}
                  size="sm"
                  variant={morphTarget === item.id ? 'primary' : 'neutral'}
                  onClick={() => setMorphTarget(item.id)}
                >
                  {item.label}
                </VlButton>
              ))}
            </div>
            <VlSlider
              label={t.shapes.morphRatioLabel}
              value={morphProgress}
              min={0}
              max={100}
              unit="%"
              showValue
              onChange={setMorphProgress}
            />
            <div className="demo-muted">{t.shapes.inspectorDesc(selected)}</div>
          </div>
        </div>
      </VlCard>

      <VlCard>
        <div className="demo-section-title">
          <span>{t.shapes.cardTitle}</span>
          <VlBadge tone="primary">{filtered.length} / {ALL_M3_SHAPES.length}</VlBadge>
        </div>
        <p className="demo-muted" style={{ marginTop: 0 }}>{t.shapes.cardSubtitle}</p>

        <div className="demo-row" style={{ marginBottom: 14 }}>
          <VlSegmentedControl value={cat} options={catOpts} size="sm" onChange={setCat} />
          <VlSegmentedControl value={variant} options={varOpts} size="sm" onChange={setVariant} />
          <VlSegmentedControl value={tone} options={toneOpts} size="sm" onChange={setTone} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: 8 }}>
          {filtered.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`shape-card${selected === s.id ? ' is-active' : ''}`}
              onClick={() => setSelected(s.id)}
            >
              <VlShape
                shape={s.id}
                size={46}
                fill={variant === 'outline' ? 'none' : colorToken}
                stroke={strokeToken}
                strokeWidth={variant === 'outline' ? 4 : 0}
              />
              <strong style={{ fontSize: 11.5 }}>{getLocalizedShapeName(s.id, s.label)}</strong>
              <span className="demo-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                {s.id}
              </span>
            </button>
          ))}
        </div>
      </VlCard>
    </div>
  )
}
