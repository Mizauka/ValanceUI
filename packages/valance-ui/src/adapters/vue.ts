/**
 * Valance UI — Native Vue 3 Adapter (`adaptToVue`) & Vue Composables
 * Bridges `defineVlComponent` + `VlSignal` into idiomatic Vue 3 `defineComponent`,
 * `Teleport`, `provide`/`inject`, and `Ref`/`ComputedRef` composables.
 */

import {
  Comment,
  Fragment,
  Teleport,
  computed as vueComputed,
  customRef,
  defineComponent,
  h,
  inject as vueInject,
  onBeforeUnmount,
  onMounted,
  provide as vueProvide,
  ref as vueRef,
  toValue,
  watch as vueWatch,
  type ComputedRef,
  type DefineSetupFnComponent,
  type MaybeRefOrGetter,
  type Ref,
  type SlotsType,
  type VNodeChild,
} from 'vue'
import {
  DOCK_STYLE_CONTEXT,
  type VlDockStyle,
} from '../components/overlays/vlDockSheetMetrics'
import {
  createElasticPressController,
  type VlElasticMotion,
} from '../controllers/elasticPressController'
import { createExpandableHeaderController } from '../controllers/expandableHeaderController'
import {
  DEFAULT_MOTION_OVERLAY_CONTEXT,
  MOTION_OVERLAY_CONTEXT,
  type VlMotionOverlayContext,
} from '../controllers/motionOverlayController'
import {
  createNavScrubController,
  type NavContainerFollowConfig,
  type NavScrubGestureOptions,
  type NavScrubItemMetric,
} from '../controllers/navScrubController'
import {
  createPushDrawerController,
  easeNonlinear,
} from '../controllers/pushDrawerController'
import {
  createSplitResizeController,
  type SplitResizeOptions,
} from '../controllers/splitResizeController'
import {
  createWidthTransitionController,
  type WidthTransitionOptions,
} from '../controllers/widthTransitionController'
import {
  createComponentWatcher,
  createModelBinding,
  normalizePropsConfig,
  resolvePropDefault,
  toCamelCase,
  toKebabCase,
  type VlComponentSpec,
  type VlSetupContext,
} from '../kernel/component'
import type { VlContextKey } from '../kernel/context'
import {
  signal,
  unwrapValue,
  withTracking,
  type VlReadonlySignal,
  type VlSignal,
} from '../kernel/signal'
import {
  hostSlot,
  type VlChild,
  type VlComponentTag,
  type VlElementNode,
} from '../kernel/vnode'
import {
  clearBackHandlers,
  dispatchBack,
  ensureGlobalBackListeners,
  getBackStackSize,
  registerBackHandler,
  type BackHandlerEntry,
} from '../stores/backStackStore'
import {
  configureLocale,
  createLocaleInitScript,
  cycleLocale,
  detectBrowserLocale,
  getActiveLocale,
  getLocalizedIconGroupLabel,
  getLocalizedPaletteName,
  getLocalizedPaletteSubtitle,
  getLocalizedShapeLabel,
  getVlMessages,
  initLocale,
  localeOptionsSignal,
  localePreferenceSignal,
  messagesSignal,
  normalizeValanceLocale,
  resolvedLocaleSignal,
  setLocale,
  type LocaleConfigOptions,
  type LocalePreference,
  type LocaleSelectOption,
  type ValanceLocale,
  type VlLocaleMessages,
} from '../stores/localeStore'
import {
  accentSchemeSignal,
  activeDarkBgHexSignal,
  activeLightBgHexSignal,
  activePaletteSignal,
  configureThemeMode,
  createThemeInitScript,
  effectiveMonetSeedSignal,
  initThemeStore,
  monetFollowSystemSignal,
  monetHarmonySignal,
  monetHueShiftSignal,
  monetSeedSignal,
  paletteIdSignal,
  resolvedThemeSignal,
  runRipple,
  surfaceModeSignal,
  systemAccentHexSignal,
  themeActions,
  themePreferenceSignal,
  type AccentScheme,
  type ResolvedTheme,
  type SurfaceMode,
  type ThemeModeOptions,
  type ThemePreference,
} from '../stores/themeStore'
import {
  currentToastSignal,
  dismissToast,
  showToast,
  toastActions,
  type ToastActionOptions,
  type ToastMessage,
  type ToastTone,
} from '../stores/toastStore'
import {
  detectViewportTier,
  type ViewportTier,
  type ViewportTierOptions,
} from '../stores/viewportStore'
import { VlFocusMemory } from '../styles/motion'

