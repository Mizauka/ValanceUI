import { useMemo, useSyncExternalStore } from 'react'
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

interface ThemeSnapshot {
  themePreference: ThemePreference
  resolvedTheme: ResolvedTheme
  accentScheme: AccentScheme
  paletteId: string
  monetSeed: string
  monetHarmony: MonetHarmonyMode
  monetHueShift: number
  monetFollowSystem: boolean
  systemAccentHex: string | null
  surfaceMode: SurfaceMode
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

let state: ThemeSnapshot = {
  themePreference: 'system',
  resolvedTheme: 'light',
  accentScheme: 'default',
  paletteId: 'valance',
  monetSeed: '#FA871E',
  monetHarmony: 'counterpoint',
  monetHueShift: 148,
  monetFollowSystem: false,
  systemAccentHex: null,
  surfaceMode: 'monet',
}

let initialized = false
let mediaQuery: MediaQueryList | null = null
const listeners = new Set<() => void>()

function emit(): void {
  state = { ...state }
  for (const l of listeners) l()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot(): ThemeSnapshot {
  return state
}

function getEffectiveMonetSeed(): string {
  return state.monetFollowSystem && state.systemAccentHex ? state.systemAccentHex : state.monetSeed
}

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

function safeGetStorage(key: string): string | null {
  if (typeof localStorage === 'undefined' || typeof localStorage?.getItem !== 'function') return null
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function applyPaletteVars(): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.dataset.palette = state.paletteId
  root.dataset.surfaceMode = state.surfaceMode
  const tokens = resolvePaletteTokens(
    state.paletteId,
    state.resolvedTheme,
    state.accentScheme,
    getEffectiveMonetSeed(),
    state.monetHarmony,
    state.surfaceMode,
  )
  for (const k of MANAGED_CSS_VARS) {
    if (!tokens || !(k in tokens)) {
      root.style.removeProperty(k)
    }
  }
  if (!tokens) {
    syncMetaThemeColor(state.resolvedTheme)
    return
  }
  for (const [k, v] of Object.entries(tokens)) {
    root.style.setProperty(k, v)
  }
  syncMetaThemeColor(state.resolvedTheme, tokens['--bg-titlebar'])
}

function commitPreference(pref: ThemePreference, save = true): void {
  const nextResolved = computeResolved(pref)
  state = { ...state, themePreference: pref, resolvedTheme: nextResolved }
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = nextResolved
    applyPaletteVars()
  }
  if (save) safeSetStorage(activeConfig.themeStorageKey, pref)
  emit()
}

function commitAccent(scheme: AccentScheme, save = true): void {
  state = { ...state, accentScheme: scheme }
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.accent = scheme
    applyPaletteVars()
  }
  if (save) safeSetStorage(activeConfig.accentStorageKey, scheme)
  emit()
}

function commitPalette(id: string, save = true): void {
  const valid = id === 'monet' || ALL_PRESET_PALETTES.some((p) => p.id === id)
  const nextId = valid ? id : 'valance'
  state = { ...state, paletteId: nextId }
  applyPaletteVars()
  if (save) safeSetStorage(activeConfig.paletteStorageKey, nextId)
  emit()
}

function commitSurfaceMode(mode: SurfaceMode, save = true): void {
  const next: SurfaceMode = mode === 'simple' || mode === 'oled' ? mode : 'monet'
  state = { ...state, surfaceMode: next }
  applyPaletteVars()
  if (save) safeSetStorage(activeConfig.surfaceModeStorageKey, next)
  emit()
}

export function runRipple(
  updateDom: () => void,
  event?: MouseEvent | { clientX: number; clientY: number },
): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    updateDom()
    return
  }
  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const startVT = (
    document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } }
  ).startViewTransition

  if (prefersReduced || typeof startVT !== 'function') {
    updateDom()
    return
  }

  const x = event ? event.clientX : window.innerWidth / 2
  const y = event ? event.clientY : window.innerHeight / 2
  const maxR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  const root = document.documentElement
  root.style.setProperty('--ripple-x', `${x}px`)
  root.style.setProperty('--ripple-y', `${y}px`)
  root.style.setProperty('--ripple-radius', `${Math.ceil(maxR)}px`)
  root.dataset.vtKind = 'ripple'

  try {
    const vt = startVT.call(document, updateDom)
    vt.finished.finally(() => {
      if (root.dataset.vtKind === 'ripple') {
        delete root.dataset.vtKind
      }
    })
  } catch {
    delete root.dataset.vtKind
    updateDom()
  }
}

