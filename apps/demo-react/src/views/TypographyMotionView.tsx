import './TypographyMotionView.css'
import { useMemo, useRef, useState } from 'react'
import {
  VlBadge,
  VlButton,
  VlCard,
  VlSegmentedControl,
  useWidthTransition,
  type SegmentOption,
} from '@mizauka/valance-ui/react'
import { useDemoI18n } from '../i18n'

const WIDTH_MAP = { narrow: 420, standard: 620, wide: 820 } as const

export default function TypographyMotionView() {
  const { t } = useDemoI18n()

  const [raceActive, setRaceActive] = useState(false)
  const [morphCircleActive, setMorphCircleActive] = useState(false)
  const [morphPillActive, setMorphPillActive] = useState(false)
  const [widthPreset, setWidthPreset] = useState<'narrow' | 'standard' | 'wide'>('standard')

  const widthOptions = useMemo<SegmentOption<'narrow' | 'standard' | 'wide'>[]>(
    () => [
      { value: 'narrow', label: t.motion.measureOptions.narrow },
      { value: 'standard', label: t.motion.measureOptions.standard },
      { value: 'wide', label: t.motion.measureOptions.wide },
    ],
    [t],
  )

  const columnHostRef = useRef<HTMLDivElement | null>(null)
  const { isWidthMorphing, runWidthTransition } = useWidthTransition()

  const switchColumnWidth = (next: 'narrow' | 'standard' | 'wide') => {
    if (next === widthPreset) return
    runWidthTransition(
      () => {
        setWidthPreset(next)
      },
      {
        getScroller: () => columnHostRef.current,
        getWidthPx: () => WIDTH_MAP[widthPreset],
        getNextWidthPx: () => WIDTH_MAP[next],
        paragraphSelector: '.width-sample p',
      },
    )
  }

  return (
    <div className="v-motion">
      {/* Easing Curve Racer */}
      <VlCard
        title={t.motion.raceCardTitle}
        subtitle={t.motion.raceCardSubtitle}
        accentSide="left"
        accentTone="primary"
        extra={
          <VlButton variant="primary" icon="play" onClick={() => setRaceActive((v) => !v)}>
            {raceActive ? t.motion.raceReset : t.motion.raceStart}
          </VlButton>
        }
      >
        <div className="racer-list">
          <div className="racer-row">
            <div className="racer-meta">
              <strong>--ease-decel</strong>
              <code>cubic-bezier(0.04, 0.94, 0.12, 1)</code>
              <VlBadge tone="primary" size="xs">
                {t.motion.decelBadge}
              </VlBadge>
            </div>
            <div className="racer-track shape-rect">
              <span className={`racer-puck shape-pill nonlinear${raceActive ? ' go' : ''}`} />
            </div>
          </div>

          <div className="racer-row">
            <div className="racer-meta">
              <strong>--ease-snappy</strong>
              <code>cubic-bezier(0.08, 0.96, 0.14, 1)</code>
              <VlBadge tone="secondary" size="xs">
                {t.motion.snappyBadge}
              </VlBadge>
            </div>
            <div className="racer-track shape-rect">
              <span className={`racer-puck shape-pill expressive${raceActive ? ' go' : ''}`} />
            </div>
          </div>

          <div className="racer-row">
            <div className="racer-meta">
              <strong>--ease-accel-decel</strong>
              <code>cubic-bezier(0.3, 0.08, 0.08, 1)</code>
              <VlBadge tone="neutral" size="xs">
                {t.motion.emphasizedBadge}
              </VlBadge>
            </div>
            <div className="racer-track shape-rect">
              <span className={`racer-puck shape-pill standard${raceActive ? ' go' : ''}`} />
            </div>
          </div>
        </div>
      </VlCard>

      {/* Geometric Morph Playground */}
      <VlCard title={t.motion.morphCardTitle} accentSide="left" accentTone="secondary">
        <div className="morph-grid">
          <div className="morph-demo-box shape-rect">
            <button
              type="button"
              className={`demo-sq-circle${morphCircleActive ? ' active' : ''}`}
              onClick={() => setMorphCircleActive((v) => !v)}
            >
              {morphCircleActive ? '26px' : '0px'}
            </button>
            <div>
              <strong>{t.motion.squareCircleTitle}</strong>
              <p className="morph-desc">{t.motion.squareCircleDesc}</p>
            </div>
          </div>

          <div className="morph-demo-box shape-rect">
            <button
              type="button"
              className={`demo-sq-pill${morphPillActive ? ' active' : ''}`}
              onClick={() => setMorphPillActive((v) => !v)}
            >
              {morphPillActive ? '19px' : '0px'}
            </button>
            <div>
              <strong>{t.motion.squarePillTitle}</strong>
              <p className="morph-desc">{t.motion.squarePillDesc}</p>
            </div>
          </div>
        </div>
      </VlCard>

      {/* Reader Column Width Snapshot Morph */}
      <VlCard
        title={t.motion.measureCardTitle}
        subtitle={t.motion.measureCardSubtitle}
        accentSide="top"
        accentTone="primary"
        extra={
          <VlSegmentedControl
            value={widthPreset}
            onChange={switchColumnWidth}
            options={widthOptions}
            size="sm"
            surface="activity"
          />
        }
      >
        <div
          ref={columnHostRef}
          className={`width-host${isWidthMorphing ? ' vt-width-target' : ''}`}
        >
          <div
            className="width-sample shape-rect"
            style={{ maxWidth: `${WIDTH_MAP[widthPreset]}px` }}
          >
            <p>{t.motion.measureBody1}</p>
            <p>{t.motion.measureBody2}</p>
          </div>
        </div>
      </VlCard>

      {/* Typography Scale */}
      <VlCard title={t.motion.typoCardTitle} surface="surface">
        <div className="typo-scale">
          <div className="typo-row">
            <code>--ui-font-xs</code>
            <span style={{ fontSize: 'var(--ui-font-xs)' }}>{t.motion.typoScale.xs}</span>
          </div>
          <div className="typo-row">
            <code>--ui-font-sm</code>
            <span style={{ fontSize: 'var(--ui-font-sm)' }}>{t.motion.typoScale.sm}</span>
          </div>
          <div className="typo-row">
            <code>--ui-font-md</code>
            <span style={{ fontSize: 'var(--ui-font-md)' }}>{t.motion.typoScale.md}</span>
          </div>
          <div className="typo-row">
            <code>--ui-font-base</code>
            <span style={{ fontSize: 'var(--ui-font-base)' }}>{t.motion.typoScale.base}</span>
          </div>
          <div className="typo-row">
            <code>--ui-font-lg</code>
            <span style={{ fontSize: 'var(--ui-font-lg)' }}>{t.motion.typoScale.lg}</span>
          </div>
        </div>
      </VlCard>
    </div>
  )
}