// ─── Signal <-> Vue Ref Bridge ───────────────────────────────────────

const writableRefCache = new WeakMap<VlSignal<any>, Ref<any>>()
const readonlyRefCache = new WeakMap<VlReadonlySignal<any>, ComputedRef<any>>()

export function signalToVueWritableRef<T>(sig: VlSignal<T>): Ref<T> {
  const hit = writableRefCache.get(sig)
  if (hit) return hit
  const r = customRef<T>((track, trigger) => {
    sig.subscribe(trigger)
    return {
      get() {
        track()
        return sig.peek()
      },
      set(val: T) {
        sig.value = val
      },
    }
  })
  writableRefCache.set(sig, r)
  return r
}

export function signalToVueReadonlyRef<T>(sig: VlReadonlySignal<T>): ComputedRef<T> {
  const hit = readonlyRefCache.get(sig)
  if (hit) return hit
  const r = customRef<T>((track, trigger) => {
    sig.subscribe(trigger)
    return {
      get() {
        track()
        return sig.peek()
      },
      set() {
        // readonly
      },
    }
  }) as unknown as ComputedRef<T>
  readonlyRefCache.set(sig, r)
  return r
}

// ─── Internal Vue Context Bridge Component ───────────────────────────

interface VlVueContextBox<T> {
  readonly __vlVueCtxBox: true
  readonly get: () => T
}

const VueContextBridge = defineComponent({
  name: 'VlVueContextBridge',
  props: {
    context: { type: Object, required: true },
    value: { required: false },
  },
  setup(p, { slots }) {
    const key = (p.context as VlContextKey<any>).id
    const box: VlVueContextBox<any> = {
      __vlVueCtxBox: true,
      get: () => p.value,
    }
    vueProvide(key, box)
    return () => {
      const vnodes = slots.default?.()
      return vnodes && vnodes.length === 1 ? vnodes[0] : vnodes
    }
  },
})

function injectVlContextInVue<T>(ctxKey: VlContextKey<T>): T {
  const raw = vueInject<any>(ctxKey.id, undefined)
  if (raw === undefined) return ctxKey.defaultValue
  if (raw && typeof raw === 'object' && '__vlVueCtxBox' in raw) {
    return (raw as VlVueContextBox<T>).get()
  }
  return raw as T
}

// ─── Attribute Normalization for Vue `h()` ───────────────────────────

const SVG_ATTR_TO_KEBAB: Record<string, string> = {
  strokeWidth: 'stroke-width',
  strokeLinecap: 'stroke-linecap',
  strokeLinejoin: 'stroke-linejoin',
  strokeDasharray: 'stroke-dasharray',
  strokeDashoffset: 'stroke-dashoffset',
  strokeMiterlimit: 'stroke-miterlimit',
  strokeOpacity: 'stroke-opacity',
  fillRule: 'fill-rule',
  fillOpacity: 'fill-opacity',
  clipRule: 'clip-rule',
  clipPath: 'clip-path',
  stopColor: 'stop-color',
  stopOpacity: 'stop-opacity',
  vectorEffect: 'vector-effect',
  pointerEvents: 'pointer-events',
  textAnchor: 'text-anchor',
  dominantBaseline: 'dominant-baseline',
}

const HTML_ATTR_MAP: Record<string, string> = {
  htmlFor: 'for',
  readOnly: 'readonly',
  tabIndex: 'tabindex',
  maxLength: 'maxlength',
  colSpan: 'colspan',
  rowSpan: 'rowspan',
  autoComplete: 'autocomplete',
  autoFocus: 'autofocus',
}

const VUE_EVENT_MODIFIER_RE = /(?:Once|Passive|Capture)+$/

function normalizeVueDomEventProp(propKey: string): string {
  const modMatch = VUE_EVENT_MODIFIER_RE.exec(propKey)
  const suffix = modMatch ? modMatch[0] : ''
  const rawEvent = propKey.slice(2, propKey.length - suffix.length)
  if (!rawEvent) return propKey
  const lower = rawEvent.toLowerCase()
  const domEvent = lower === 'doubleclick' ? 'dblclick' : lower
  return `on${domEvent.charAt(0).toUpperCase()}${domEvent.slice(1)}${suffix}`
}

