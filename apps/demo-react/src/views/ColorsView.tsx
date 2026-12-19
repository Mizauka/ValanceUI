import './ColorsView.css'
import { useMemo } from 'react'
import {
  VlButton,
  VlCard,
  VlColorSwatch,
  VlPalettePicker,
  VlSegmentedControl,
  getLocalizedPaletteName,
  useThemeMode,
  type AccentScheme,
  type SegmentOption,
  type ThemePreference,
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from '../i18n'

const CHART_TOKENS = [
  { name: 'Series 1', token: '--chart-series-1' },
  { name: 'Series 2', token: '--chart-series-2' },
  { name: 'Series 3', token: '--chart-series-3' },
  { name: 'Series 4', token: '--chart-series-4' },
  { name: 'Series 5', token: '--chart-series-5' },
  { name: 'Series 6', token: '--chart-series-6' },
]

export default function ColorsView() {
  const { t } = useDemoI18n()

  const {
    themePreference,
    resolvedTheme,
    accentScheme,
    activePalette,
    activeLightBgHex,
    activeDarkBgHex,
    setThemePreference,
    setAccentScheme,
  } = useThemeMode()

  const themeOptions = useMemo<SegmentOption<ThemePreference>[]>(
    () => [
      { value: 'system', label: t.colors.themeOptions.system },
      { value: 'light', label: t.colors.themeOptions.light },
      { value: 'dark', label: t.colors.themeOptions.dark },
    ],
    [t],
  )

  const accentOptions = useMemo<SegmentOption<AccentScheme>[]>(
    () => [
      { value: 'default', label: t.colors.accentOptions.default },
      { value: 'swapped', label: t.colors.accentOptions.swapped },
    ],
    [t],
  )

  const surfaceTokens = useMemo(
    () => [
      { name: 'Activity Rail', token: '--bg-activity', description: t.colors.tokens['--bg-activity'] },
      { name: 'Titlebar', token: '--bg-titlebar', description: t.colors.tokens['--bg-titlebar'] },
      { name: 'Surface', token: '--bg-surface', description: t.colors.tokens['--bg-surface'] },
      { name: 'Base / Editor', token: '--bg-base', description: t.colors.tokens['--bg-base'] },
      { name: 'Elevated', token: '--bg-elevated', description: t.colors.tokens['--bg-elevated'] },
      { name: 'Chip / Hover', token: '--bg-chip', description: t.colors.tokens['--bg-chip'] },
    ],
    [t],
  )

  const inkDividerTokens = useMemo(
    () => [
      { name: 'Primary Ink', token: '--text-primary', description: t.colors.tokens['--text-primary'] },
      { name: 'Secondary Ink', token: '--text-secondary', description: t.colors.tokens['--text-secondary'] },
      { name: 'Muted Ink', token: '--text-muted', description: t.colors.tokens['--text-muted'] },
      { name: 'Hairline Divider', token: '--divider-hairline', description: t.colors.tokens['--divider-hairline'] },
      { name: 'Strong Divider', token: '--divider-strong', description: t.colors.tokens['--divider-strong'] },
      { name: 'Sash Handle', token: '--sash-handle', description: t.colors.tokens['--sash-handle'] },
    ],
    [t],
  )

  const accentTokens = useMemo(
    () => [
      { name: 'Primary Accent', token: '--accent-primary', description: t.colors.tokens['--accent-primary'] },
      { name: 'Primary Hover', token: '--accent-primary-hover', description: t.colors.tokens['--accent-primary-hover'] },
      { name: 'Primary Soft', token: '--accent-primary-soft', description: t.colors.tokens['--accent-primary-soft'] },
      { name: 'Primary Text', token: '--accent-primary-text', description: t.colors.tokens['--accent-primary-text'] },
      { name: 'Secondary Accent', token: '--accent-secondary', description: t.colors.tokens['--accent-secondary'] },
      { name: 'Secondary Soft', token: '--accent-secondary-soft', description: t.colors.tokens['--accent-secondary-soft'] },
      { name: 'Secondary Text', token: '--accent-secondary-text', description: t.colors.tokens['--accent-secondary-text'] },
    ],
    [t],
  )

  const semanticTokens = useMemo(
    () => [
      { name: 'Danger', token: '--accent-danger', description: t.colors.tokens['--accent-danger'] },
      { name: 'Danger Soft', token: '--accent-danger-soft', description: t.colors.tokens['--accent-danger-soft'] },
      { name: 'Success', token: '--accent-success', description: t.colors.tokens['--accent-success'] },
      { name: 'Success Soft', token: '--accent-success-soft', description: t.colors.tokens['--accent-success-soft'] },
      { name: 'Warning', token: '--accent-warning', description: t.colors.tokens['--accent-warning'] },
      { name: 'Info', token: '--accent-info', description: t.colors.tokens['--accent-info'] },
    ],
    [t],
  )

  return (
    <div className="v-colors">
      <VlCard title={t.colors.modeCardTitle} accentSide="left" accentTone="primary">
        <div className="controls-stack">
          <div className="ctrl-row">
            <span className="ctrl-label">
              {t.colors.currentSchemeText(
                getLocalizedPaletteName(activePalette.id, activePalette.name),
                resolvedTheme,
                resolvedTheme === 'light' ? activeLightBgHex : activeDarkBgHex,
              )}
            </span>
            <VlSegmentedControl
              value={themePreference}
              options={themeOptions}
              variant="morph-grid"
              columns={3}
              onChange={(val, ev) => setThemePreference(val, ev?.nativeEvent)}
            />
          </div>

          <div className="ctrl-row">
            <span className="ctrl-label">{t.colors.accentControlLabel}</span>
            <VlSegmentedControl
              value={accentScheme}
              options={accentOptions}
              variant="morph-grid"
              columns={2}
              onChange={(val, ev) => setAccentScheme(val, ev?.nativeEvent)}
            />
          </div>

          <div className="ripple-hint-row">
            <VlButton
              variant="primary"
              icon={resolvedTheme === 'dark' ? 'sun' : 'moon'}
              onClick={(e) =>
                setThemePreference(resolvedTheme === 'dark' ? 'light' : 'dark', e.nativeEvent)
              }
            >
              {t.colors.rippleToggleTheme}
            </VlButton>
            <VlButton
              variant="secondary"
              icon="palette"
              onClick={(e) =>
                setAccentScheme(accentScheme === 'default' ? 'swapped' : 'default', e.nativeEvent)
              }
            >
              {t.colors.rippleSwapAccent}
            </VlButton>
          </div>
        </div>
      </VlCard>

      <VlCard
        title={t.colors.libraryCardTitle}
        subtitle={t.colors.libraryCardSubtitle}
        accentSide="left"
        accentTone="secondary"
      >
        <VlPalettePicker />
      </VlCard>

      <section className="swatch-section">
        <h2 className="sec-heading">{t.colors.headings.surface}</h2>
        <div className="swatch-grid">
          {surfaceTokens.map((tok) => (
            <VlColorSwatch key={tok.token} {...tok} />
          ))}
        </div>
      </section>

      <section className="swatch-section">
        <h2 className="sec-heading">{t.colors.headings.accents}</h2>
        <div className="swatch-grid">
          {accentTokens.map((tok) => (
            <VlColorSwatch key={tok.token} {...tok} />
          ))}
        </div>
      </section>

      <section className="swatch-section">
        <h2 className="sec-heading">{t.colors.headings.ink}</h2>
        <div className="swatch-grid">
          {inkDividerTokens.map((tok) => (
            <VlColorSwatch key={tok.token} {...tok} />
          ))}
        </div>
      </section>

      <section className="swatch-section">
        <h2 className="sec-heading">{t.colors.headings.semantic}</h2>
        <div className="swatch-grid">
          {[...semanticTokens, ...CHART_TOKENS].map((tok) => (
            <VlColorSwatch key={tok.token} {...tok} />
          ))}
        </div>
      </section>
    </div>
  )
}
