/**
 * Valance UI — Native React 18/19 Adapter (`adaptToReact`) & React Hooks
 * Bridges `defineVlComponent` + `VlSignal` into idiomatic React `forwardRef` components,
 * `createPortal`, `React.Context`, `useSyncExternalStore`, and SSR-safe hooks.
 */

import React, {
  Fragment,
  createContext,
  createElement,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ForwardRefExoticComponent,
  type PropsWithoutRef,
  type ReactNode,
  type RefAttributes,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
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
  createScopedMotionOverlayContext,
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
  eventToReactHandlerName,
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
  untrack,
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
  type ReactViewportTier,
  type ViewportTierOptions,
} from '../stores/viewportStore'
import { VlFocusMemory } from '../styles/motion'

// ─── Signal -> React Hook Bridge ─────────────────────────────────────

export function useVlSignal<T>(sig: VlReadonlySignal<T>): T {
  return useSyncExternalStore(
    sig.subscribe,
    () => sig.peek(),
    () => sig.peek(),
  )
}

// ─── Native React.Context Mapping ────────────────────────────────────

function getReactContext<T>(key: VlContextKey<T>): React.Context<T> {
  if (!key._reactContext) {
    const ctx = createContext<T>(key.defaultValue)
    ctx.displayName = key.name
    key._reactContext = ctx
  }
  return key._reactContext as React.Context<T>
}

// ─── Attribute Normalization for React `createElement` ───────────────

const KEBAB_TO_REACT_ATTR: Record<string, string> = {
  class: 'className',
  for: 'htmlFor',
  readonly: 'readOnly',
  tabindex: 'tabIndex',
  maxlength: 'maxLength',
  colspan: 'colSpan',
  rowspan: 'rowSpan',
  autocomplete: 'autoComplete',
  autofocus: 'autoFocus',
  'stroke-width': 'strokeWidth',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'stroke-dasharray': 'strokeDasharray',
  'stroke-dashoffset': 'strokeDashoffset',
  'stroke-miterlimit': 'strokeMiterlimit',
  'stroke-opacity': 'strokeOpacity',
  'fill-rule': 'fillRule',
  'fill-opacity': 'fillOpacity',
  'clip-rule': 'clipRule',
  'clip-path': 'clipPath',
  'stop-color': 'stopColor',
  'stop-opacity': 'stopOpacity',
  'vector-effect': 'vectorEffect',
  'pointer-events': 'pointerEvents',
  'text-anchor': 'textAnchor',
  'dominant-baseline': 'dominantBaseline',
}

function parseStyleString(css: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const part of css.split(';')) {
    const colon = part.indexOf(':')
    if (colon <= 0) continue
    const rawKey = part.slice(0, colon).trim()
    const val = part.slice(colon + 1).trim()
    if (!rawKey || !val) continue
    const key = rawKey.startsWith('--') ? rawKey : toCamelCase(rawKey)
    out[key] = val
  }
  return out
}

function normalizeStyleForReact(style: unknown): Record<string, any> | undefined {
  if (!style) return undefined
  if (typeof style === 'string') return parseStyleString(style)
  if (typeof style === 'object') {
    const out: Record<string, any> = {}
    for (const [k, v] of Object.entries(style as Record<string, any>)) {
      if (v === undefined || v === null) continue
      const propKey = k.startsWith('--') ? k : toCamelCase(k)
      out[propKey] = v
    }
    return out
  }
  return undefined
}

const DOM_EVENT_TO_REACT: Record<string, string> = {
  click: 'onClick',
  dblclick: 'onDoubleClick',
  doubleclick: 'onDoubleClick',
  contextmenu: 'onContextMenu',
  change: 'onChange',
  input: 'onInput',
  beforeinput: 'onBeforeInput',
  submit: 'onSubmit',
  reset: 'onReset',
  focus: 'onFocus',
  blur: 'onBlur',
  keydown: 'onKeyDown',
  keyup: 'onKeyUp',
  keypress: 'onKeyPress',
  mousedown: 'onMouseDown',
  mouseup: 'onMouseUp',
  mousemove: 'onMouseMove',
  mouseenter: 'onMouseEnter',
  mouseleave: 'onMouseLeave',
  mouseover: 'onMouseOver',
  mouseout: 'onMouseOut',
  pointerdown: 'onPointerDown',
  pointerup: 'onPointerUp',
  pointermove: 'onPointerMove',
  pointerenter: 'onPointerEnter',
  pointerleave: 'onPointerLeave',
  pointercancel: 'onPointerCancel',
  pointerover: 'onPointerOver',
  pointerout: 'onPointerOut',
  gotpointercapture: 'onGotPointerCapture',
  lostpointercapture: 'onLostPointerCapture',
  touchstart: 'onTouchStart',
  touchend: 'onTouchEnd',
  touchmove: 'onTouchMove',
  touchcancel: 'onTouchCancel',
  drag: 'onDrag',
  dragstart: 'onDragStart',
  dragend: 'onDragEnd',
  dragenter: 'onDragEnter',
  dragleave: 'onDragLeave',
  dragover: 'onDragOver',
  drop: 'onDrop',
  scroll: 'onScroll',
  wheel: 'onWheel',
  animationstart: 'onAnimationStart',
  animationend: 'onAnimationEnd',
  animationiteration: 'onAnimationIteration',
  transitionend: 'onTransitionEnd',
  compositionstart: 'onCompositionStart',
  compositionupdate: 'onCompositionUpdate',
  compositionend: 'onCompositionEnd',
  copy: 'onCopy',
  cut: 'onCut',
  paste: 'onPaste',
  load: 'onLoad',
  error: 'onError',
}