function mapDomPropsForVue(rawProps: Record<string, any> | null): Record<string, any> | null {
  if (!rawProps) return null
  const out: Record<string, any> = {}
  let classAcc = ''

  for (const [k, v] of Object.entries(rawProps)) {
    if (v === undefined || k === 'children') continue
    if (k === 'class' || k === 'className') {
      if (v) classAcc = classAcc ? `${classAcc} ${v}` : String(v)
      continue
    }
    if (k === 'ref') {
      if (typeof v === 'function') {
        out.ref = (el: any) => {
          const dom = el && typeof el === 'object' && '$el' in el ? el.$el : el
          v(dom ?? null)
        }
      } else if (v) {
        out.ref = v
      }
      continue
    }
    if (k.length > 2 && k.startsWith('on') && k.charCodeAt(2) >= 65 && k.charCodeAt(2) <= 90) {
      out[normalizeVueDomEventProp(k)] = v
      continue
    }
    if (k in SVG_ATTR_TO_KEBAB) {
      out[SVG_ATTR_TO_KEBAB[k]!] = v
      continue
    }
    if (k in HTML_ATTR_MAP) {
      out[HTML_ATTR_MAP[k]!] = v
      continue
    }
    out[k] = v
  }

  if (classAcc) {
    out.class = classAcc
  }
  return out
}

// ─── VlNode -> Vue VNode Compiler ────────────────────────────────────

const vueCompCache = new WeakMap<VlComponentTag<any>, any>()

function isSlotNonEmpty(vnodes: unknown): boolean {
  if (!vnodes) return false
  if (!Array.isArray(vnodes)) return true
  for (const vn of vnodes) {
    if (vn === null || vn === undefined || vn === false) continue
    if (Array.isArray(vn)) {
      if (isSlotNonEmpty(vn)) return true
      continue
    }
    if (typeof vn === 'object' && 'type' in vn && (vn as { type: unknown }).type === Comment) {
      continue
    }
    return true
  }
  return false
}

function compileChildrenToVue(children: VlChild[]): VNodeChild[] {
  const out: VNodeChild[] = []
  for (const ch of children) {
    if (ch === null || ch === undefined || typeof ch === 'boolean') continue
    if (Array.isArray(ch)) {
      out.push(...compileChildrenToVue(ch))
    } else {
      out.push(compileNodeToVue(ch))
    }
  }
  return out
}

function compileComponentElementToVue(node: VlElementNode): VNodeChild {
  const compTag = node.tag as VlComponentTag<any>
  const VueComp = adaptToVue(compTag)
  const rawProps = node.props ?? {}
  const spec: VlComponentSpec<any> = compTag._spec
  const declaredSlots = new Set(spec.slots ?? [])

  const compProps: Record<string, any> = {}
  const vueSlots: Record<string, (scope?: any) => VNodeChild> = {}

  if (node.children.length === 1 && typeof node.children[0] === 'function') {
    const fn = node.children[0] as (scope?: any) => VlChild
    vueSlots.default = (scope?: any) => compileNodeToVue(fn(scope))
  } else if (node.children.length > 0) {
    const defaultChildren = node.children
    vueSlots.default = () => compileChildrenToVue(defaultChildren)
  }

  for (const [k, v] of Object.entries(rawProps)) {
    if (v === undefined || k === 'children') {
      if (k === 'children' && v !== undefined && !vueSlots.default) {
        if (typeof v === 'function') {
          vueSlots.default = (scope?: any) => compileNodeToVue(v(scope))
        } else {
          const arr = Array.isArray(v) ? v : [v]
          vueSlots.default = () => compileChildrenToVue(arr)
        }
      }
      continue
    }
    const kebab = toKebabCase(k)
    if (declaredSlots.has(k) || declaredSlots.has(kebab)) {
      if (v !== null && v !== false) {
        const slotVal = v
        const slotFn = (scope?: any) => {
          const resolved = typeof slotVal === 'function' ? slotVal(scope) : slotVal
          return compileNodeToVue(resolved)
        }
        vueSlots[kebab] = slotFn
        if (kebab !== k) vueSlots[k] = slotFn
      }
      continue
    }
    if (k === 'className') {
      compProps.class = compProps.class ? `${compProps.class} ${v}` : v
      continue
    }
    if (k === 'onChange' && 'modelValue' in (spec.props ?? {}) && !(spec.emits ?? []).includes('change')) {
      compProps['onUpdate:modelValue'] = v
      continue
    }
    const updateMatch = /^on([A-Z][A-Za-z0-9]*)Change$/.exec(k)
    if (updateMatch) {
      const propName = updateMatch[1]!.charAt(0).toLowerCase() + updateMatch[1]!.slice(1)
      compProps[`onUpdate:${propName}`] = v
      continue
    }
    compProps[k] = v
  }

  return h(VueComp as any, compProps, Object.keys(vueSlots).length > 0 ? vueSlots : undefined)
}

