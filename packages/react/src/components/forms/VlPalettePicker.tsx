import { useEffect, useMemo, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { useLocale } from '../../hooks/useLocale'
import { useThemeMode } from '../../hooks/useThemeMode'
import {
  MONET_HARMONY_OPTIONS,
  PRIDE_PALETTES,
  STANDARD_PALETTES,
  generateMonetPalette,
  getPaletteById,
  normalizeHex,
  type MonetHarmonyMode,
  type SurfaceMode,
} from '../../styles/colorEngine'
import { VlIcon } from '../icons/VlIcon'
import { VlSegmentedControl, type SegmentOption } from './index'

export interface VlPalettePickerProps {
  compact?: boolean
  showMonet?: boolean
  showPride?: boolean
  showSurfaceMode?: boolean
  /** Backwards-compatible alias for showSurfaceMode */
  showSurfaceModes?: boolean
  showSystemAccent?: boolean
  className?: string
}

const SURFACE_MODE_OPTIONS: SegmentOption<SurfaceMode>[] = [
  { value: 'monet', label: 'Monet' },
  { value: 'simple', label: 'Simple' },
  { value: 'oled', label: 'OLED' },
]

const MONET_SWATCHES = ['#F9841A', '#4282E8', '#E35B69', '#2F9C76', '#826AE8', '#E06388']

export function VlPalettePicker({
  compact = false,
  showMonet = true,
  showPride = true,
  showSurfaceMode,
  showSurfaceModes,
  showSystemAccent = true,
  className = '',
}: VlPalettePickerProps) {
  const showSurface = showSurfaceMode ?? showSurfaceModes ?? true
  const {
    paletteId,
    monetSeed,
    monetHarmony,
    monetFollowSystem,
    systemAccentHex,
    effectiveMonetSeed,
    surfaceMode,
    setPalette,
    setSurfaceMode,
    setMonetSeed,
    setMonetFollowSystem,
    setMonetHarmony,
  } = useThemeMode()
  const { messages } = useLocale()

  const [hexDraft, setHexDraft] = useState(monetSeed)
  useEffect(() => {
    setHexDraft(monetSeed)
  }, [monetSeed])

  const monetPreview = useMemo(
    () => generateMonetPalette(effectiveMonetSeed, monetHarmony),
    [effectiveMonetSeed, monetHarmony],
  )

  const resolvedStandardPalettes = useMemo(
    () => STANDARD_PALETTES.map((p) => getPaletteById(p.id, effectiveMonetSeed, monetHarmony)),
    [effectiveMonetSeed, monetHarmony],
  )

  const resolvedPridePalettes = useMemo(
    () => PRIDE_PALETTES.map((p) => getPaletteById(p.id, effectiveMonetSeed, monetHarmony)),
    [effectiveMonetSeed, monetHarmony],
  )

  const palName = (id: string, fallback: string) =>
    messages.palettePicker.palettes[id]?.name ?? fallback
  const palSubtitle = (id: string, fallback: string) =>
    messages.palettePicker.palettes[id]?.subtitle ?? fallback
  const harmonyLabel = (id: MonetHarmonyMode, fallback: string) =>
    messages.palettePicker.harmonies[id]?.label ?? fallback
  const harmonyHint = (id: MonetHarmonyMode, fallback: string) =>
    messages.palettePicker.harmonies[id]?.hint ?? fallback

  const applyHexDraft = () => {
    const clean = hexDraft.trim()
    if (/^#?[0-9a-fA-F]{3,6}$/.test(clean)) {
      const norm = normalizeHex(clean)
      setHexDraft(norm)
      setMonetSeed(norm, monetHarmony)
    } else {
      setHexDraft(monetSeed)
    }
  }

  return (
    <div className={`vl-palette-picker${compact ? ' compact' : ''} ${className}`.trim()}>
      {/* Standard Editorial Palettes */}
      <section className="vl-pp-sec">
        <div className="vl-pp-head">
          <span className="vl-pp-title">{messages.palettePicker.standardTitle}</span>
          <span className="vl-pp-meta">{messages.palettePicker.standardMeta}</span>
        </div>
        <div className={`vl-pp-grid ${compact ? 'cols-2' : 'cols-3'}`}>
          {resolvedStandardPalettes.map((pal) => {
            const active = paletteId === pal.id
            return (
              <button
                key={pal.id}
                type="button"
                className={`vl-pal-card shape-rect${active ? ' active' : ''}`}
                style={
                  {
                    '--pal-p': pal.primaryHex,
                    '--pal-s': pal.secondaryHex,
                  } as React.CSSProperties
                }
                onClick={(e: ReactMouseEvent<HTMLButtonElement>) =>
                  setPalette(pal.id, e.nativeEvent)
                }
              >
                <span className="vl-pal-bar shape-rect" />
                <span className="vl-pal-dots">
                  <span
                    className="vl-pal-dot shape-circle"
                    style={{ backgroundColor: pal.primaryHex }}
                  />
                  <span
                    className="vl-pal-dot shape-circle"
                    style={{ backgroundColor: pal.secondaryHex }}
                  />
                  <span
                    className="vl-pal-dot shape-circle"
                    style={{
                      backgroundColor: pal.light.surfaces.base,
                      border: '1px solid var(--divider-strong)',
                    }}
                    title={messages.palettePicker.lightPaperBgTitle}
                  />
                </span>
                <span className="vl-pal-info">
                  <strong className="vl-pal-name">{palName(pal.id, pal.name)}</strong>
                  {!compact && (
                    <small className="vl-pal-sub">{palSubtitle(pal.id, pal.subtitle)}</small>
                  )}
                </span>
                {active && <VlIcon name="check" size={12} className="vl-pal-check" />}
              </button>
            )
          })}
        </div>

        {showMonet && showSystemAccent && (
          <div className="vl-pp-special-row">
            <button
              type="button"
              className={`vl-pal-special-card shape-rect${paletteId === 'monet' && monetFollowSystem ? ' active' : ''}`}
              onClick={(e) => setMonetFollowSystem(true, e.nativeEvent)}
            >
              <VlIcon name="monitor" size={13} className="vl-pal-special-icon" />
              <span className="vl-pal-name">{messages.palettePicker.systemPaletteTitle}</span>
              <span
                className="vl-pal-dot shape-circle"
                style={{ backgroundColor: systemAccentHex ?? effectiveMonetSeed }}
              />
            </button>
            <button
              type="button"
              className={`vl-pal-special-card shape-rect${paletteId === 'monet' && !monetFollowSystem ? ' active' : ''}`}
              onClick={(e) => setMonetSeed(monetSeed, monetHarmony, e.nativeEvent)}
            >
              <VlIcon name="palette" size={13} className="vl-pal-special-icon" />
              <span className="vl-pal-name">{messages.palettePicker.customPaletteTitle}</span>
              <span className="vl-pal-dot shape-circle" style={{ backgroundColor: monetSeed }} />
            </button>
          </div>
        )}
      </section>

      {/* Monet Dynamic Extraction */}
      {showMonet && (
        <section className="vl-pp-sec">
          <div className="vl-pp-head">
            <span className="vl-pp-title">{messages.palettePicker.monetTitle}</span>
            <button
              type="button"
              className={`vl-pp-chip shape-pill${paletteId === 'monet' ? ' active' : ''}`}
              onClick={(e) => setPalette('monet', e.nativeEvent)}
            >
              {paletteId === 'monet'
                ? messages.palettePicker.monetActive
                : messages.palettePicker.enableMonet}
            </button>
          </div>

          <div className={`vl-monet-box shape-rect${paletteId === 'monet' ? ' active' : ''}`}>
            <div className="vl-monet-row">
              <label className="vl-seed-picker shape-rect" title={messages.palettePicker.pickSeedTitle}>
                <input
                  type="color"
                  className="vl-color-native"
                  value={monetSeed}
                  aria-label={messages.palettePicker.pickSeedAria}
                  onChange={(e) => setMonetSeed(e.target.value, monetHarmony)}
                />
                <span
                  className="vl-seed-swatch shape-circle"
                  style={{ backgroundColor: monetSeed }}
                />
                <span className="vl-seed-label">{messages.palettePicker.seedLabel}</span>
              </label>

              <div className="vl-input-box" style={{ flex: 1, minWidth: 96 }}>
                <input
                  type="text"
                  className="vl-input-native"
                  value={hexDraft}
                  aria-label={messages.palettePicker.seedHexAria}
                  placeholder="#FA871E"
                  onChange={(e) => setHexDraft(e.target.value)}
                  onBlur={applyHexDraft}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      applyHexDraft()
                    }
                  }}
                />
              </div>

              <div className="vl-monet-quick">
                {MONET_SWATCHES.map((sw) => (
                  <button
                    key={sw}
                    type="button"
                    className={`vl-mini-swatch shape-circle${monetSeed === sw && paletteId === 'monet' ? ' active' : ''}`}
                    style={{ backgroundColor: sw }}
                    title={messages.palettePicker.useSeedTitle(sw)}
                    onClick={(e) => setMonetSeed(sw, monetHarmony, e.nativeEvent)}
                  />
                ))}
              </div>
            </div>

            <div className="vl-harmony-row">
              <span className="vl-harmony-label">{messages.palettePicker.harmonyLabel}</span>
              <div className="vl-harmony-tabs">
                {MONET_HARMONY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`vl-harmony-btn shape-rect${monetHarmony === opt.id ? ' active' : ''}`}
                    title={harmonyHint(opt.id, opt.hint)}
                    onClick={(e) => setMonetHarmony(opt.id, e.nativeEvent)}
                  >
                    {harmonyLabel(opt.id, opt.label)}
                  </button>
                ))}
              </div>
            </div>

            <div className="vl-monet-preview">
              <span className="vl-pv-chip shape-pill">
                <span
                  className="vl-pv-dot shape-circle"
                  style={{ backgroundColor: monetPreview.light.primary.base }}
                />
                <span>{messages.palettePicker.primaryChip(monetPreview.light.primary.base)}</span>
              </span>
              <span className="vl-pv-chip shape-pill">
                <span
                  className="vl-pv-dot shape-circle"
                  style={{ backgroundColor: monetPreview.light.secondary.base }}
                />
                <span>
                  {messages.palettePicker.secondaryChip(monetPreview.light.secondary.base)}
                </span>
              </span>
              <span className="vl-pv-chip shape-pill">
                <span
                  className="vl-pv-dot shape-circle"
                  style={{
                    backgroundColor: monetPreview.light.surfaces.base,
                    border: '1px solid var(--divider-strong)',
                  }}
                />
                <span>
                  {messages.palettePicker.surfaceChip(monetPreview.light.surfaces.base)}
                </span>
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Pride Palettes */}
      {showPride && (
        <section className="vl-pp-sec">
          <div className="vl-pp-head">
            <span className="vl-pp-title">{messages.palettePicker.prideTitle}</span>
            <span className="vl-pp-meta">
              {messages.palettePicker.prideMeta(resolvedPridePalettes.length)}
            </span>
          </div>
          <div className={`vl-pp-grid ${compact ? 'cols-2' : 'cols-3'}`}>
            {resolvedPridePalettes.map((pal) => {
              const active = paletteId === pal.id
              const stripes: string[] = pal.swatches ?? [pal.primaryHex, pal.secondaryHex]
              return (
                <button
                  key={pal.id}
                  type="button"
                  className={`vl-pal-card shape-rect${active ? ' active' : ''}`}
                  style={{ '--pal-p': pal.primaryHex } as React.CSSProperties}
                  onClick={(e) => setPalette(pal.id, e.nativeEvent)}
                >
                  <span className="vl-flag-strip shape-rect" aria-hidden="true">
                    {stripes.map((hex: string, idx: number) => (
                      <span
                        key={idx}
                        className="vl-flag-band"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                  <span className="vl-pal-info">
                    <strong className="vl-pal-name">{palName(pal.id, pal.name)}</strong>
                    {!compact && (
                      <small className="vl-pal-sub">{palSubtitle(pal.id, pal.subtitle)}</small>
                    )}
                  </span>
                  {active && <VlIcon name="check" size={12} className="vl-pal-check" />}
                </button>
              )
            })}
          </div>
        </section>
      )}

      {/* Surface Tinting Mode */}
      {showSurface && (
        <section className="vl-pp-sec">
          <div className="vl-pp-head">
            <span className="vl-pp-title">{messages.palettePicker.surfaceModeTitle}</span>
          </div>
          <VlSegmentedControl
            value={surfaceMode}
            options={SURFACE_MODE_OPTIONS}
            variant="morph-grid"
            columns={3}
            fullWidth
            size="sm"
            onChange={(m, ev) => setSurfaceMode(m, ev?.nativeEvent)}
          />
        </section>
      )}
    </div>
  )
}