function normalizeReactDomEventProp(propKey: string): string {
  const isCapture = propKey.endsWith('Capture') && propKey.length > 9
  const raw = isCapture ? propKey.slice(2, -7) : propKey.slice(2)
  const mapped = DOM_EVENT_TO_REACT[raw.toLowerCase()]
  if (!mapped) return propKey
  return isCapture ? `${mapped}Capture` : mapped
}

function mapDomPropsForReact(
  tag: string,
  rawProps: Record<string, any> | null,
): Record<string, any> | null {
  if (!rawProps) return null
  const out: Record<string, any> = {}
  let classAcc = ''
  const isTextControl = tag === 'input' || tag === 'textarea'

  for (const [k, v] of Object.entries(rawProps)) {
    if (v === undefined || k === 'children') continue
    if (k === 'class' || k === 'className') {
      if (v) classAcc = classAcc ? `${classAcc} ${v}` : String(v)
      continue
    }
    if (k === 'style') {
      const norm = normalizeStyleForReact(v)
      if (norm) out.style = norm
      continue
    }
    if (k.length > 2 && k.startsWith('on') && k.charCodeAt(2) >= 65 && k.charCodeAt(2) <= 90) {
      out[normalizeReactDomEventProp(k)] = v
      continue
    }
    if (k in KEBAB_TO_REACT_ATTR) {
      out[KEBAB_TO_REACT_ATTR[k]!] = v
      continue
    }
    out[k] = v
  }

  if (classAcc) {
    out.className = classAcc
  }

  // Normalize unified `onInput` on <input>/<textarea> to React's synchronous `onChange`
  if (isTextControl && out.onInput) {
    const onInputFn = out.onInput
    const onChangeFn = out.onChange
    delete out.onInput
    out.onChange = onChangeFn
      ? (e: any) => {
          onInputFn(e)
          onChangeFn(e)
        }
      : onInputFn
  }

  return out
}

// ─── VlNode -> ReactElement Compiler ─────────────────────────────────

const reactCompCache = new WeakMap<VlComponentTag<any>, ForwardRefExoticComponent<any>>()

function compileChildrenToReact(children: VlChild[]): ReactNode[] {
  const out: ReactNode[] = []
  for (const ch of children) {
    if (ch === null || ch === undefined || typeof ch === 'boolean') continue
    if (Array.isArray(ch)) {
      out.push(...compileChildrenToReact(ch))
    } else {
      out.push(compileNodeToReact(ch))
    }
  }
  return out
}

export function compileNodeToReact(node: VlChild): ReactNode {
  if (node === null || node === undefined || typeof node === 'boolean') return null
  if (typeof node === 'string' || typeof node === 'number') return node
  if (Array.isArray(node)) return compileChildrenToReact(node)
  if (typeof node === 'function') {
    return ((scope?: any) => compileNodeToReact((node as any)(scope))) as unknown as ReactNode
  }
  if (typeof node === 'object' && !('__vlKind' in node)) {
    return node as unknown as ReactNode
  }

  switch (node.__vlKind) {
    case 'host-slot': {
      const raw = node.render()
      return compileNodeToReact(raw as VlChild)
    }
    case 'fragment':
      return createElement(
        Fragment,
        node.key != null ? { key: node.key } : null,
        ...compileChildrenToReact(node.children),
      )
    case 'portal': {
      const kids = compileChildrenToReact(node.children)
      if (node.disabled || typeof document === 'undefined') {
        return createElement(Fragment, node.key != null ? { key: node.key } : null, ...kids)
      }
      const targetEl =
        typeof node.target === 'string'
          ? document.querySelector(node.target) ?? document.body
          : (node.target ?? document.body)
      const portalBody = kids.length === 1 ? kids[0] : createElement(Fragment, null, ...kids)
      return createPortal(portalBody, targetEl, node.key != null ? String(node.key) : undefined)
    }
    case 'context': {
      const ReactCtx = getReactContext(node.context)
      return createElement(
        ReactCtx.Provider,
        {
          value: node.value,
          key: node.key ?? undefined,
        } as any,
        ...compileChildrenToReact(node.children),
      )
    }
    case 'element': {
      const kids = compileChildrenToReact(node.children)
      if (typeof node.tag !== 'string') {
        const ReactComp = adaptToReact(node.tag)
        const cProps: Record<string, any> = {}
        if (node.props) {
          for (const [k, v] of Object.entries(node.props)) {
            if (v !== undefined) cProps[k] = v
          }
        }
        return createElement(ReactComp as any, cProps, ...kids)
      }
      const rProps = mapDomPropsForReact(node.tag, node.props)
      return createElement(node.tag, rProps, ...kids)
    }
  }
}

