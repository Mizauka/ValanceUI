import { defineVlComponent, VlProp } from '../../kernel/component'
import { signal } from '../../kernel/signal'
import { cx, rawEvent, vl } from '../../kernel/vnode'
import { messagesSignal } from '../../stores/localeStore'
import {
  effectiveMonetSeedSignal,
  initThemeStore,
  monetFollowSystemSignal,
  monetHarmonySignal,
  monetSeedSignal,
  paletteIdSignal,
  surfaceModeSignal,
  systemAccentHexSignal,
  themeActions,
} from '../../stores/themeStore'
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

export const VlPalettePicker = defineVlComponent<VlPalettePickerProps>({
  name: 'VlPalettePicker',
  props: {
    compact: false,
    showMonet: true,
    showPride: true,
    showSurfaceMode: VlProp.bool(),
    showSurfaceModes: VlProp.bool(),
    showSystemAccent: true,
  },
  setup(ctx) {
    initThemeStore()
    const hexDraft = signal(monetSeedSignal.peek())

    ctx.watch(
      () => monetSeedSignal.value,
      (next) => {
        hexDraft.value = next
      },
    )

    function applyHexDraft() {
      const clean = hexDraft.peek().trim()
      if (/^#?[0-9a-fA-F]{3,6}$/.test(clean)) {
        const norm = normalizeHex(clean)
        hexDraft.value = norm
        themeActions.setMonetSeed(norm, monetHarmonySignal.peek())
      } else {
        hexDraft.value = monetSeedSignal.peek()
      }
    }

    return () => {
      const {
        compact,
        showMonet = true,
        showPride = true,
        showSurfaceMode,
        showSurfaceModes,
        showSystemAccent = true,
      } = ctx.props
      const showSurface = showSurfaceMode ?? showSurfaceModes ?? true

      const paletteId = paletteIdSignal.value
      const monetSeed = monetSeedSignal.value
      const monetHarmony = monetHarmonySignal.value
      const monetFollowSystem = monetFollowSystemSignal.value
      const systemAccentHex = systemAccentHexSignal.value
      const effectiveMonetSeed = effectiveMonetSeedSignal.value
      const surfaceMode = surfaceModeSignal.value
      const messages = messagesSignal.value

      const monetPreview = generateMonetPalette(effectiveMonetSeed, monetHarmony)
      const resolvedStandardPalettes = STANDARD_PALETTES.map((p) =>
        getPaletteById(p.id, effectiveMonetSeed, monetHarmony),
      )
      const resolvedPridePalettes = PRIDE_PALETTES.map((p) =>
        getPaletteById(p.id, effectiveMonetSeed, monetHarmony),
      )

      const palName = (id: string, fallback: string) =>
        messages.palettePicker.palettes[id]?.name ?? fallback
      const palSubtitle = (id: string, fallback: string) =>
        messages.palettePicker.palettes[id]?.subtitle ?? fallback
      const harmonyLabel = (id: MonetHarmonyMode, fallback: string) =>
        messages.palettePicker.harmonies[id]?.label ?? fallback
      const harmonyHint = (id: MonetHarmonyMode, fallback: string) =>
        messages.palettePicker.harmonies[id]?.hint ?? fallback

      return (
        <div class={cx('vl-palette-picker', compact && 'compact')}>
          <section class="vl-pp-sec">
            <div class="vl-pp-head">
              <span class="vl-pp-title">{messages.palettePicker.standardTitle}</span>
              <span class="vl-pp-meta">{messages.palettePicker.standardMeta}</span>
            </div>
            <div class={cx('vl-pp-grid', compact ? 'cols-2' : 'cols-3')}>
              {resolvedStandardPalettes.map((pal) => {
                const active = paletteId === pal.id
                return (
                  <button
                    key={pal.id}
                    type="button"
                    class={cx('vl-pal-card shape-rect', active && 'active')}
                    style={{
                      '--pal-p': pal.primaryHex,
                      '--pal-s': pal.secondaryHex,
                    }}
                    onClick={(e) => themeActions.setPalette(pal.id, rawEvent<MouseEvent>(e))}
                  >
                    <span class="vl-pal-bar shape-rect" />
                    <span class="vl-pal-dots">
                      <span
                        class="vl-pal-dot shape-circle"
                        style={{ backgroundColor: pal.primaryHex }}
                      />
                      <span
                        class="vl-pal-dot shape-circle"
                        style={{ backgroundColor: pal.secondaryHex }}
                      />
                      <span
                        class="vl-pal-dot shape-circle"
                        style={{
                          backgroundColor: pal.light.surfaces.base,
                          border: '1px solid var(--divider-strong)',
                        }}
                        title={messages.palettePicker.lightPaperBgTitle}
                      />
                    </span>
                    <span class="vl-pal-info">
                      <strong class="vl-pal-name">{palName(pal.id, pal.name)}</strong>
                      {!compact && (
                        <small class="vl-pal-sub">{palSubtitle(pal.id, pal.subtitle)}</small>
                      )}
                    </span>
                    {active && <VlIcon name="check" size={12} className="vl-pal-check" />}
                  </button>
                )
              })}
            </div>

            {showMonet && showSystemAccent && (
              <div class="vl-pp-special-row">
                <button
                  type="button"
                  class={cx(
                    'vl-pal-special-card shape-rect',
                    paletteId === 'monet' && monetFollowSystem && 'active',
                  )}
                  onClick={(e) => themeActions.setMonetFollowSystem(true, rawEvent<MouseEvent>(e))}
                >
                  <VlIcon name="monitor" size={13} className="vl-pal-special-icon" />
                  <span class="vl-pal-name">{messages.palettePicker.systemPaletteTitle}</span>
                  <span
                    class="vl-pal-dot shape-circle"
                    style={{ backgroundColor: systemAccentHex ?? effectiveMonetSeed }}
                  />
                </button>
                <button
                  type="button"
                  class={cx(
                    'vl-pal-special-card shape-rect',
                    paletteId === 'monet' && !monetFollowSystem && 'active',
                  )}
                  onClick={(e) =>
                    themeActions.setMonetSeed(monetSeed, monetHarmony, rawEvent<MouseEvent>(e))
                  }
                >
                  <VlIcon name="palette" size={13} className="vl-pal-special-icon" />
                  <span class="vl-pal-name">{messages.palettePicker.customPaletteTitle}</span>
                  <span
                    class="vl-pal-dot shape-circle"
                    style={{ backgroundColor: monetSeed }}
                  />
                </button>
              </div>
            )}
          </section>

          {showMonet && (
            <section class="vl-pp-sec">
              <div class="vl-pp-head">
                <span class="vl-pp-title">{messages.palettePicker.monetTitle}</span>
                <button
                  type="button"
                  class={cx('vl-pp-chip shape-pill', paletteId === 'monet' && 'active')}
                  onClick={(e) => themeActions.setPalette('monet', rawEvent<MouseEvent>(e))}
                >
                  {paletteId === 'monet'
                    ? messages.palettePicker.monetActive
                    : messages.palettePicker.enableMonet}
                </button>
              </div>

              <div class={cx('vl-monet-box shape-rect', paletteId === 'monet' && 'active')}>
                <div class="vl-monet-row">
                  <label
                    class="vl-seed-picker shape-rect"
                    title={messages.palettePicker.pickSeedTitle}
                  >
                    <input
                      type="color"
                      class="vl-color-native"
                      value={monetSeed}
                      aria-label={messages.palettePicker.pickSeedAria}
                      onInput={(e) =>
                        themeActions.setMonetSeed(
                          (e.target as HTMLInputElement).value,
                          monetHarmony,
                        )
                      }
                    />
                    <span
                      class="vl-seed-swatch shape-circle"
                      style={{ backgroundColor: monetSeed }}
                    />
                    <span class="vl-seed-label">{messages.palettePicker.seedLabel}</span>
                  </label>

                  <div class="vl-input-box" style={{ flex: 1, minWidth: '96px' }}>
                    <input
                      type="text"
                      class="vl-input-native"
                      value={hexDraft.value}
                      aria-label={messages.palettePicker.seedHexAria}
                      placeholder="#FA871E"
                      onInput={(e) => {
                        hexDraft.value = (e.target as HTMLInputElement).value
                      }}
                      onBlur={applyHexDraft}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          applyHexDraft()
                        }
                      }}
                    />
                  </div>

                  <div class="vl-monet-quick">
                    {MONET_SWATCHES.map((sw) => (
                      <button
                        key={sw}
                        type="button"
                        class={cx(
                          'vl-mini-swatch shape-circle',
                          monetSeed === sw && paletteId === 'monet' && 'active',
                        )}
                        style={{ backgroundColor: sw }}
                        title={messages.palettePicker.useSeedTitle(sw)}
                        onClick={(e) =>
                          themeActions.setMonetSeed(sw, monetHarmony, rawEvent<MouseEvent>(e))
                        }
                      />
                    ))}
                  </div>
                </div>

                <div class="vl-harmony-row">
                  <span class="vl-harmony-label">{messages.palettePicker.harmonyLabel}</span>
                  <div class="vl-harmony-tabs">
                    {MONET_HARMONY_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        class={cx('vl-harmony-btn shape-rect', monetHarmony === opt.id && 'active')}
                        title={harmonyHint(opt.id, opt.hint)}
                        onClick={(e) =>
                          themeActions.setMonetHarmony(opt.id, rawEvent<MouseEvent>(e))
                        }
                      >
                        {harmonyLabel(opt.id, opt.label)}
                      </button>
                    ))}
                  </div>
                </div>

                <div class="vl-monet-preview">
                  <span class="vl-pv-chip shape-pill">
                    <span
                      class="vl-pv-dot shape-circle"
                      style={{ backgroundColor: monetPreview.light.primary.base }}
                    />
                    <span>
                      {messages.palettePicker.primaryChip(monetPreview.light.primary.base)}
                    </span>
                  </span>
                  <span class="vl-pv-chip shape-pill">
                    <span
                      class="vl-pv-dot shape-circle"
                      style={{ backgroundColor: monetPreview.light.secondary.base }}
                    />
                    <span>
                      {messages.palettePicker.secondaryChip(monetPreview.light.secondary.base)}
                    </span>
                  </span>
                  <span class="vl-pv-chip shape-pill">
                    <span
                      class="vl-pv-dot shape-circle"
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

          {showPride && (
            <section class="vl-pp-sec">
              <div class="vl-pp-head">
                <span class="vl-pp-title">{messages.palettePicker.prideTitle}</span>
                <span class="vl-pp-meta">
                  {messages.palettePicker.prideMeta(resolvedPridePalettes.length)}
                </span>
              </div>
              <div class={cx('vl-pp-grid', compact ? 'cols-2' : 'cols-3')}>
                {resolvedPridePalettes.map((pal) => {
                  const active = paletteId === pal.id
                  const stripes: string[] = pal.swatches ?? [pal.primaryHex, pal.secondaryHex]
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      class={cx('vl-pal-card shape-rect', active && 'active')}
                      style={{ '--pal-p': pal.primaryHex }}
                      onClick={(e) => themeActions.setPalette(pal.id, rawEvent<MouseEvent>(e))}
                    >
                      <span class="vl-flag-strip shape-rect" aria-hidden="true">
                        {stripes.map((hex: string, idx: number) => (
                          <span
                            key={idx}
                            class="vl-flag-band"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                      <span class="vl-pal-info">
                        <strong class="vl-pal-name">{palName(pal.id, pal.name)}</strong>
                        {!compact && (
                          <small class="vl-pal-sub">{palSubtitle(pal.id, pal.subtitle)}</small>
                        )}
                      </span>
                      {active && <VlIcon name="check" size={12} className="vl-pal-check" />}
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          {showSurface && (
            <section class="vl-pp-sec">
              <div class="vl-pp-head">
                <span class="vl-pp-title">{messages.palettePicker.surfaceModeTitle}</span>
              </div>
              <VlSegmentedControl
                modelValue={surfaceMode}
                options={SURFACE_MODE_OPTIONS}
                variant="morph-grid"
                columns={3}
                fullWidth
                size="sm"
                onChange={(m: SurfaceMode, ev?: MouseEvent) =>
                  themeActions.setSurfaceMode(m, ev ? rawEvent<MouseEvent>(ev) : undefined)
                }
              />
            </section>
          )}
        </div>
      )
    }
  },
})