function initThemeMode(): void {
  if (initialized) return
  initialized = true

  const savedTheme = safeGetStorage(activeConfig.themeStorageKey)
  const savedAccent = safeGetStorage(activeConfig.accentStorageKey)
  const savedPalette = safeGetStorage(activeConfig.paletteStorageKey)
  const savedSeed = safeGetStorage(activeConfig.monetSeedStorageKey)
  const savedHarmony = safeGetStorage(activeConfig.monetHarmonyStorageKey)
  const savedShift = safeGetStorage(activeConfig.monetHueShiftStorageKey)
  const savedFollow = safeGetStorage(activeConfig.monetFollowSystemStorageKey)
  const savedSurface = safeGetStorage(activeConfig.surfaceModeStorageKey)

  const pref: ThemePreference =
    savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system'
      ? savedTheme
      : activeConfig.defaultTheme
  const accent: AccentScheme =
    savedAccent === 'swapped' || savedAccent === 'default' ? savedAccent : activeConfig.defaultAccent
  const harmony: MonetHarmonyMode =
    savedHarmony === 'counterpoint' || savedHarmony === 'botanical' || savedHarmony === 'prism'
      ? savedHarmony
      : activeConfig.defaultMonetHarmony
  const surface: SurfaceMode =
    savedSurface === 'monet' || savedSurface === 'simple' || savedSurface === 'oled'
      ? savedSurface
      : activeConfig.defaultSurfaceMode
  const palette =
    savedPalette && (savedPalette === 'monet' || ALL_PRESET_PALETTES.some((p) => p.id === savedPalette))
      ? savedPalette
      : activeConfig.defaultPalette

  state = {
    themePreference: pref,
    resolvedTheme: computeResolved(pref),
    accentScheme: accent,
    paletteId: palette,
    monetSeed: savedSeed ? normalizeHex(savedSeed) : '#FA871E',
    monetHarmony: harmony,
    monetHueShift: savedShift && !Number.isNaN(Number(savedShift)) ? Number(savedShift) : 148,
    monetFollowSystem:
      savedFollow === '1' || savedFollow === 'true'
        ? true
        : savedFollow === '0' || savedFollow === 'false'
          ? false
          : activeConfig.defaultMonetFollowSystem,
    systemAccentHex: null,
    surfaceMode: surface,
  }

  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = state.resolvedTheme
    document.documentElement.dataset.accent = state.accentScheme
    applyPaletteVars()
  }

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    mediaQuery.addEventListener?.('change', () => {
      if (state.themePreference === 'system') {
        commitPreference('system', false)
      }
    })
  }
}

export function createThemeInitScript(options?: ThemeModeOptions): string {
  const cfg = { ...activeConfig, ...options }
  return `(() => {
  try {
    const pref = localStorage.getItem(${JSON.stringify(cfg.themeStorageKey)}) || ${JSON.stringify(cfg.defaultTheme)};
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const resolved = pref === 'dark' || pref === 'light' ? pref : (prefersDark ? 'dark' : 'light');
    document.documentElement.dataset.theme = resolved;
    const accent = localStorage.getItem(${JSON.stringify(cfg.accentStorageKey)}) || ${JSON.stringify(cfg.defaultAccent)};
    document.documentElement.dataset.accent = accent === 'swapped' ? 'swapped' : 'default';
    const surface = localStorage.getItem(${JSON.stringify(cfg.surfaceModeStorageKey)}) || ${JSON.stringify(cfg.defaultSurfaceMode)};
    document.documentElement.dataset.surfaceMode = surface;
  } catch {}
})();`
}