// Merge fallthrough `className`, `style`, `data-*`, `aria-*`, `id`, `title`, and `forwardedRef`
// onto the component's root rendered DOM element (1:1 with Vue's `inheritAttrs: true`).
function applyFallthroughToRootNode(
  root: VlChild,
  fallthrough: Record<string, any>,
  forwardedRef: React.ForwardedRef<any>,
  hasExposedHandle: boolean,
): VlChild {
  if (!root || typeof root !== 'object' || Array.isArray(root)) return root
  if (root.__vlKind === 'context') {
    if (root.children.length === 1) {
      return {
        ...root,
        children: [
          applyFallthroughToRootNode(root.children[0]!, fallthrough, forwardedRef, hasExposedHandle),
        ],
      }
    }
    return root
  }
  if (root.__vlKind !== 'element' || typeof root.tag !== 'string') return root

  const hasExtraKeys = Object.keys(fallthrough).length > 0
  const attachRef = !hasExposedHandle && forwardedRef != null
  if (!hasExtraKeys && !attachRef) return root

  const merged: Record<string, any> = { ...(root.props ?? {}) }

  if (fallthrough.className) {
    const baseCls = [merged.class, merged.className].filter(Boolean).join(' ')
    delete merged.class
    merged.className = baseCls ? `${baseCls} ${fallthrough.className}` : fallthrough.className
  }
  if (fallthrough.style) {
    const baseStyle = normalizeStyleForReact(merged.style) ?? {}
    const extraStyle = normalizeStyleForReact(fallthrough.style) ?? {}
    merged.style = { ...baseStyle, ...extraStyle }
  }
  for (const [k, v] of Object.entries(fallthrough)) {
    if (k === 'className' || k === 'style') continue
    if (merged[k] === undefined) {
      merged[k] = v
    }
  }

  if (attachRef) {
    const origRef = merged.ref
    merged.ref = (el: any) => {
      if (typeof origRef === 'function') origRef(el)
      if (typeof forwardedRef === 'function') {
        forwardedRef(el)
      } else if (forwardedRef && typeof forwardedRef === 'object') {
        ;(forwardedRef as React.MutableRefObject<any>).current = el
      }
    }
  }

  return {
    ...root,
    props: merged,
  }
}

function shallowEqualProps(a: Record<string, any>, b: Record<string, any>): boolean {
  const keysA = Object.keys(a)
  const keysB = Object.keys(b)
  if (keysA.length !== keysB.length) return false
  for (const k of keysA) {
    if (!Object.is(a[k], b[k])) return false
  }
  return true
}

// ─── Component Compiler (`adaptToReact`) ─────────────────────────────

interface ReactComponentInstance<P extends Record<string, any>> {
  disposed: boolean
  propsSignal: VlSignal<Record<string, any>>
  lastRawProps: Record<string, any>
  injectedValues: Map<VlContextKey<any>, any>
  renderTree: () => VlChild
  mountCallbacks: Array<() => void | (() => void)>
  cleanups: Array<() => void>
  trackDispose: (() => void) | null
  exposedObj: Record<string, any> | null
}

export type AdaptedReactProps<P extends Record<string, any>, Exposed = any> = Omit<
  PropsWithoutRef<P>,
  'style' | 'className'
> & {
  style?: CSSProperties | Record<string, any>
  className?: string
  id?: string
  title?: string
  role?: string
  tabIndex?: number
  [extraData: `data-${string}`]: any
  [extraAria: `aria-${string}`]: any
} & RefAttributes<Exposed>

export function adaptToReact<
  P extends Record<string, any>,
  Exposed extends Record<string, any> = any,