export function compileNodeToVue(node: VlChild): VNodeChild {
  if (node === null || node === undefined || typeof node === 'boolean') return null
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return compileChildrenToVue(node)
  if (typeof node === 'function') {
    return ((scope?: any) => compileNodeToVue((node as any)(scope))) as unknown as VNodeChild
  }
  if (typeof node === 'object' && !('__vlKind' in node)) {
    return node as unknown as VNodeChild
  }

  switch (node.__vlKind) {
    case 'host-slot': {
      const raw = node.render()
      if (raw && typeof raw === 'object' && '__vlKind' in (raw as Record<string, any>)) {
        return compileNodeToVue(raw as VlChild)
      }
      return (raw as VNodeChild) ?? null
    }
    case 'fragment':
      return h(Fragment, node.key != null ? { key: node.key } : null, compileChildrenToVue(node.children))
    case 'portal': {
      const kids = compileChildrenToVue(node.children)
      if (node.disabled || typeof document === 'undefined') {
        return h(Fragment, node.key != null ? { key: node.key } : null, kids)
      }
      return h(Teleport, { to: node.target ?? 'body', key: node.key ?? undefined }, kids)
    }
    case 'context':
      return h(
        VueContextBridge,
        {
          context: node.context,
          value: node.value,
          key: node.key ?? undefined,
        },
        {
          default: () => compileChildrenToVue(node.children),
        },
      )
    case 'element': {
      if (typeof node.tag !== 'string') {
        return compileComponentElementToVue(node)
      }
      const vProps = mapDomPropsForVue(node.props)
      const kids = compileChildrenToVue(node.children)
      return h(node.tag, vProps, kids)
    }
  }
}

// ─── Component Compiler (`adaptToVue`) ───────────────────────────────

type StripReactCallbackProps<P> = {
  [K in keyof P as K extends `on${Uppercase<string>}${string}` ? never : K]: P[K]
}

type BaseVueSetupComponent<P extends Record<string, any>> = DefineSetupFnComponent<
  StripReactCallbackProps<P>,
  Record<string, (...args: any[]) => any>,
  SlotsType<Record<string, (scope: any) => any>>
>

export type AdaptedVueComponent<
  P extends Record<string, any>,
  Exposed extends Record<string, any> = {},
> = new (
  ...args: ConstructorParameters<BaseVueSetupComponent<P>>
) => InstanceType<BaseVueSetupComponent<P>> & Exposed

export function adaptToVue<
  P extends Record<string, any>,
  Exposed extends Record<string, any> = {},
