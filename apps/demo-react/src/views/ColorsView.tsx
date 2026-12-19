import {
  VlBadge,
  VlButton,
  VlCard,
  VlPalettePicker,
  VlSegmentedControl,
  useLocale,
  useThemeMode,
  useToast,
  type AccentScheme,
  type SegmentOption,
  type ThemePreference,
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from '../i18n'

const SURFACE_TOKENS = [
  '--bg-base',
  '--bg-editor',
  '--bg-surface',
  '--bg-activity',
  '--bg-titlebar',
  '--bg-elevated',
  '--bg-chip',
  '--bg-hover',
]

const ACCENT_TOKENS = [
  '--accent-primary',
  '--accent-primary-soft',
  '--accent-primary-text',
  '--accent-secondary',
  '--accent-secondary-soft',
  '--accent-secondary-text',
]

const INK_TOKENS = ['--text-primary', '--text-secondary', '--text-muted', '--divider-hairline', '--divider-strong']

const SEMANTIC_TOKENS = [
  '--accent-success',
  '--accent-info',
  '--accent-warning',
  '--accent-danger',
]

export function ColorsView() {
  const { t } = useDemoI18n()
  const { getLocalizedPaletteName } = useLocale()
  const {
    themePreference,
    resolvedTheme,
    accentScheme,
    activePalette,
    setThemePreference,
    setAccentScheme,
    toggleTheme,
    toggleAccent,
  } = useThemeMode()
  const toast = useToast()

  const themeOpts: SegmentOption<ThemePreference>[] = [
    { value: 'system', label: t.colors.themeOptions.system },
    { value: 'light', label: t.colors.themeOptions.light },
    { value: 'dark', label: t.colors.themeOptions.dark },
  ]

  const accentOpts: SegmentOption<AccentScheme>[] = [
    { value: 'default', label: t.colors.accentOptions.default },
    { value: 'swapped', label: t.colors.accentOptions.swapped },
  ]

  const bgHex =
    resolvedTheme === 'light'
      ? activePalette.light.surfaces.base
      : activePalette.dark.surfaces.base

  const copyToken = (token: string) => {
    const val =
      typeof window !== 'undefined'
        ? window.getComputedStyle(document.documentElement).getPropertyValue(token).trim()
        : ''
    navigator.clipboard?.writeText(`var(${token})`).catch(() => {})
    toast.success(`${token}: ${val || 'copied'}`)
  }

  const renderGroup = (heading: string, tokens: string[]) => (
    <div className="demo-col">
      <strong style={{ fontSize: 13 }}>{heading}</strong>
      <div className="demo-grid-4">
        {tokens.map((tok) => (
          <button
            key={tok}
            type="button"
            className="swatch-box"
            onClick={() => copyToken(tok)}
          >
            <span className="swatch-fill" style={{ background: `var(${tok})` }} />
            <span className="swatch-meta">
              <strong>{t.colors.tokens[tok] ?? tok}</strong>
              <code>{tok}</code>
            </span>
          </button>
        ))}
      </div>
    </div>
  )

  return (
    <div className="demo-view">
      <VlCard>
        <div className="demo-section-title">
          <span>{t.colors.modeCardTitle}</span>
          <VlBadge tone="primary">
            {t.colors.currentSchemeText(
              getLocalizedPaletteName(activePalette.id, activePalette.name),
              resolvedTheme,
              bgHex,
            )}
          </VlBadge>
        </div>
        <div className="demo-row" style={{ marginBottom: 12 }}>
          <VlSegmentedControl
            value={themePreference}
            options={themeOpts}
            onChange={(v, ev) => setThemePreference(v, ev?.nativeEvent)}
          />
          <VlSegmentedControl
            value={accentScheme}
            options={accentOpts}
            onChange={(v, ev) => setAccentScheme(v, ev?.nativeEvent)}
          />
        </div>
        <div className="demo-row">
          <VlButton variant="primary" icon="sparkles" onClick={(e) => toggleTheme(e.nativeEvent)}>
            {t.colors.rippleToggleTheme}
          </VlButton>
          <VlButton variant="secondary" icon="palette" onClick={(e) => toggleAccent(e.nativeEvent)}>
            {t.colors.rippleSwapAccent}
          </VlButton>
        </div>
      </VlCard>

      <VlCard>
        <div className="demo-section-title">
          <span>{t.colors.libraryCardTitle}</span>
          <VlBadge tone="secondary">{t.colors.libraryCardSubtitle}</VlBadge>
        </div>
        <VlPalettePicker />
      </VlCard>

      <VlCard className="demo-col" style={{ gap: 16 }}>
        {renderGroup(t.colors.headings.surface, SURFACE_TOKENS)}
        {renderGroup(t.colors.headings.accents, ACCENT_TOKENS)}
        {renderGroup(t.colors.headings.ink, INK_TOKENS)}
        {renderGroup(t.colors.headings.semantic, SEMANTIC_TOKENS)}
      </VlCard>
    </div>
  )
}