>(comp: VlComponentTag<P, Exposed>): ForwardRefExoticComponent<AdaptedReactProps<P, Exposed>> {
  const cached = reactCompCache.get(comp)
  if (cached) return cached

  const spec: VlComponentSpec<P> = comp._spec
  const normProps = normalizePropsConfig(spec.props)
  const declaredPropKeys = new Set<string>(Object.keys(normProps))
  for (const s of spec.slots ?? []) {
    declaredPropKeys.add(s)
    declaredPropKeys.add(toCamelCase(s))
  }
  for (const em of spec.emits ?? []) {
    declaredPropKeys.add(eventToReactHandlerName(em))
  }

  // Track which `VlContextKey`s this component reads so React `useContext` hooks run deterministically!
  const discoveredContexts: VlContextKey<any>[] = []
  const discoveredContextSet = new Set<VlContextKey<any>>()

  const Adapted = forwardRef<any, P>(function VlReactComponent(reactProps, forwardedRef) {
    const [, forceRender] = useReducer((c: number) => c + 1, 0)
    const instanceRef = useRef<ReactComponentInstance<P> | null>(null)
    const isRenderingRef = useRef(false)
    const isSSR = typeof window === 'undefined' || typeof document === 'undefined'

    isRenderingRef.current = true

    // Consume any already-known React contexts in deterministic registration order
    const liveContextValues = new Map<VlContextKey<any>, any>()
    for (const ctxKey of discoveredContexts) {
      // eslint-disable-next-line react-hooks/rules-of-hooks
      liveContextValues.set(ctxKey, useContext(getReactContext(ctxKey)))
    }

    if (!instanceRef.current || instanceRef.current.disposed) {
      const propsSig = signal<Record<string, any>>(reactProps as Record<string, any>)
      const mountCallbacks: Array<() => void | (() => void)> = []
      const cleanups: Array<() => void> = []
      const injectedValues = new Map<VlContextKey<any>, any>(liveContextValues)

      const inst: ReactComponentInstance<P> = {
        disposed: false,
        propsSignal: propsSig,
        lastRawProps: reactProps as Record<string, any>,
        injectedValues,
        renderTree: () => null,
        mountCallbacks,
        cleanups,
        trackDispose: null,
        exposedObj: null,
      }

      const rawPropsProxy = new Proxy({} as Record<string, any>, {
        get(_target, key: string) {
          return propsSig.value[key]
        },
        has(_target, key: string) {
          return key in propsSig.peek()
        },
      })

      const resolvedPropsProxy = new Proxy({} as P, {
        get(_target, key: string) {
          const current = propsSig.value
          if (current[key] !== undefined) return current[key]
          return resolvePropDefault(normProps[key])
        },
        has(_target, key: string) {
          return key in propsSig.peek() || key in normProps
        },
      })

      const resolveReactSlotProp = (name = 'default') => {
        const raw = propsSig.value
        if (name === 'default') return raw.children
        const camel = toCamelCase(name)
        if (raw[camel] !== undefined) return raw[camel]
        if (raw[name] !== undefined) return raw[name]
        const kebab = toKebabCase(name)
        if (raw[kebab] !== undefined) return raw[kebab]
        return undefined
      }

      const ctx: VlSetupContext<P> = {
        framework: 'react',
        props: resolvedPropsProxy,
        rawProps: rawPropsProxy,
        model<T>(opts: any) {
          declaredPropKeys.add(opts.prop ?? 'modelValue')
          for (const al of opts.aliases ?? []) declaredPropKeys.add(al)
          if (opts.defaultProp) declaredPropKeys.add(opts.defaultProp)
          const rEv =
            opts.reactEvent ??
            ((opts.prop ?? 'modelValue') === 'modelValue'
              ? 'onChange'
              : `on${(opts.prop as string).charAt(0).toUpperCase()}${(opts.prop as string).slice(1)}Change`)
          declaredPropKeys.add(rEv)
          return createModelBinding<T>(opts, () => rawPropsProxy, 'react', () => {})
        },
        emit(event: string, ...args: any[]) {
          const handlerName = eventToReactHandlerName(event)
          const fn = propsSig.peek()[handlerName]
          if (typeof fn === 'function') {
            fn(...args)
          }
        },
        emitCompat(event: string, payloads: { vue: any[]; react: any[] }) {
          const handlerName = eventToReactHandlerName(event)
          const fn = propsSig.peek()[handlerName]
          if (typeof fn === 'function') {
            fn(...payloads.react)
          }
        },
        slot(name = 'default', scope?: Record<string, any>) {
          const val = resolveReactSlotProp(name)
          if (val === undefined || val === null || val === false) return null
          return hostSlot(() => (typeof val === 'function' ? val(scope ?? {}) : val))
        },
        hasSlot(name = 'default') {
          const val = resolveReactSlotProp(name)
          if (val === undefined || val === null || val === false) return false
          if (Array.isArray(val) && val.length === 0) return false
          return true
        },
        inject<T>(key: VlContextKey<T>): T {
          if (!discoveredContextSet.has(key)) {
            discoveredContextSet.add(key)
            discoveredContexts.push(key)
            // First ever render of this component type: call useContext right here inside setup!
            // Subsequent renders consume `discoveredContexts` at the top in the exact same hook order!
            // eslint-disable-next-line react-hooks/rules-of-hooks
            const val = useContext(getReactContext(key))
            injectedValues.set(key, val)
            return val
          }
          return injectedValues.has(key) ? injectedValues.get(key) : key.defaultValue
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
          inst.exposedObj = handle
        },
      }

      inst.renderTree = spec.setup(ctx)
      instanceRef.current = inst
    } else {
      const inst = instanceRef.current
      for (const [k, v] of liveContextValues) {
        inst.injectedValues.set(k, v)
      }
      const nextRaw = reactProps as Record<string, any>
      if (!shallowEqualProps(inst.lastRawProps, nextRaw)) {
        inst.lastRawProps = nextRaw
        untrack(() => {
          inst.propsSignal.value = nextRaw
        })
      }
    }

    const inst = instanceRef.current!

    useImperativeHandle(
      forwardedRef,
      () => inst.exposedObj ?? undefined,
      [inst],
    )

    useEffect(() => {
      const cur = instanceRef.current
      if (!cur) return
      const mountCleanups: Array<() => void> = []
      for (const fn of cur.mountCallbacks) {
        const res = fn()
        if (typeof res === 'function') {
          mountCleanups.push(res)
        }
      }
      return () => {
        cur.disposed = true
        cur.trackDispose?.()
        cur.trackDispose = null
        while (mountCleanups.length > 0) {
          mountCleanups.pop()!()
        }
        while (cur.cleanups.length > 0) {
          cur.cleanups.pop()!()
        }
      }
    }, [])

    let vlTree: VlChild
    if (isSSR) {
      vlTree = inst.renderTree()
    } else {
      inst.trackDispose?.()
      const tracked = withTracking(() => {
        if (!isRenderingRef.current && !inst.disposed) {
          forceRender()
        }
      }, inst.renderTree)
      inst.trackDispose = tracked.dispose
      vlTree = tracked.result
    }

    // Collect undeclared fallthrough attributes (`className`, `style`, `data-*`, `aria-*`, `id`, `title`)
    const fallthrough: Record<string, any> = {}
    for (const [k, v] of Object.entries(reactProps as Record<string, any>)) {
      if (v === undefined || k === 'children' || k === 'key') continue
      if (k === 'className' || k === 'class') {
        if (!declaredPropKeys.has(k) && v) {
          fallthrough.className = fallthrough.className ? `${fallthrough.className} ${v}` : String(v)
        }
        continue
      }
      if (k === 'style' && !declaredPropKeys.has('style')) {
        fallthrough.style = v
        continue
      }
      if (
        !declaredPropKeys.has(k) &&
        (k.startsWith('data-') ||
          k.startsWith('aria-') ||
          k === 'id' ||
          k === 'role' ||
          k === 'title' ||
          k === 'tabIndex')
      ) {
        fallthrough[k] = v
      }
    }

    const finalTree = applyFallthroughToRootNode(
      vlTree,
      fallthrough,
      forwardedRef,
      inst.exposedObj !== null,
    )

    isRenderingRef.current = false
    return compileNodeToReact(finalTree)
  })

  Adapted.displayName = spec.name
  reactCompCache.set(comp, Adapted)
  return Adapted as unknown as ForwardRefExoticComponent<AdaptedReactProps<P>>
}

