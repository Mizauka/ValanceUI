import './OverviewView.css'
import {
  VlAlert,
  VlBadge,
  VlButton,
  VlCard,
  VlStatTile,
  getAllIconNames,
  useThemeMode,
} from '@mizauka/valance-ui/react'
import { useDemoI18n } from '../i18n'

const ICON_COUNT = getAllIconNames().length

export default function OverviewView({ onNavigate }: { onNavigate: (id: string) => void }) {
  const { t, localizedSections } = useDemoI18n()
  const { resolvedTheme, accentScheme, toggleTheme, toggleAccent } = useThemeMode()

  return (
    <div className="v-overview">
      <section className="hero-banner shape-rect">
        <span className="hero-accent shape-rect" />
        <div className="hero-body">
          <div className="hero-tags">
            <VlBadge tone="primary" variant="solid">
              VALENCE UI · V1.0
            </VlBadge>
            <VlBadge tone="secondary">M3 EXPRESSIVE FLAT GEOMETRIC</VlBadge>
            <VlBadge tone="neutral">REACT 19 + TYPESCRIPT</VlBadge>
          </div>

          <h1 className="hero-title">Valance Flat Geometric Design System</h1>
          <p className="hero-desc">{t.overview.heroDesc}</p>

          <div className="hero-actions">
            <VlButton
              variant="primary"
              iconRight="arrow-right"
              onClick={() => onNavigate('gestures')}
            >
              {t.overview.heroButtons.gestures}
            </VlButton>
            <VlButton
              variant="secondary"
              icon="palette"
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
        </div>
      </section>

      <section className="stats-grid">
        <VlStatTile
          title={t.overview.stats.componentsTitle}
          value="60+"
          subtitle={t.overview.stats.componentsSubtitle}
          badge="REACT"
          tone="primary"
        />
        <VlStatTile
          title={t.overview.stats.iconsTitle}
          value={ICON_COUNT}
          subtitle={t.overview.stats.iconsSubtitle}
          badge="SVG"
          tone="secondary"
        />
        <VlStatTile
          title={t.overview.stats.shapesTitle}
          value="3 + 35"
          subtitle={t.overview.stats.shapesSubtitle}
          badge="STRICT"
          tone="primary"
        />
        <VlStatTile
          title={t.overview.stats.shadowTitle}
          value="0 px"
          subtitle={t.overview.stats.shadowSubtitle}
          badge="FLAT"
          tone="secondary"
        />
      </section>

      {/* Strict 3-Geometry Rule Visual Proof */}
      <VlCard
        title={t.overview.rules.cardTitle}
        subtitle={t.overview.rules.cardSubtitle}
        accentSide="top"
        accentTone="primary"
      >
        <div className="geo-grid">
          <div className="geo-card shape-rect">
            <div className="geo-preview">
              <div className="geo-rect shape-rect" />
            </div>
            <strong>{t.overview.rules.rectTitle}</strong>
            <code>border-radius: 0</code>
            <span>{t.overview.rules.rectDesc}</span>
          </div>

          <div className="geo-card shape-rect">
            <div className="geo-preview">
              <div className="geo-circle shape-circle" />
            </div>
            <strong>{t.overview.rules.circleTitle}</strong>
            <code>border-radius: 50% (W === H)</code>
            <span>{t.overview.rules.circleDesc}</span>
          </div>

          <div className="geo-card shape-rect">
            <div className="geo-preview">
              <div className="geo-pill shape-pill" />
            </div>
            <strong>{t.overview.rules.pillTitle}</strong>
            <code>border-radius: 9999px / calc(H / 2)</code>
            <span>{t.overview.rules.pillDesc}</span>
          </div>
        </div>
      </VlCard>

      <VlAlert tone="warning" title={t.overview.banAlert.title}>
        {t.overview.banAlert.body}
      </VlAlert>

      {/* Quick Module Directory */}
      <section className="module-grid">
        {localizedSections.slice(1).map((sec) => (
          <VlCard
            key={sec.id}
            title={sec.title}
            accentSide="left"
            accentTone={sec.tone ?? 'primary'}
            interactive
            padding="sm"
            extra={
              <VlBadge tone={sec.tone ?? 'primary'} size="xs">
                {sec.subtitle}
              </VlBadge>
            }
            onClick={() => onNavigate(sec.id)}
          >
            <p className="mod-desc">{sec.summary}</p>
          </VlCard>
        ))}
      </section>
    </div>
  )
}
