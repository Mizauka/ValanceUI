import { computed, signal } from '../kernel/signal'
import {
  ALL_PRESET_PALETTES,
  MANAGED_CSS_VARS,
  getPaletteById,
  normalizeHex,
  resolvePaletteTokens,
  type MonetHarmonyMode,
  type PaletteDefinition,
  type SurfaceMode,
} from '../styles/colorEngine'

export type ThemePreference = 'system' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'
export type AccentScheme = 'default' | 'swapped'
export type { SurfaceMode }

export interface ThemeModeOptions {
  themeStorageKey?: string
  accentStorageKey?: string
  paletteStorageKey?: string
  monetSeedStorageKey?: string
  monetHarmonyStorageKey?: string
  monetHueShiftStorageKey?: string
  monetFollowSystemStorageKey?: string
  surfaceModeStorageKey?: string
  defaultTheme?: ThemePreference
  defaultAccent?: AccentScheme
  defaultPalette?: string
  defaultMonetHarmony?: MonetHarmonyMode
  defaultMonetFollowSystem?: boolean
  defaultSurfaceMode?: SurfaceMode
  onFetchSystemAccent?: () => Promise<string | null> | string | null
  syncMetaThemeColor?: boolean
}

interface InternalThemeConfig {
  themeStorageKey: string
  accentStorageKey: string
  paletteStorageKey: string
  monetSeedStorageKey: string
  monetHarmonyStorageKey: string
  monetHueShiftStorageKey: string
  monetFollowSystemStorageKey: string
  surfaceModeStorageKey: string
  defaultTheme: ThemePreference
  defaultAccent: AccentScheme
  defaultPalette: string
  defaultMonetHarmony: MonetHarmonyMode
  defaultMonetFollowSystem: boolean
  defaultSurfaceMode: SurfaceMode
  onFetchSystemAccent?: () => Promise<string | null> | string | null
  syncMetaThemeColor: boolean
}

const activeConfig: InternalThemeConfig = {
  themeStorageKey: 'valance-theme-preference',
  accentStorageKey: 'valance-accent-scheme',
  paletteStorageKey: 'valance-palette-id',
  monetSeedStorageKey: 'valance-monet-seed',
  monetHarmonyStorageKey: 'valance-monet-harmony',
  monetHueShiftStorageKey: 'valance-monet-hue-shift',
  monetFollowSystemStorageKey: 'valance-monet-follow-system',
  surfaceModeStorageKey: 'valance-surface-mode',
  defaultTheme: 'system',
  defaultAccent: 'default',
  defaultPalette: 'valance',
  defaultMonetHarmony: 'counterpoint',
  defaultMonetFollowSystem: false,
  defaultSurfaceMode: 'monet',
  onFetchSystemAccent: undefined,
  syncMetaThemeColor: true,
}

export const themePreferenceSignal = signal<ThemePreference>('system')
export const resolvedThemeSignal = signal<ResolvedTheme>('light')
export const accentSchemeSignal = signal<AccentScheme>('default')
export const paletteIdSignal = signal<string>('valance')
export const monetSeedSignal = signal<string>('#FA871E')
export const monetHarmonySignal = signal<MonetHarmonyMode>('counterpoint')
export const monetHueShiftSignal = signal<number>(148)
export const monetFollowSystemSignal = signal<boolean>(false)
export const systemAccentHexSignal = signal<string | null>(null)
export const surfaceModeSignal = signal<SurfaceMode>('monet')

let initialized = false
let mediaQuery: MediaQueryList | null = null

export const effectiveMonetSeedSignal = computed(() =>
  monetFollowSystemSignal.value && systemAccentHexSignal.value
    ? systemAccentHexSignal.value
    : monetSeedSignal.value,
)

export const activePaletteSignal = computed<PaletteDefinition>(() =>
  getPaletteById(paletteIdSignal.value, effectiveMonetSeedSignal.value, monetHarmonySignal.value),
)

export const activeLightBgHexSignal = computed(() => {
  if (surfaceModeSignal.value !== 'monet') return '#FFFFFF'
  return paletteIdSignal.value === 'valance'
    ? '#FDFCF9'
    : activePaletteSignal.value.light.surfaces.base
})

