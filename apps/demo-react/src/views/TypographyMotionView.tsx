import { useState } from 'react'
import {
  VlBadge,
  VlButton,
  VlCard,
  VlIconButton,
  VlSegmentedControl,
  type SegmentOption,
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from '../i18n'

type MeasureWidth = 'narrow' | 'standard' | 'wide'

export function TypographyMotionView() {
  const { t } = useDemoI18n()
  const [racing, setRacing] = useState(false)
  const [circleActive, setCircleActive] = useState(false)
  const [pillActive, setPillActive] = useState(false)
  const [measure, setMeasure] = useState<MeasureWidth>('standard')

  const measureOpts: SegmentOption<MeasureWidth>[] = [
    { value: 'narrow', label: t.motion.measureOptions.narrow },
    { value: 'standard', label: t.motion.measureOptions.standard },
    { value: 'wide', label: t.motion.measureOptions.wide },
  ]

  const measurePx: Record<MeasureWidth, string> = {
    narrow: '420px',
    standard: '620px',
    wide: '100%',
  }

  const curves = [
    { id: 'decel', badge: t.motion.decelBadge, css: 'cubic-bezier(0.05, 0.7, 0.1, 1.0)', color: 'var(--accent-primary)' },
    { id: 'snappy', badge: t.motion.snappyBadge, css: 'cubic-bezier(0.2, 0.0, 0.0, 1.0)', color: 'var(--accent-secondary)' },
    { id: 'emph', badge: t.motion.emphasizedBadge, css: 'cubic-bezier(0.3, 0.0, 0.0, 1.0)', color: 'var(--accent-info)' },
  ]

  return (
    <div className="demo-view">
      <VlCard>
        <div className="demo-section-title">
          <span>{t.motion.raceCardTitle}</span>
          <VlButton size="sm" variant="primary" onClick={() => setRacing((r) => !r)}>
            {racing ? t.motion.raceReset : t.motion.raceStart}
          </VlButton>
        </div>
        <p className="demo-muted" style={{ marginTop: 0 }}>{t.motion.raceCardSubtitle}</p>

        <div className="demo-col" style={{ gap: 12 }}>
          {curves.map((c) => (
            <div key={c.id} className="demo-col" style={{ gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <VlBadge tone="neutral">{c.badge}</VlBadge>
                <code className="demo-mono" style={{ color: 'var(--text-muted)' }}>{c.css}</code>
              </div>
              <div style={{ position: 'relative', height: 24, background: 'var(--bg-chip)', padding: 3 }}>
                <div
                  style={{
                    width: 44,
                    height: 18,
                    borderRadius: 9,
                    background: c.color,
                    transform: racing ? 'translateX(calc(100% * 5))' : 'translateX(0)',
                    transition: `transform 620ms ${c.css}`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </VlCard>

      <VlCard>
        <div className="demo-section-title">{t.motion.morphCardTitle}</div>
        <div className="demo-grid-2">
          <div className="vl-card" style={{ background: 'var(--bg-elevated)' }}>
            <div className="demo-row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <strong>{t.motion.squareCircleTitle}</strong>
              <VlIconButton
                icon="sparkles"
                variant="neutral"
                shape="morph"
                active={circleActive}
                onClick={() => setCircleActive((v) => !v)}
              />
            </div>
            <p className="demo-muted" style={{ margin: 0 }}>{t.motion.squareCircleDesc}</p>
          </div>

          <div className="vl-card" style={{ background: 'var(--bg-elevated)' }}>
            <div className="demo-row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <strong>{t.motion.squarePillTitle}</strong>
              <VlButton
                variant="primary"
                shape="morph"
                active={pillActive}
                onClick={() => setPillActive((v) => !v)}
              >
                {pillActive ? 'Capsule' : '0px Rect'}
              </VlButton>
            </div>
            <p className="demo-muted" style={{ margin: 0 }}>{t.motion.squarePillDesc}</p>
          </div>
        </div>
      </VlCard>

      <VlCard>
        <div className="demo-section-title">
          <span>{t.motion.measureCardTitle}</span>
          <VlSegmentedControl value={measure} options={measureOpts} size="sm" onChange={setMeasure} />
        </div>
        <p className="demo-muted" style={{ marginTop: 0 }}>{t.motion.measureCardSubtitle}</p>
        <div
          style={{
            maxWidth: measurePx[measure],
            padding: 16,
            background: 'var(--bg-editor)',
            border: '1px solid var(--divider-hairline)',
            transition: 'max-width 280ms var(--ease-decel)',
          }}
        >
          <p style={{ marginTop: 0, lineHeight: 1.75 }}>{t.motion.measureBody1}</p>
          <p style={{ marginBottom: 0, lineHeight: 1.75, color: 'var(--text-secondary)' }}>
            {t.motion.measureBody2}
          </p>
        </div>
      </VlCard>

      <VlCard>
        <div className="demo-section-title">{t.motion.typoCardTitle}</div>
        <div className="demo-col">
          <div style={{ fontSize: 11 }}>{t.motion.typoScale.xs} · 11px</div>
          <div style={{ fontSize: 12 }}>{t.motion.typoScale.sm} · 12px</div>
          <div style={{ fontSize: 13 }}>{t.motion.typoScale.md} · 13px</div>
          <div style={{ fontSize: 14.5 }}>{t.motion.typoScale.base} · 14.5px</div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{t.motion.typoScale.lg} · 18px</div>
        </div>
      </VlCard>
    </div>
  )
}