// ─── Idiomatic React 18/19 Hooks & Providers ─────────────────────────

export function useFocusMemory(): VlFocusMemory {
  const ref = useRef<VlFocusMemory | null>(null)
  if (!ref.current) ref.current = new VlFocusMemory()
  return ref.current
}

export function useThemeMode(options?: ThemeModeOptions) {
  initThemeStore(options)
  const themePreference = useVlSignal(themePreferenceSignal)
  const resolvedTheme = useVlSignal(resolvedThemeSignal)
  const accentScheme = useVlSignal(accentSchemeSignal)
  const paletteId = useVlSignal(paletteIdSignal)
  const monetSeed = useVlSignal(monetSeedSignal)
  const monetHarmony = useVlSignal(monetHarmonySignal)
  const monetHueShift = useVlSignal(monetHueShiftSignal)
  const monetFollowSystem = useVlSignal(monetFollowSystemSignal)
  const systemAccentHex = useVlSignal(systemAccentHexSignal)
  const effectiveMonetSeed = useVlSignal(effectiveMonetSeedSignal)
  const surfaceMode = useVlSignal(surfaceModeSignal)
  const activePalette = useVlSignal(activePaletteSignal)
  const activeLightBgHex = useVlSignal(activeLightBgHexSignal)
  const activeDarkBgHex = useVlSignal(activeDarkBgHexSignal)

  return {
    themePreference,
    resolvedTheme,
    accentScheme,
    paletteId,
    monetSeed,
    monetHarmony,
    monetHueShift,
    monetFollowSystem,
    systemAccentHex,
    effectiveMonetSeed,
    surfaceMode,
    activePalette,
    activeLightBgHex,
    activeDarkBgHex,
    ...themeActions,
    runRipple,
  }
}