export const activeDarkBgHexSignal = computed(() => {
  if (surfaceModeSignal.value === 'oled') return '#000000'
  if (surfaceModeSignal.value === 'simple') return '#141414'
  return paletteIdSignal.value === 'valance'
    ? '#273033'
    : activePaletteSignal.value.dark.surfaces.base
})

export function configureThemeMode(options: ThemeModeOptions): void {
  Object.assign(activeConfig, options)
}

function computeResolved(pref: ThemePreference): ResolvedTheme {
  if (pref === 'light' || pref === 'dark') return pref
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return 'light'
}

function syncMetaThemeColor(resolved: ResolvedTheme, customTitlebar?: string): void {
  if (!activeConfig.syncMetaThemeColor || typeof document === 'undefined') return
  const meta = document.querySelector('meta[name="theme-color"]')
  if (!meta) return
  meta.setAttribute('content', customTitlebar ?? (resolved === 'dark' ? '#1D2427' : '#F5F4EF'))
}

function safeSetStorage(key: string, val: string): void {
  if (typeof localStorage !== 'undefined' && typeof localStorage?.setItem === 'function') {
    try {
      localStorage.setItem(key, val)
    } catch {
      // ignore storage errors
    }
  }
}

function applyPaletteVars(): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.dataset.palette = paletteIdSignal.peek()
  root.dataset.surfaceMode = surfaceModeSignal.peek()
  const tokens = resolvePaletteTokens(
    paletteIdSignal.peek(),
    resolvedThemeSignal.peek(),
    accentSchemeSignal.peek(),
    effectiveMonetSeedSignal.peek(),
    monetHarmonySignal.peek(),
    surfaceModeSignal.peek(),
  )
  for (const k of MANAGED_CSS_VARS) {
    if (!tokens || !(k in tokens)) {
      root.style.removeProperty(k)
    }
  }
  if (!tokens) {
    syncMetaThemeColor(resolvedThemeSignal.peek())
    return
  }
  for (const [k, v] of Object.entries(tokens)) {
    root.style.setProperty(k, v)
  }
  syncMetaThemeColor(resolvedThemeSignal.peek(), tokens['--bg-titlebar'])
}

function commitPreference(pref: ThemePreference, save = true): void {
  themePreferenceSignal.value = pref
  const nextResolved = computeResolved(pref)
  resolvedThemeSignal.value = nextResolved

  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = nextResolved
    applyPaletteVars()
  }
  if (save) {
    safeSetStorage(activeConfig.themeStorageKey, pref)
  }
}

function commitAccent(scheme: AccentScheme, save = true): void {
  accentSchemeSignal.value = scheme
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.accent = scheme
    applyPaletteVars()
  }
  if (save) {
    safeSetStorage(activeConfig.accentStorageKey, scheme)
  }
}

function commitPalette(nextId: string, save = true): void {
  paletteIdSignal.value = nextId
  applyPaletteVars()
  if (save) {
    safeSetStorage(activeConfig.paletteStorageKey, nextId)
  }
}

function commitSurfaceMode(nextMode: SurfaceMode, save = true): void {
  surfaceModeSignal.value = nextMode
  applyPaletteVars()
  if (save) {
    safeSetStorage(activeConfig.surfaceModeStorageKey, nextMode)
  }
}

function commitSecondaryStrategy(harmony: MonetHarmonyMode, save = true): void {
  monetHarmonySignal.value = harmony
  const generated = getPaletteById('monet', effectiveMonetSeedSignal.peek(), monetHarmonySignal.peek())
  if (typeof generated.hueShift === 'number') {
    monetHueShiftSignal.value = generated.hueShift
  }
  applyPaletteVars()
  if (save) {
    safeSetStorage(activeConfig.monetHarmonyStorageKey, harmony)
  }
}