>(comp: VlComponentTag<P, Exposed>): AdaptedVueComponent<P, Exposed> {
  const cached = vueCompCache.get(comp)
  if (cached) return cached as AdaptedVueComponent<P, Exposed>

  const spec: VlComponentSpec<P> = comp._spec
  const normProps = normalizePropsConfig(spec.props)

  const vuePropsDef: Record<string, any> = {}
  for (const [propKey, entry] of Object.entries(normProps)) {
    if (entry.kind === 'boolean') {
      vuePropsDef[propKey] = { type: Boolean, default: undefined }
    } else {
      vuePropsDef[propKey] = { default: undefined }
    }
  }

  const adapted = defineComponent({
    name: spec.name,
    props: vuePropsDef,
    emits: spec.emits,
    setup(vueProps, { slots, emit, expose }) {
      const mountCallbacks: Array<() => void | (() => void)> = []
      const cleanups: Array<() => void> = []
      let exposedObj: Record<string, any> | null = null
      const propsTick = signal(0)

      const rawPropsProxy = new Proxy({} as Record<string, any>, {
        get(_target, key: string) {
          void propsTick.value
          return (vueProps as Record<string, any>)[key]
        },
        has(_target, key: string) {
          void propsTick.value
          return key in vueProps
        },
      })

      const resolvedPropsProxy = new Proxy({} as P, {
        get(_target, key: string) {
          void propsTick.value
          const val = (vueProps as Record<string, any>)[key]
          if (val !== undefined) return val
          return resolvePropDefault(normProps[key])
        },
        has(_target, key: string) {
          void propsTick.value
          return key in vueProps || key in normProps
        },
      })

      const resolveVueSlotFn = (name = 'default') => {
        const direct = slots[name]
        if (direct) return direct
        const kebab = toKebabCase(name)
        if (slots[kebab]) return slots[kebab]
        const camel = toCamelCase(name)
        if (slots[camel]) return slots[camel]
        return undefined
      }

      const ctx: VlSetupContext<P> = {
        framework: 'vue',
        props: resolvedPropsProxy,
        rawProps: rawPropsProxy,
        model<T>(opts: any) {
          return createModelBinding<T>(opts, () => rawPropsProxy, 'vue', (ev, ...args) =>
            emit(ev, ...args),
          )
        },
        emit(event: string, ...args: any[]) {
          emit(event, ...args)
        },
        emitCompat(event: string, payloads: { vue: any[]; react: any[] }) {
          emit(event, ...payloads.vue)
        },
        slot(name = 'default', scope?: Record<string, any>) {
          const fn = resolveVueSlotFn(name)
          if (!fn) {
            // Also check if caller passed slot content as a prop (e.g. `header`, `drawer`)
            if (name !== 'default') {
              const propSlot =
                rawPropsProxy[name] ?? rawPropsProxy[toCamelCase(name)] ?? rawPropsProxy[toKebabCase(name)]
              if (propSlot !== undefined && propSlot !== null && propSlot !== false) {
                return hostSlot(() =>
                  typeof propSlot === 'function' ? propSlot(scope ?? {}) : propSlot,
                )
              }
            }
            return null
          }
          return hostSlot(() => fn(scope ?? {}))
        },
        hasSlot(name = 'default') {
          const fn = resolveVueSlotFn(name)
          if (fn) {
            try {
              return isSlotNonEmpty(fn({}))
            } catch {
              return true
            }
          }
          if (name !== 'default') {
            const propSlot =
              rawPropsProxy[name] ?? rawPropsProxy[toCamelCase(name)] ?? rawPropsProxy[toKebabCase(name)]
            return Boolean(propSlot)
          }
          return false
        },
        inject<T>(key: VlContextKey<T>): T {
          return injectVlContextInVue(key)
        },
        onMount(effect: () => void | (() => void)) {
          mountCallbacks.push(effect)
        },
        onCleanup(cleanup: () => void) {
          cleanups.push(cleanup)
        },
        watch(source, cb, options) {
          return createComponentWatcher((fn) => cleanups.push(fn), source, cb, options)
        },
        expose(handle: Record<string, any>) {
          exposedObj = handle
        },
      }

      const renderTree = spec.setup(ctx)
      if (exposedObj) {
        expose(exposedObj)
      }

      const stopPropsSync = vueWatch(
        () => {
          const snap: unknown[] = []
          for (const k of Object.keys(vueProps)) {
            snap.push((vueProps as Record<string, any>)[k])
          }
          return snap
        },
        () => {
          propsTick.value += 1
        },
        { flush: 'sync' },
      )
      cleanups.push(stopPropsSync)

      const signalTick = vueRef(0)
      let prevTrackDispose: (() => void) | null = null

      onMounted(() => {
        for (const fn of mountCallbacks) {
          const cleanup = fn()
          if (typeof cleanup === 'function') {
            cleanups.push(cleanup)
          }
        }
      })

      onBeforeUnmount(() => {
        prevTrackDispose?.()
        prevTrackDispose = null
        while (cleanups.length > 0) {
          cleanups.pop()!()
        }
      })

      return () => {
        void signalTick.value
        prevTrackDispose?.()
        const tracked = withTracking(() => {
          signalTick.value += 1
        }, renderTree)
        prevTrackDispose = tracked.dispose
        return compileNodeToVue(tracked.result)
      }
    },
  })

  vueCompCache.set(comp, adapted)
  return adapted as unknown as AdaptedVueComponent<P, Exposed>
}

// ─── Idiomatic Vue 3 Composables ─────────────────────────────────────