export function useThemeMode(options?: ThemeModeOptions) {
  if (options) configureThemeMode(options)
  initThemeMode()

  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  const effectiveMonetSeed = snap.monetFollowSystem && snap.systemAccentHex ? snap.systemAccentHex : snap.monetSeed

  const activePalette = useMemo<PaletteDefinition>(
    () => getPaletteById(snap.paletteId, effectiveMonetSeed, snap.monetHarmony),
    [snap.paletteId, effectiveMonetSeed, snap.monetHarmony],
  )

  return {
    themePreference: snap.themePreference,
    resolvedTheme: snap.resolvedTheme,
    accentScheme: snap.accentScheme,
    paletteId: snap.paletteId,
    monetSeed: snap.monetSeed,
    monetHarmony: snap.monetHarmony,
    monetHueShift: snap.monetHueShift,
    monetFollowSystem: snap.monetFollowSystem,
    systemAccentHex: snap.systemAccentHex,
    effectiveMonetSeed,
    surfaceMode: snap.surfaceMode,
    activePalette,
    activeLightBgHex:
      snap.surfaceMode !== 'monet'
        ? '#FFFFFF'
        : snap.paletteId === 'valance'
          ? '#FDFCF9'
          : activePalette.light.surfaces.base,
    activeDarkBgHex:
      snap.surfaceMode === 'oled'
        ? '#000000'
        : snap.surfaceMode === 'simple'
          ? '#141414'
          : snap.paletteId === 'valance'
            ? '#273033'
            : activePalette.dark.surfaces.base,
    setThemePreference: (pref: ThemePreference, event?: MouseEvent) =>
      runRipple(() => commitPreference(pref, true), event),
    setAccentScheme: (scheme: AccentScheme, event?: MouseEvent) =>
      runRipple(() => commitAccent(scheme, true), event),
    setPalette: (id: string, event?: MouseEvent) =>
      runRipple(() => commitPalette(id, true), event),
    setSurfaceMode: (mode: SurfaceMode, event?: MouseEvent) =>
      runRipple(() => commitSurfaceMode(mode, true), event),
    setSecondaryStrategy: (mode: MonetHarmonyMode, event?: MouseEvent) =>
      runRipple(() => {
        state = { ...state, monetHarmony: mode }
        safeSetStorage(activeConfig.monetHarmonyStorageKey, mode)
        applyPaletteVars()
        emit()
      }, event),
    setMonetSeed: (seedHex: string, harmonyOrShift?: MonetHarmonyMode | number, event?: MouseEvent) =>
      runRipple(() => {
        const clean = normalizeHex(seedHex)
        const nextHarmony = typeof harmonyOrShift === 'string' ? harmonyOrShift : state.monetHarmony
        const nextShift = typeof harmonyOrShift === 'number' ? harmonyOrShift : state.monetHueShift
        state = { ...state, paletteId: 'monet', monetSeed: clean, monetHarmony: nextHarmony, monetHueShift: nextShift }
        safeSetStorage(activeConfig.paletteStorageKey, 'monet')
        safeSetStorage(activeConfig.monetSeedStorageKey, clean)
        safeSetStorage(activeConfig.monetHarmonyStorageKey, nextHarmony)
        safeSetStorage(activeConfig.monetHueShiftStorageKey, String(nextShift))
        applyPaletteVars()
        emit()
      }, event),
    setMonetFollowSystem: async (follow: boolean, event?: MouseEvent) => {
      let fetched = state.systemAccentHex
      if (follow && activeConfig.onFetchSystemAccent) {
        try {
          const res = await activeConfig.onFetchSystemAccent()
          if (res) fetched = normalizeHex(res)
        } catch {
          // ignore
        }
      }
      runRipple(() => {
        state = { ...state, monetFollowSystem: follow, systemAccentHex: fetched }
        safeSetStorage(activeConfig.monetFollowSystemStorageKey, follow ? '1' : '0')
        applyPaletteVars()
        emit()
      }, event)
    },
    updateSystemAccentColor: (hex: string | null) => {
      state = { ...state, systemAccentHex: hex ? normalizeHex(hex) : null }
      applyPaletteVars()
      emit()
    },
    setMonetHarmony: (harmony: MonetHarmonyMode, event?: MouseEvent) =>
      runRipple(() => {
        state = { ...state, monetHarmony: harmony }
        safeSetStorage(activeConfig.monetHarmonyStorageKey, harmony)
        applyPaletteVars()
        emit()
      }, event),
    setMonetHueShift: (hueShift: number, event?: MouseEvent) =>
      runRipple(() => {
        state = { ...state, monetHueShift: hueShift }
        safeSetStorage(activeConfig.monetHueShiftStorageKey, String(hueShift))
        applyPaletteVars()
        emit()
      }, event),
    toggleTheme: (event?: MouseEvent) => {
      const next: ThemePreference = state.resolvedTheme === 'dark' ? 'light' : 'dark'
      runRipple(() => commitPreference(next, true), event)
    },
    toggleAccent: (event?: MouseEvent) => {
      const next: AccentScheme = state.accentScheme === 'swapped' ? 'default' : 'swapped'
      runRipple(() => commitAccent(next, true), event)
    },
    runRipple,
  }
}