function commitMonet(seed: string, harmony?: MonetHarmonyMode, save = true): void {
  monetSeedSignal.value = normalizeHex(seed)
  monetFollowSystemSignal.value = false
  if (harmony === 'counterpoint' || harmony === 'botanical' || harmony === 'prism') {
    monetHarmonySignal.value = harmony
  }
  paletteIdSignal.value = 'monet'
  const generated = getPaletteById('monet', effectiveMonetSeedSignal.peek(), monetHarmonySignal.peek())
  if (typeof generated.hueShift === 'number') {
    monetHueShiftSignal.value = generated.hueShift
  }
  if (save) {
    safeSetStorage(activeConfig.paletteStorageKey, 'monet')
    safeSetStorage(activeConfig.monetFollowSystemStorageKey, 'false')
  }
  applyPaletteVars()
  if (save) {
    safeSetStorage(activeConfig.monetSeedStorageKey, monetSeedSignal.peek())
    safeSetStorage(activeConfig.monetHarmonyStorageKey, monetHarmonySignal.peek())
  }
}

function commitMonetFollowSystem(follow: boolean, save = true): void {
  monetFollowSystemSignal.value = follow
  paletteIdSignal.value = 'monet'
  const generated = getPaletteById('monet', effectiveMonetSeedSignal.peek(), monetHarmonySignal.peek())
  if (typeof generated.hueShift === 'number') {
    monetHueShiftSignal.value = generated.hueShift
  }
  applyPaletteVars()
  if (save) {
    safeSetStorage(activeConfig.paletteStorageKey, 'monet')
    safeSetStorage(activeConfig.monetFollowSystemStorageKey, follow ? 'true' : 'false')
  }
}

export function runRipple(updateDom: () => void, event?: MouseEvent): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    updateDom()
    return
  }

  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> }
  }
  const canTransition = typeof doc.startViewTransition === 'function'
  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!canTransition || !event || reducedMotion) {
    updateDom()
    return
  }

  const w = window.innerWidth || document.documentElement.clientWidth || 1
  const h = window.innerHeight || document.documentElement.clientHeight || 1

  const hasPointer = Boolean(event.clientX > 0 || event.clientY > 0)
  const x = hasPointer ? event.clientX : w / 2
  const y = hasPointer ? event.clientY : h / 2

  const xPct = `${((x / w) * 100).toFixed(4)}%`
  const yPct = `${((y / h) * 100).toFixed(4)}%`
  const endRadius = `${Math.ceil(Math.hypot(Math.max(x, w - x), Math.max(y, h - y))) + 24}px`

  const root = document.documentElement
  root.style.setProperty('--ripple-x', xPct)
  root.style.setProperty('--ripple-y', yPct)
  root.style.setProperty('--ripple-radius', endRadius)
  root.style.setProperty('--ripple-r', endRadius)
  root.dataset.vtKind = 'ripple'

  const transition = doc.startViewTransition!(() => {
    updateDom()
  })

  transition.finished.finally(() => {
    if (root.dataset.vtKind === 'ripple') {
      delete root.dataset.vtKind
    }
  })
}

function handleSystemChange(): void {
  if (themePreferenceSignal.peek() === 'system') {
    commitPreference('system', false)
  }
}