export function useLocale() {
  initLocale()
  const localePreference = useVlSignal(localePreferenceSignal)
  const resolvedLocale = useVlSignal(resolvedLocaleSignal)
  const messages = useVlSignal(messagesSignal)
  const localeOptions = useVlSignal(localeOptionsSignal)

  return {
    localePreference,
    resolvedLocale,
    locale: resolvedLocale,
    messages,
    localeOptions,
    setLocale,
    setLocalePreference: setLocale,
    cycleLocale,
    getLocalizedPaletteName: (paletteId: string, fallbackName = '') =>
      getLocalizedPaletteName(paletteId, fallbackName, resolvedLocale),
    getLocalizedPaletteSubtitle: (paletteId: string, fallbackSubtitle = '') =>
      getLocalizedPaletteSubtitle(paletteId, fallbackSubtitle, resolvedLocale),
    getLocalizedShapeName: (shapeId: string, fallbackLabel = '') =>
      messages.shapes[shapeId] ?? (fallbackLabel || shapeId),
    getLocalizedIconGroupName: (groupId: string) =>
      getLocalizedIconGroupLabel(groupId, resolvedLocale),
  }
}

export function useToast() {
  const toast = useVlSignal(currentToastSignal)
  return {
    toast,
    ...toastActions,
  }
}

export function useViewportTier(options?: ViewportTierOptions) {
  const desktopMin = options?.dualMaxWidth ?? options?.desktopMin ?? 1080
  const phoneMax = options?.phoneMaxWidth ?? options?.phoneMax ?? 640

  const read = useCallback(() => {
    const width = typeof window !== 'undefined' ? window.innerWidth : desktopMin + 1
    const tier: ReactViewportTier =
      width <= phoneMax ? 'phone' : width <= desktopMin ? 'tablet' : 'desktop'
    return { width, tier }
  }, [desktopMin, phoneMax])

  const [state, setState] = useState(read)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const update = () => setState(read())
    update()
    window.addEventListener('resize', update, { passive: true })
    return () => window.removeEventListener('resize', update)
  }, [read])

  return {
    viewportWidth: state.width,
    viewportTier: state.tier,
    tier: state.tier === 'tablet' ? ('dual' as const) : state.tier,
    isDesktop: state.tier === 'desktop',
    isTablet: state.tier === 'tablet',
    isDual: state.tier === 'tablet',
    isPhone: state.tier === 'phone',
    isMobile: state.tier === 'phone',
  }
}