export function useFocusMemory(): VlFocusMemory {
  return new VlFocusMemory()
}

export function useThemeMode(options?: ThemeModeOptions) {
  initThemeStore(options)
  return {
    themePreference: signalToVueWritableRef(themePreferenceSignal),
    resolvedTheme: signalToVueWritableRef(resolvedThemeSignal),
    accentScheme: signalToVueWritableRef(accentSchemeSignal),
    paletteId: signalToVueWritableRef(paletteIdSignal),
    monetSeed: signalToVueWritableRef(monetSeedSignal),
    monetHarmony: signalToVueWritableRef(monetHarmonySignal),
    monetHueShift: signalToVueWritableRef(monetHueShiftSignal),
    monetFollowSystem: signalToVueWritableRef(monetFollowSystemSignal),
    systemAccentHex: signalToVueWritableRef(systemAccentHexSignal),
    effectiveMonetSeed: signalToVueReadonlyRef(effectiveMonetSeedSignal),
    surfaceMode: signalToVueWritableRef(surfaceModeSignal),
    activePalette: signalToVueReadonlyRef(activePaletteSignal),
    activeLightBgHex: signalToVueReadonlyRef(activeLightBgHexSignal),
    activeDarkBgHex: signalToVueReadonlyRef(activeDarkBgHexSignal),
    ...themeActions,
    runRipple,
  }
}

export function useLocale() {
  initLocale()
  return {
    localePreference: signalToVueWritableRef(localePreferenceSignal),
    resolvedLocale: signalToVueWritableRef(resolvedLocaleSignal),
    locale: signalToVueReadonlyRef(resolvedLocaleSignal),
    messages: signalToVueReadonlyRef(messagesSignal),
    localeOptions: signalToVueReadonlyRef(localeOptionsSignal),
    setLocale,
    setLocalePreference: setLocale,
    cycleLocale,
  }
}

export function useToast() {
  return {
    toast: signalToVueReadonlyRef(currentToastSignal),
    ...toastActions,
  }
}

export function useViewportTier(options: ViewportTierOptions = {}) {
  const phoneMax = options.phoneMaxWidth ?? options.phoneMax ?? 640
  const dualMax = options.dualMaxWidth ?? options.desktopMin ?? 1080
  const fallbackWidth = options.fallbackWidth ?? 1280

  const viewportWidth = vueRef(typeof window !== 'undefined' ? window.innerWidth : fallbackWidth)
  const tier = vueComputed<ViewportTier>(() =>
    detectViewportTier(viewportWidth.value, phoneMax, dualMax),
  )
  const isPhone = vueComputed(() => tier.value === 'phone')
  const isMobile = isPhone
  const isDual = vueComputed(() => tier.value === 'dual')
  const isDesktop = vueComputed(() => tier.value === 'desktop')

  function sync() {
    if (typeof window !== 'undefined') {
      viewportWidth.value = window.innerWidth
    }
  }

  onMounted(() => {
    sync()
    window.addEventListener('resize', sync, { passive: true })
  })

  onBeforeUnmount(() => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', sync)
    }
  })

  return {
    viewportWidth,
    tier,
    isPhone,
    isMobile,
    isDual,
    isDesktop,
    sync,
  }
}

export function useBackHandler(
  isActive: Ref<boolean>,
  onBack: () => boolean | void,
  priority = 100,
) {
  let unregister: (() => void) | null = null
  const sync = (active: boolean) => {
    if (active && !unregister) {
      unregister = registerBackHandler(onBack, priority)
    } else if (!active && unregister) {
      unregister()
      unregister = null
    }
  }
  vueWatch(isActive, sync, { immediate: true })
  onBeforeUnmount(() => {
    unregister?.()
    unregister = null
  })
}

export function useBackNavigation() {
  ensureGlobalBackListeners()
  return {
    registerBackHandler,
    useBackHandler,
    dispatchBack,
    getStackSize: getBackStackSize,
  }
}

export interface VueMotionOverlayContext {
  promote: () => number
  stageEl: Ref<HTMLElement | null>
  isScoped: boolean
}

export function provideMotionOverlay(stageEl: Ref<HTMLElement | null>): VueMotionOverlayContext {
  let localSeq = 10
  const ctx: VueMotionOverlayContext = {
    promote: () => {
      localSeq += 1
      return localSeq
    },
    stageEl,
    isScoped: true,
  }
  vueProvide(MOTION_OVERLAY_CONTEXT.id, ctx as unknown as VlMotionOverlayContext)
  return ctx
}