export function initThemeStore(options?: ThemeModeOptions): void {
  if (options) configureThemeMode(options)

  if (!initialized && typeof window !== 'undefined') {
    initialized = true
    let initialTheme: ThemePreference = activeConfig.defaultTheme
    let initialAccent: AccentScheme = activeConfig.defaultAccent
    let initialPalette = activeConfig.defaultPalette
    let initialSeed = monetSeedSignal.peek()
    let initialHarmony: MonetHarmonyMode = activeConfig.defaultMonetHarmony
    let initialFollowSystem = activeConfig.defaultMonetFollowSystem
    let initialSurfaceMode: SurfaceMode = activeConfig.defaultSurfaceMode

    if (typeof localStorage !== 'undefined' && typeof localStorage?.getItem === 'function') {
      try {
        const savedTheme = localStorage.getItem(activeConfig.themeStorageKey)
        if (savedTheme === 'system' || savedTheme === 'light' || savedTheme === 'dark') {
          initialTheme = savedTheme
        }
        const savedAccent = localStorage.getItem(activeConfig.accentStorageKey)
        if (savedAccent === 'default' || savedAccent === 'swapped') {
          initialAccent = savedAccent
        }
        const savedPalette = localStorage.getItem(activeConfig.paletteStorageKey)
        if (savedPalette && (savedPalette === 'monet' || ALL_PRESET_PALETTES.some((p) => p.id === savedPalette))) {
          initialPalette = savedPalette
        }
        const savedSeed = localStorage.getItem(activeConfig.monetSeedStorageKey)
        if (savedSeed && /^#?[0-9a-fA-F]{3,6}$/.test(savedSeed.trim())) {
          initialSeed = normalizeHex(savedSeed)
        }
        const savedHarmony = localStorage.getItem(activeConfig.monetHarmonyStorageKey)
        if (savedHarmony === 'counterpoint' || savedHarmony === 'botanical' || savedHarmony === 'prism') {
          initialHarmony = savedHarmony
        }
        const savedFollow = localStorage.getItem(activeConfig.monetFollowSystemStorageKey)
        if (savedFollow === 'true' || savedFollow === 'false') {
          initialFollowSystem = savedFollow === 'true'
        }
        const savedSurface = localStorage.getItem(activeConfig.surfaceModeStorageKey)
        if (savedSurface === 'monet' || savedSurface === 'simple' || savedSurface === 'oled') {
          initialSurfaceMode = savedSurface
        }
      } catch {
        // ignore storage errors
      }
    }

    paletteIdSignal.value = initialPalette
    monetSeedSignal.value = initialSeed
    monetHarmonySignal.value = initialHarmony
    monetFollowSystemSignal.value = initialFollowSystem
    surfaceModeSignal.value = initialSurfaceMode
    const initPal = getPaletteById('monet', effectiveMonetSeedSignal.peek(), initialHarmony)
    monetHueShiftSignal.value = initPal.hueShift ?? 148
    commitAccent(initialAccent, false)
    commitPreference(initialTheme, false)

    if (typeof window.matchMedia === 'function') {
      mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', handleSystemChange)
      } else if (typeof (mediaQuery as MediaQueryList).addListener === 'function') {
        ;(mediaQuery as MediaQueryList).addListener(handleSystemChange)
      }
    }
  } else if (options) {
    if (options.defaultTheme !== undefined && themePreferenceSignal.peek() !== options.defaultTheme) {
      commitPreference(options.defaultTheme, false)
    }
    if (options.defaultAccent !== undefined && accentSchemeSignal.peek() !== options.defaultAccent) {
      commitAccent(options.defaultAccent, false)
    }
    if (options.defaultPalette !== undefined && paletteIdSignal.peek() !== options.defaultPalette) {
      commitPalette(options.defaultPalette, false)
    }
    if (options.defaultSurfaceMode !== undefined && surfaceModeSignal.peek() !== options.defaultSurfaceMode) {
      commitSurfaceMode(options.defaultSurfaceMode, false)
    }
  }
}

