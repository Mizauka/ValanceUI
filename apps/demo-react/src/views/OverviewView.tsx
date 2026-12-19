import {
  VlAlert,
  VlBadge,
  VlButton,
  VlCard,
  VlMetricGrid,
  VlStatTile,
  useThemeMode,
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from '../i18n'

export function OverviewView({ onNavigate }: { onNavigate: (id: string) => void }) {
  const { t } = useDemoI18n()
  const { resolvedTheme, accentScheme, toggleTheme, toggleAccent } = useThemeMode()

  return (
    <div className="demo-view">
      <section className="demo-hero">
        <div className="demo-row">
          <VlBadge tone="primary" dot>
            @mizauka/valance-ui-react
          </VlBadge>
          <VlBadge tone="secondary">v0.5.0-alpha.1</VlBadge>
          <VlBadge tone="neutral">React 18 / 19</VlBadge>
        </div>
        <h1>Valance UI · React</h1>
        <p>{t.overview.heroDesc}</p>
        <div className="demo-row">
          <VlButton variant="primary" icon="gesture" onClick={() => onNavigate('gestures')}>
            {t.overview.heroButtons.gestures}
          </VlButton>
          <VlButton
            variant="secondary"
            icon="sliders"
            onClick={(e) => toggleAccent(e.nativeEvent)}
          >
            {t.overview.heroButtons.swapAccent(accentScheme)}
          </VlButton>
          <VlButton
            variant="outline"
            icon={resolvedTheme === 'dark' ? 'sun' : 'moon'}
            onClick={(e) => toggleTheme(e.nativeEvent)}
          >
            {t.overview.heroButtons.toggleTheme(resolvedTheme)}
          </VlButton>
        </div>
      </section>

      <VlMetricGrid columns={4}>
        <VlStatTile
          label={t.overview.stats.componentsTitle}
          value="70+"
          hint={t.overview.stats.componentsSubtitle}
        />
        <VlStatTile
          label={t.overview.stats.iconsTitle}
          value="85+"
          hint={t.overview.stats.iconsSubtitle}
        />
        <VlStatTile
          label={t.overview.stats.shapesTitle}
          value="35"
          hint={t.overview.stats.shapesSubtitle}
        />
        <VlStatTile
          label={t.overview.stats.shadowTitle}
          value="0px"
          hint={t.overview.stats.shadowSubtitle}
        />
      </VlMetricGrid>

      <VlCard>
        <div className="demo-section-title">
          <span>{t.overview.rules.cardTitle}</span>
          <VlBadge tone="secondary">{t.overview.rules.cardSubtitle}</VlBadge>
        </div>
        <div className="demo-grid-3">
          <div className="vl-card" style={{ background: 'var(--bg-elevated)' }}>
            <div
              style={{
                width: 44,
                height: 30,
                background: 'var(--accent-primary)',
                marginBottom: 10,
              }}
            />
            <strong style={{ display: 'block', fontSize: 13.5, marginBottom: 4 }}>
              {t.overview.rules.rectTitle}
            </strong>
            <div className="demo-muted">{t.overview.rules.rectDesc}</div>
          </div>
          <div className="vl-card" style={{ background: 'var(--bg-elevated)' }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                background: 'var(--accent-secondary)',
                marginBottom: 10,
              }}
            />
            <strong style={{ display: 'block', fontSize: 13.5, marginBottom: 4 }}>
              {t.overview.rules.circleTitle}
            </strong>
            <div className="demo-muted">{t.overview.rules.circleDesc}</div>
          </div>
          <div className="vl-card" style={{ background: 'var(--bg-elevated)' }}>
            <div
              style={{
                width: 64,
                height: 30,
                borderRadius: 15,
                background: 'var(--accent-primary)',
                marginBottom: 10,
              }}
            />
            <strong style={{ display: 'block', fontSize: 13.5, marginBottom: 4 }}>
              {t.overview.rules.pillTitle}
            </strong>
            <div className="demo-muted">{t.overview.rules.pillDesc}</div>
          </div>
        </div>
      </VlCard>

      <VlAlert tone="warning" title={t.overview.banAlert.title}>
        {t.overview.banAlert.body}
      </VlAlert>
    </div>
  )
}