export function useMotionOverlay(): VueMotionOverlayContext {
  const injected = injectVlContextInVue(MOTION_OVERLAY_CONTEXT)
  if (!injected.isScoped) {
    return {
      promote: DEFAULT_MOTION_OVERLAY_CONTEXT.promote,
      stageEl: vueRef<HTMLElement | null>(null),
      isScoped: false,
    }
  }
  return injected as unknown as VueMotionOverlayContext
}

export function provideDockStyle(style: MaybeRefOrGetter<VlDockStyle>): Ref<VlDockStyle> {
  const styleRef = vueComputed(() => toValue(style)) as unknown as Ref<VlDockStyle>
  vueProvide(DOCK_STYLE_CONTEXT.id, styleRef)
  return styleRef
}

export function useDockStyle(fallback: VlDockStyle = 'floating'): Ref<VlDockStyle> {
  const injected = injectVlContextInVue(DOCK_STYLE_CONTEXT)
  if (injected === null || injected === undefined) {
    return vueRef<VlDockStyle>(fallback)
  }
  if (typeof injected === 'object' && 'value' in injected) {
    return injected as unknown as Ref<VlDockStyle>
  }
  return vueComputed(() => unwrapValue(injected)) as unknown as Ref<VlDockStyle>
}

export interface UseElasticPressOptions {
  enabled?: MaybeRefOrGetter<boolean>
  maxSwell?: MaybeRefOrGetter<number | undefined>
  maxPull?: MaybeRefOrGetter<number>
  applyTransform?: MaybeRefOrGetter<boolean>
  transformAlignment?: MaybeRefOrGetter<string>
  elevateWhileActive?: MaybeRefOrGetter<boolean>
  captureDrag?: MaybeRefOrGetter<boolean>
  onPressedChanged?: (pressed: boolean) => void
  onMotionChanged?: (motion: VlElasticMotion) => void
  promoteZ?: () => number
}

export function useElasticPress(
  elRef: Ref<HTMLElement | null>,
  options: UseElasticPressOptions = {},
) {
  const ctrl = createElasticPressController(() => elRef.value, {
    enabled: () => toValue(options.enabled),
    maxSwell: () => toValue(options.maxSwell),
    maxPull: () => toValue(options.maxPull),
    applyTransform: () => toValue(options.applyTransform),
    transformAlignment: () => toValue(options.transformAlignment),
    elevateWhileActive: () => toValue(options.elevateWhileActive),
    captureDrag: () => toValue(options.captureDrag),
    onPressedChanged: options.onPressedChanged,
    onMotionChanged: options.onMotionChanged,
    promoteZ: options.promoteZ,
  })
  onBeforeUnmount(() => ctrl.dispose())
  return {
    pressed: signalToVueReadonlyRef(ctrl.pressed),
    scale: signalToVueReadonlyRef(ctrl.scale),
    offsetX: signalToVueReadonlyRef(ctrl.offsetX),
    offsetY: signalToVueReadonlyRef(ctrl.offsetY),
    hasActiveMotion: signalToVueReadonlyRef(ctrl.hasActiveMotion),
    elasticStyle: signalToVueReadonlyRef(ctrl.elasticStyle),
    onPointerDown: ctrl.onPointerDown,
    release: ctrl.release,
  }
}

export interface ExpandableHeaderController {
  expanded: Ref<boolean>
  progress: Ref<number>
  scrolled: Ref<boolean>
  setExpanded: (next: boolean) => void
  toggle: () => void
  onScroll: (el: HTMLElement | Event) => void
  onPointerDown: (e: PointerEvent) => void
  onPointerMove: (e: PointerEvent) => void
  onPointerUp: () => void
}

export function useExpandableHeader(options?: {
  initialExpanded?: boolean
  pullDistancePx?: number
}): ExpandableHeaderController {
  const ctrl = createExpandableHeaderController(options)
  return {
    expanded: signalToVueWritableRef(ctrl.expanded),
    progress: signalToVueWritableRef(ctrl.progress),
    scrolled: signalToVueWritableRef(ctrl.scrolled),
    setExpanded: ctrl.setExpanded,
    toggle: ctrl.toggle,
    onScroll: ctrl.onScroll,
    onPointerDown: ctrl.onPointerDown,
    onPointerMove: ctrl.onPointerMove,
    onPointerUp: ctrl.onPointerUp,
  }
}