export const themeActions = {
  setThemePreference(pref: ThemePreference, event?: MouseEvent): void {
    const prevResolved = resolvedThemeSignal.peek()
    const nextResolved = computeResolved(pref)
    if (prevResolved === nextResolved) {
      commitPreference(pref, true)
      return
    }
    runRipple(() => {
      commitPreference(pref, true)
    }, event)
  },

  setAccentScheme(scheme: AccentScheme, event?: MouseEvent): void {
    if (scheme === accentSchemeSignal.peek()) return
    runRipple(() => {
      commitAccent(scheme, true)
    }, event)
  },

  setPalette(id: string, event?: MouseEvent): void {
    if (id === paletteIdSignal.peek()) return
    runRipple(() => {
      commitPalette(id, true)
    }, event)
  },

  setSurfaceMode(mode: SurfaceMode, event?: MouseEvent): void {
    if (mode === surfaceModeSignal.peek()) return
    runRipple(() => {
      commitSurfaceMode(mode, true)
    }, event)
  },

  setSecondaryStrategy(mode: MonetHarmonyMode, event?: MouseEvent): void {
    if (mode === monetHarmonySignal.peek()) return
    runRipple(() => {
      commitSecondaryStrategy(mode, true)
    }, event)
  },

  setMonetSeed(seedHex: string, harmonyOrShift?: MonetHarmonyMode | number, event?: MouseEvent): void {
    const nextHarmony =
      harmonyOrShift === 'counterpoint' || harmonyOrShift === 'botanical' || harmonyOrShift === 'prism'
        ? harmonyOrShift
        : monetHarmonySignal.peek()
    runRipple(() => {
      commitMonet(seedHex, nextHarmony, true)
    }, event)
  },

  updateSystemAccentColor(hex: string | null): void {
    const clean = hex && hex.trim() ? normalizeHex(hex) : null
    if (systemAccentHexSignal.peek() === clean) return
    systemAccentHexSignal.value = clean
    if (paletteIdSignal.peek() === 'monet' && monetFollowSystemSignal.peek()) {
      applyPaletteVars()
    }
  },

  async setMonetFollowSystem(follow: boolean, event?: MouseEvent): Promise<void> {
    if (follow && activeConfig.onFetchSystemAccent) {
      try {
        const fetched = await activeConfig.onFetchSystemAccent()
        if (fetched && fetched.trim()) {
          systemAccentHexSignal.value = normalizeHex(fetched)
        }
      } catch {
        // ignore accent fetch failure
      }
    }
    if (monetFollowSystemSignal.peek() === follow && paletteIdSignal.peek() === 'monet') {
      applyPaletteVars()
      return
    }
    runRipple(() => {
      commitMonetFollowSystem(follow, true)
    }, event)
  },

  setMonetHarmony(harmony: MonetHarmonyMode, event?: MouseEvent): void {
    runRipple(() => {
      commitMonet(monetSeedSignal.peek(), harmony, true)
    }, event)
  },

  setMonetHueShift(hueShift: number, event?: MouseEvent): void {
    const nextHarmony: MonetHarmonyMode =
      hueShift <= 135 ? 'botanical' : hueShift >= 155 ? 'prism' : 'counterpoint'
    themeActions.setMonetHarmony(nextHarmony, event)
  },

  toggleTheme(event?: MouseEvent): void {
    const next: ThemePreference = resolvedThemeSignal.peek() === 'dark' ? 'light' : 'dark'
    themeActions.setThemePreference(next, event)
  },

  toggleAccent(event?: MouseEvent): void {
    const next: AccentScheme = accentSchemeSignal.peek() === 'default' ? 'swapped' : 'default'
    themeActions.setAccentScheme(next, event)
  },
}

export function createThemeInitScript(options?: ThemeModeOptions): string {
  const themeKey = options?.themeStorageKey ?? 'valance-theme-preference'
  const accentKey = options?.accentStorageKey ?? 'valance-accent-scheme'
  const paletteKey = options?.paletteStorageKey ?? 'valance-palette-id'
  const surfaceModeKey = options?.surfaceModeStorageKey ?? 'valance-surface-mode'
  const defaultTheme = options?.defaultTheme ?? 'system'
  const defaultAccent = options?.defaultAccent ?? 'default'
  const defaultPalette = options?.defaultPalette ?? 'valance'
  const defaultSurfaceMode = options?.defaultSurfaceMode ?? 'monet'

  return `(function () {
  try {
    var pref = localStorage.getItem(${JSON.stringify(themeKey)}) || ${JSON.stringify(defaultTheme)};
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var resolved = pref === 'dark' || pref === 'light' ? pref : (prefersDark ? 'dark' : 'light');
    document.documentElement.dataset.theme = resolved;
    var accent = localStorage.getItem(${JSON.stringify(accentKey)}) || ${JSON.stringify(defaultAccent)};
    document.documentElement.dataset.accent = accent === 'swapped' ? 'swapped' : 'default';
    var pal = localStorage.getItem(${JSON.stringify(paletteKey)}) || ${JSON.stringify(defaultPalette)};
    document.documentElement.dataset.palette = pal;
    var surf = localStorage.getItem(${JSON.stringify(surfaceModeKey)}) || ${JSON.stringify(defaultSurfaceMode)};
    document.documentElement.dataset.surfaceMode = (surf === 'simple' || surf === 'oled') ? surf : 'monet';
  } catch (e) {}
})();`
}