export function useBackHandler(
  isActive: boolean,
  onBack: () => boolean | void,
  priority = 100,
): void {
  const cbRef = useRef(onBack)
  cbRef.current = onBack

  useEffect(() => {
    if (!isActive) return
    return registerBackHandler(() => cbRef.current(), priority)
  }, [isActive, priority])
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

export function MotionOverlayProvider({ children }: { children?: ReactNode }) {
  const ctxVal = useMemo(() => createScopedMotionOverlayContext(), [])
  const ReactCtx = getReactContext(MOTION_OVERLAY_CONTEXT)
  return createElement(ReactCtx.Provider, { value: ctxVal }, children)
}

export function useMotionOverlay(): VlMotionOverlayContext {
  return useContext(getReactContext(MOTION_OVERLAY_CONTEXT)) ?? DEFAULT_MOTION_OVERLAY_CONTEXT
}

export function VlDockStyleProvider({
  style = 'floating',
  children,
}: {
  style?: VlDockStyle
  children?: ReactNode
}) {
  const ReactCtx = getReactContext(DOCK_STYLE_CONTEXT)
  return createElement(ReactCtx.Provider, { value: style }, children)
}

export function useDockStyle(fallback: VlDockStyle = 'floating'): VlDockStyle {
  const raw = useContext(getReactContext(DOCK_STYLE_CONTEXT))
  if (raw === null || raw === undefined) return fallback
  return unwrapValue(raw)
}

export interface ValanceProviderProps {
  theme?: ThemeModeOptions
  locale?: LocaleConfigOptions
  dockStyle?: VlDockStyle
  children?: ReactNode
}

export function ValanceProvider({
  theme,
  locale,
  dockStyle = 'floating',
  children,
}: ValanceProviderProps) {
  if (theme) configureThemeMode(theme)
  if (locale) configureLocale(locale)
  useThemeMode(theme)

  useEffect(() => {
    initLocale()
  }, [])

  return createElement(
    MotionOverlayProvider,
    null,
    createElement(VlDockStyleProvider, { style: dockStyle }, children),
  )
}

export interface UseElasticPressOptions {
  enabled?: boolean
  maxSwell?: number
  maxPull?: number
  applyTransform?: boolean
  transformAlignment?: string
  elevateWhileActive?: boolean
  captureDrag?: boolean
  onPressedChanged?: (pressed: boolean) => void
  onMotionChanged?: (motion: VlElasticMotion) => void
  promoteZ?: () => number
}

export function useElasticPress(
  elRef: RefObject<HTMLElement | null>,
  options: UseElasticPressOptions = {},
) {
  const optsRef = useRef(options)
  optsRef.current = options

  const ctrl = useMemo(
    () =>
      createElasticPressController(() => elRef.current, {
        enabled: () => optsRef.current.enabled,
        maxSwell: () => optsRef.current.maxSwell,
        maxPull: () => optsRef.current.maxPull,
        applyTransform: () => optsRef.current.applyTransform,
        transformAlignment: () => optsRef.current.transformAlignment,
        elevateWhileActive: () => optsRef.current.elevateWhileActive,
        captureDrag: () => optsRef.current.captureDrag,
        onPressedChanged: (p) => optsRef.current.onPressedChanged?.(p),
        onMotionChanged: (m) => optsRef.current.onMotionChanged?.(m),
        promoteZ: () => (optsRef.current.promoteZ ? optsRef.current.promoteZ() : 0),
      }),
    [elRef],
  )

  useEffect(() => () => ctrl.dispose(), [ctrl])

  const pressed = useVlSignal(ctrl.pressed)
  const scale = useVlSignal(ctrl.scale)
  const offsetX = useVlSignal(ctrl.offsetX)
  const offsetY = useVlSignal(ctrl.offsetY)
  const hasActiveMotion = useVlSignal(ctrl.hasActiveMotion)
  const elasticStyle = useVlSignal(ctrl.elasticStyle) as CSSProperties

  return {
    pressed,
    scale,
    offsetX,
    offsetY,
    hasActiveMotion,
    elasticStyle,
    onPointerDown: ctrl.onPointerDown,
    release: ctrl.release,
  }
}

export interface ExpandableHeaderController {
  expanded: boolean
  progress: number
  collapsed: boolean
  scrolled: boolean
  locked: boolean
  setLocked: (locked: boolean) => void
  setExpanded: (next: boolean) => void
  toggle: () => void
  onScroll: (source: number | HTMLElement | Event | { target?: unknown }) => void
  onPointerDown: (e: PointerEvent | unknown) => void
  onPointerMove: (e: PointerEvent | unknown) => void
  onPointerUp: () => void
  expand: () => void
  collapse: () => void
}

export function useExpandableHeader(
  options?: number | { initialExpanded?: boolean; pullDistancePx?: number },
): ExpandableHeaderController {
  const ctrl = useMemo(() => createExpandableHeaderController(options), []) // eslint-disable-line react-hooks/exhaustive-deps
  const expanded = useVlSignal(ctrl.expanded)
  const progress = useVlSignal(ctrl.progress)
  const scrolled = useVlSignal(ctrl.scrolled)
  const locked = useVlSignal(ctrl.locked)

  return {
    expanded,
    progress,
    collapsed: !expanded && progress < 0.15,
    scrolled,
    locked,
    setLocked: ctrl.setLocked,
    setExpanded: ctrl.setExpanded,
    toggle: ctrl.toggle,
    onScroll: ctrl.onScroll,
    onPointerDown: ctrl.onPointerDown,
    onPointerMove: ctrl.onPointerMove,
    onPointerUp: ctrl.onPointerUp,
    expand: ctrl.expand,
    collapse: ctrl.collapse,
  }
}

export function useSplitResize(options: SplitResizeOptions) {
  const optsRef = useRef(options)
  optsRef.current = options

  const ctrl = useMemo(
    () =>
      createSplitResizeController({
        get side() {
          return optsRef.current.side
        },
        getWidth: () => optsRef.current.getWidth(),
        setWidth: (n) => optsRef.current.setWidth(n),
        get minWidth() {
          return optsRef.current.minWidth
        },
        get maxWidth() {
          return optsRef.current.maxWidth
        },
        get defaultWidth() {
          return optsRef.current.defaultWidth
        },
        getMaxAllowed: () =>
          optsRef.current.getMaxAllowed ? optsRef.current.getMaxAllowed() : optsRef.current.maxWidth,
      }),
    [],
  )

  useEffect(() => () => ctrl.dispose(), [ctrl])
  const isDragging = useVlSignal(ctrl.isDragging)
  return {
    isDragging,
    startDrag: ctrl.startDrag,
    resetWidth: ctrl.resetWidth,
  }
}

export interface PushDrawerGestureOptions {
  isOpen: boolean
  setOpen: (open: boolean) => void
  drawerWidth: number
  hasLeft?: boolean
  isRightOpen?: boolean
  setRightOpen?: (open: boolean) => void
  rightDrawerWidth?: number
  hasRight?: boolean
  enabled?: boolean
  ignoreSelector?: string
  edgeZone?: number
  openVelocity?: number
  snapThreshold?: number
  animMs?: number
}

export function usePushDrawerGesture(options: PushDrawerGestureOptions) {
  const isOpenSig = useRef(signal(options.isOpen))
  const isRightOpenSig = useRef(signal(options.isRightOpen ?? false))
  const widthSig = useRef(signal(options.drawerWidth))
  const rightWidthSig = useRef(signal(options.rightDrawerWidth ?? options.drawerWidth))
  const hasLeftSig = useRef(signal(options.hasLeft ?? true))
  const hasRightSig = useRef(signal(options.hasRight ?? false))
  const enabledSig = useRef(signal(options.enabled ?? true))
  const optsRef = useRef(options)
  optsRef.current = options

  isOpenSig.current.value = options.isOpen
  isRightOpenSig.current.value = options.isRightOpen ?? false
  widthSig.current.value = options.drawerWidth
  rightWidthSig.current.value = options.rightDrawerWidth ?? options.drawerWidth
  hasLeftSig.current.value = options.hasLeft ?? true
  hasRightSig.current.value = options.hasRight ?? false
  enabledSig.current.value = options.enabled ?? true

  const ctrl = useMemo(
    () =>
      createPushDrawerController({
        isOpen: isOpenSig.current,
        setOpen: (o) => optsRef.current.setOpen(o),
        drawerWidth: widthSig.current,
        hasLeft: hasLeftSig.current,
        isRightOpen: isRightOpenSig.current,
        setRightOpen: (o) => optsRef.current.setRightOpen?.(o),
        rightDrawerWidth: rightWidthSig.current,
        hasRight: hasRightSig.current,
        enabled: enabledSig.current,
        ignoreSelector: options.ignoreSelector,
        edgeZone: options.edgeZone,
        openVelocity: options.openVelocity,
        snapThreshold: options.snapThreshold,
        animMs: options.animMs,
      }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  )

  useEffect(() => () => ctrl.dispose(), [ctrl])

  return {
    progress: useVlSignal(ctrl.progress),
    rightProgress: useVlSignal(ctrl.rightProgress),
    isDragging: useVlSignal(ctrl.isDragging),
    velocity: useVlSignal(ctrl.velocity),
    animateTo: ctrl.animateTo,
    onPointerDown: ctrl.onPointerDown,
    onClickCapture: ctrl.onClickCapture,
  }
}

export function useNavScrubGesture(options: NavScrubGestureOptions) {
  const optsRef = useRef(options)
  optsRef.current = options

  const ctrl = useMemo(
    () =>
      createNavScrubController({
        get axis() {
          return optsRef.current.axis
        },
        getContainer: () => optsRef.current.getContainer(),
        getItems: () => optsRef.current.getItems(),
        isDisabled: (i) => Boolean(optsRef.current.isDisabled?.(i)),
        getActiveIndex: () => optsRef.current.getActiveIndex?.() ?? -1,
        getGroupIndices: (i) => optsRef.current.getGroupIndices?.(i) ?? null,
        get scrollSafeTouch() {
          return optsRef.current.scrollSafeTouch
        },
        containerFollow: () => {
          const cf = optsRef.current.containerFollow
          return typeof cf === 'function' ? cf() : (cf ?? false)
        },
        maxOvershoot: () => {
          const mo = optsRef.current.maxOvershoot
          return typeof mo === 'function' ? mo() : (mo ?? 0)
        },
        onHoverChange: (i) => optsRef.current.onHoverChange?.(i),
        onCommit: (i, e) => optsRef.current.onCommit(i, e),
      }),
    [],
  )

  useEffect(() => () => ctrl.dispose(), [ctrl])

  return {
    pressed: useVlSignal(ctrl.pressed),
    dragging: useVlSignal(ctrl.dragging),
    hoverIndex: useVlSignal(ctrl.hoverIndex),
    coveredIndex: useVlSignal(ctrl.coveredIndex),
    dragStartPos: useVlSignal(ctrl.dragStartPos),
    dragSize: useVlSignal(ctrl.dragSize),
    pressTargetPos: useVlSignal(ctrl.pressTargetPos),
    pressTargetSize: useVlSignal(ctrl.pressTargetSize),
    followX: useVlSignal(ctrl.followX),
    followY: useVlSignal(ctrl.followY),
    onPointerDown: ctrl.onPointerDown,
    consumeSuppressedClick: ctrl.consumeSuppressedClick,
  }
}

export function useWidthTransition(defaultOptions?: WidthTransitionOptions) {
  const ctrl = useMemo(() => createWidthTransitionController(defaultOptions), []) // eslint-disable-line react-hooks/exhaustive-deps
  return {
    isWidthMorphing: useVlSignal(ctrl.isWidthMorphing),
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
  type ReactViewportTier as ViewportTier,
  type ViewportTierOptions,
  type VlElasticMotion,
  type SplitResizeOptions,
  type NavScrubGestureOptions,
  type NavScrubItemMetric,
  type NavContainerFollowConfig,
  type WidthTransitionOptions,
}