export function useSplitResize(options: SplitResizeOptions) {
  const ctrl = createSplitResizeController(options)
  onBeforeUnmount(() => ctrl.dispose())
  return {
    isDragging: signalToVueReadonlyRef(ctrl.isDragging),
    startDrag: ctrl.startDrag,
    resetWidth: ctrl.resetWidth,
  }
}

export interface PushDrawerGestureOptions {
  isOpen: Ref<boolean>
  setOpen: (open: boolean) => void
  drawerWidth: Ref<number>
  hasLeft?: Ref<boolean>
  isRightOpen?: Ref<boolean>
  setRightOpen?: (open: boolean) => void
  rightDrawerWidth?: Ref<number>
  hasRight?: Ref<boolean>
  enabled?: Ref<boolean>
  ignoreSelector?: string
  edgeZone?: number
  openVelocity?: number
  snapThreshold?: number
  animMs?: number
}

export function usePushDrawerGesture(options: PushDrawerGestureOptions) {
  const ctrl = createPushDrawerController(options)
  onBeforeUnmount(() => ctrl.dispose())
  return {
    progress: signalToVueReadonlyRef(ctrl.progress),
    rightProgress: signalToVueReadonlyRef(ctrl.rightProgress),
    isDragging: signalToVueReadonlyRef(ctrl.isDragging),
    velocity: signalToVueReadonlyRef(ctrl.velocity),
    animateTo: ctrl.animateTo,
    onPointerDown: ctrl.onPointerDown,
    onClickCapture: ctrl.onClickCapture,
  }
}

export function useNavScrubGesture(options: NavScrubGestureOptions) {
  const ctrl = createNavScrubController(options)
  onBeforeUnmount(() => ctrl.dispose())
  return {
    pressed: signalToVueReadonlyRef(ctrl.pressed),
    dragging: signalToVueReadonlyRef(ctrl.dragging),
    hoverIndex: signalToVueReadonlyRef(ctrl.hoverIndex),
    coveredIndex: signalToVueReadonlyRef(ctrl.coveredIndex),
    dragStartPos: signalToVueReadonlyRef(ctrl.dragStartPos),
    dragSize: signalToVueReadonlyRef(ctrl.dragSize),
    pressTargetPos: signalToVueReadonlyRef(ctrl.pressTargetPos),
    pressTargetSize: signalToVueReadonlyRef(ctrl.pressTargetSize),
    followX: signalToVueReadonlyRef(ctrl.followX),
    followY: signalToVueReadonlyRef(ctrl.followY),
    onPointerDown: ctrl.onPointerDown,
    consumeSuppressedClick: ctrl.consumeSuppressedClick,
  }
}

export function useWidthTransition() {
  const ctrl = createWidthTransitionController()
  return {
    isWidthMorphing: signalToVueReadonlyRef(ctrl.isWidthMorphing),
    runWidthTransition: ctrl.runWidthTransition,
  }
}

export {
  configureThemeMode,
  createThemeInitScript,
  runRipple,
  configureLocale,
  initLocale,
  detectBrowserLocale,
  normalizeValanceLocale,
  getActiveLocale,
  getVlMessages,
  getLocalizedShapeLabel,
  getLocalizedIconGroupLabel,
  getLocalizedPaletteName,
  getLocalizedPaletteSubtitle,
  createLocaleInitScript,
  showToast,
  dismissToast,
  registerBackHandler,
  dispatchBack,
  clearBackHandlers,
  easeNonlinear,
  type ThemePreference,
  type ResolvedTheme,
  type AccentScheme,
  type SurfaceMode,
  type ThemeModeOptions,
  type ValanceLocale,
  type LocalePreference,
  type LocaleConfigOptions,
  type LocaleSelectOption,
  type VlLocaleMessages,
  type ToastTone,
  type ToastMessage,
  type ToastActionOptions,
  type BackHandlerEntry,
  type ViewportTier,
  type ViewportTierOptions,
  type VlElasticMotion,
  type SplitResizeOptions,
  type NavScrubGestureOptions,
  type NavScrubItemMetric,
  type NavContainerFollowConfig,
  type WidthTransitionOptions,
}
