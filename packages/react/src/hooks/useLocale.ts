import { useMemo, useSyncExternalStore } from 'react'
import {
  VL_MESSAGES,
  type LocalePreference,
  type ValanceLocale,
  type VlLocaleMessages,
} from '../locales/messages'

export type { LocalePreference, ValanceLocale, VlLocaleMessages }

export interface LocaleConfigOptions {
  storageKey?: string
  defaultPreference?: LocalePreference
  syncHtmlLang?: boolean
}

export interface LocaleSelectOption {
  value: LocalePreference
  label: string
  nativeLabel: string
  shortLabel: string
}

interface LocaleSnapshot {
  preference: LocalePreference
  locale: ValanceLocale
}

const activeConfig: Required<LocaleConfigOptions> = {
  storageKey: 'valance-locale-preference',
  defaultPreference: 'system',
  syncHtmlLang: true,
}

let snapshot: LocaleSnapshot = {
  preference: 'system',
  locale: 'zh-CN',
}

let initialized = false
let langListenerAttached = false
const listeners = new Set<() => void>()

function emit() {
  snapshot = { ...snapshot }
  for (const l of listeners) l()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot() {
  return snapshot
}

export function normalizeValanceLocale(tag: string | null | undefined): ValanceLocale | null {
  if (!tag) return null
  const lower = tag.trim().toLowerCase()
  if (!lower) return null
  if (
    /^zh\b.*(tw|hk|mo|hant)/.test(lower) ||
    lower === 'zh-tw' ||
    lower === 'zh-hk' ||
    lower === 'zh-mo' ||
    lower === 'zh_tw'
  ) {
    return 'zh-TW'
  }
  if (lower.startsWith('zh')) return 'zh-CN'
  if (lower.startsWith('ja')) return 'ja'
  if (lower.startsWith('en')) return 'en'
  return null
}

export function detectBrowserLocale(): ValanceLocale {
  if (typeof navigator === 'undefined') return 'zh-CN'
  const candidates = [
    ...(Array.isArray(navigator.languages) ? navigator.languages : []),
    navigator.language,
  ].filter(Boolean)
  for (const cand of candidates) {
    const matched = normalizeValanceLocale(cand)
    if (matched) return matched
  }
  return 'zh-CN'
}

function safeReadStorage(key: string): string | null {
  if (typeof localStorage === 'undefined' || typeof localStorage?.getItem !== 'function') return null
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeWriteStorage(key: string, val: string): void {
  if (typeof localStorage === 'undefined' || typeof localStorage?.setItem !== 'function') return
  try {
    localStorage.setItem(key, val)
  } catch {
    // ignore
  }
}

function computeResolvedLocale(pref: LocalePreference): ValanceLocale {
  return pref === 'system' ? detectBrowserLocale() : pref
}

function syncHtmlLang(locale: ValanceLocale): void {
  if (!activeConfig.syncHtmlLang || typeof document === 'undefined') return
  document.documentElement.lang = locale
}

function isValidLocalePreference(val: string | null): val is LocalePreference {
  return val === 'system' || val === 'zh-CN' || val === 'zh-TW' || val === 'en' || val === 'ja'
}

export function configureLocale(options: LocaleConfigOptions): void {
  Object.assign(activeConfig, options)
}

export function initLocale(): void {
  if (initialized) return
  initialized = true
  const stored = safeReadStorage(activeConfig.storageKey)
  const initialPref: LocalePreference = isValidLocalePreference(stored)
    ? stored
    : activeConfig.defaultPreference
  const resolved = computeResolvedLocale(initialPref)
  snapshot = { preference: initialPref, locale: resolved }
  syncHtmlLang(resolved)

  if (!langListenerAttached && typeof window !== 'undefined') {
    langListenerAttached = true
    window.addEventListener('languagechange', () => {
      if (snapshot.preference === 'system') {
        const next = computeResolvedLocale('system')
        snapshot = { preference: 'system', locale: next }
        syncHtmlLang(next)
        emit()
      }
    })
  }
}

export function getActiveLocale(): ValanceLocale {
  initLocale()
  return snapshot.locale
}

export function getVlMessages(loc?: ValanceLocale): VlLocaleMessages {
  return VL_MESSAGES[loc ?? getActiveLocale()]
}

export function getLocalizedShapeLabel(shapeId: string, loc?: ValanceLocale): string {
  const m = getVlMessages(loc)
  return m.shapes[shapeId] ?? shapeId
}

export function getLocalizedIconGroupLabel(groupId: string, loc?: ValanceLocale): string {
  const m = getVlMessages(loc)
  return (m.iconGroups as Record<string, string>)[groupId] ?? groupId
}

export function getLocalizedPaletteName(paletteId: string, fallbackName = '', loc?: ValanceLocale): string {
  const m = getVlMessages(loc)
  return m.palettePicker.palettes[paletteId]?.name ?? fallbackName
}

export function getLocalizedPaletteSubtitle(paletteId: string, fallbackSubtitle = '', loc?: ValanceLocale): string {
  const m = getVlMessages(loc)
  return m.palettePicker.palettes[paletteId]?.subtitle ?? fallbackSubtitle
}

export function createLocaleInitScript(options?: LocaleConfigOptions): string {
  const cfg = { ...activeConfig, ...options }
  return `(() => {
  try {
    const pref = localStorage.getItem(${JSON.stringify(cfg.storageKey)}) || ${JSON.stringify(cfg.defaultPreference)};
    if (pref === 'zh-CN' || pref === 'zh-TW' || pref === 'en' || pref === 'ja') {
      document.documentElement.lang = pref;
      return;
    }
    const raw = String((navigator.languages && navigator.languages[0]) || navigator.language || 'zh-CN').toLowerCase();
    document.documentElement.lang = raw.startsWith('ja') ? 'ja' : /zh.*(tw|hk|mo|hant)/.test(raw) ? 'zh-TW' : raw.startsWith('zh') ? 'zh-CN' : 'en';
  } catch {}
})();`
}

export function useLocale() {
  initLocale()
  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  const messages = VL_MESSAGES[snap.locale]

  const localeOptions = useMemo<LocaleSelectOption[]>(() => {
    const names = messages.localeNames
    return [
      { value: 'system', label: names.system, nativeLabel: names.system, shortLabel: 'AUTO' },
      { value: 'zh-CN', label: '简体中文', nativeLabel: '简体中文', shortLabel: '简' },
      { value: 'zh-TW', label: '繁體中文', nativeLabel: '繁體中文', shortLabel: '繁' },
      { value: 'en', label: 'English', nativeLabel: 'English', shortLabel: 'EN' },
      { value: 'ja', label: '日本語', nativeLabel: '日本語', shortLabel: 'JP' },
    ]
  }, [messages])

  const setLocale = (pref: LocalePreference) => {
    const next = computeResolvedLocale(pref)
    snapshot = { preference: pref, locale: next }
    syncHtmlLang(next)
    safeWriteStorage(activeConfig.storageKey, pref)
    emit()
  }

  return {
    localePreference: snap.preference,
    resolvedLocale: snap.locale,
    locale: snap.locale,
    messages,
    localeOptions,
    setLocale,
    setLocalePreference: setLocale,
    getLocalizedPaletteName: (paletteId: string, fallbackName = '') =>
      getLocalizedPaletteName(paletteId, fallbackName, snap.locale),
    getLocalizedPaletteSubtitle: (paletteId: string, fallbackSubtitle = '') =>
      getLocalizedPaletteSubtitle(paletteId, fallbackSubtitle, snap.locale),
    getLocalizedShapeName: (shapeId: string, fallbackLabel = '') =>
      messages.shapes[shapeId] ?? (fallbackLabel || shapeId),
    getLocalizedIconGroupName: (groupId: string) =>
      getLocalizedIconGroupLabel(groupId, snap.locale),
    cycleLocale: (includeSystem = false): ValanceLocale => {
      const order: LocalePreference[] = includeSystem
        ? ['system', 'zh-CN', 'zh-TW', 'en', 'ja']
        : ['zh-CN', 'zh-TW', 'en', 'ja']
      const current = includeSystem ? snapshot.preference : snapshot.locale
      const idx = order.indexOf(current)
      const next = order[(idx + 1) % order.length] ?? 'zh-CN'
      setLocale(next)
      return snapshot.locale
    },
  }
}
