/**
 * Valance UI — Universal Component Definition Contract (`defineVlComponent`)
 * Authors write component logic, signals, physics, and render tree ONCE.
 * `adaptToVue` and `adaptToReact` compile this contract into native Vue 3 & React 18/19 components.
 */

import type { VlContextKey } from './context'
import { signal, watch, type VlSignal } from './signal'
import type { VlComponentTag, VlNode } from './vnode'

export type VlFramework = 'vue' | 'react'

export interface VlPropSchema<T = any> {
  readonly __vlPropSchema: true
  readonly kind: 'boolean' | 'any'
  readonly defaultValue: T | (() => T) | undefined
}

export const VlProp = {
  bool(defaultValue?: boolean): VlPropSchema<boolean | undefined> {
    return { __vlPropSchema: true, kind: 'boolean', defaultValue }
  },
  def<T>(defaultValue: T | (() => T)): VlPropSchema<T> {
    return {
      __vlPropSchema: true,
      kind: typeof defaultValue === 'boolean' ? 'boolean' : 'any',
      defaultValue,
    }
  },
  optional<T = any>(): VlPropSchema<T | undefined> {
    return { __vlPropSchema: true, kind: 'any', defaultValue: undefined }
  },
}

export type VlPropsConfig = Record<string, VlPropSchema<any> | boolean | number | string | null | undefined>

export interface VlModelBinding<T> {
  readonly value: T
  set(next: T): void
}

export interface VlModelOptions<T> {
  /** Primary Vue v-model prop name (default `'modelValue'`) */
  prop?: string
  /** Alias prop names accepted from React/Vue callers (e.g. `['value', 'checked', 'activeId']`) */
  aliases?: string[]
  /** Uncontrolled initial fallback prop name (e.g. `'defaultOpen'`, `'defaultValue'`) */
  defaultProp?: string
  /** Fallback value when neither controlled prop nor defaultProp is supplied */
  defaultValue: T
  /** Vue update event name (defaults to `'update:${prop}'`) */
  vueEvent?: string
  /** React change callback prop name (defaults to `'onChange'` for `modelValue`, else `'on${CapProp}Change'`) */
  reactEvent?: string
}

export interface VlSetupContext<
  Props extends Record<string, any> = Record<string, any>,
  Exposed extends Record<string, any> = Record<string, any>,
> {
  readonly framework: VlFramework
  /** Reactive resolved props (with defaults applied; reading properties tracks dependency) */
  readonly props: Readonly<Props>
  /** Raw props without defaults (for checking whether a prop was explicitly passed / controlled) */
  readonly rawProps: Readonly<Record<string, any>>
  /** Create a dual-framework controlled/uncontrolled model binding (`v-model` <-> `value`/`onChange`) */
  model<T>(options: VlModelOptions<T>): VlModelBinding<T>
  /** Emit a semantic event (`'click'` -> Vue `@click` / React `onClick`; `'press-change'` -> `@press-change` / `onPressChange`) */
  emit(event: string, ...args: any[]): void
  /** Emit framework-idiomatic argument lists where Vue and React signatures intentionally differ */
  emitCompat(event: string, payloads: { vue: any[]; react: any[] }): void
  /** Render a named or `'default'` slot (automatically normalizes `kebab-case` <-> `camelCase` & `children`) */
  slot(name?: string, scope?: Record<string, any>): VlNode
  /** Check whether the caller supplied a slot / render prop / ReactNode prop */
  hasSlot(name?: string): boolean
  /** Read a scoped `VlContextKey` provided by an ancestor component */
  inject<T>(key: VlContextKey<T>): T
  /** Run after initial DOM mount; optional returned function runs on unmount */
  onMount(effect: () => void | (() => void)): void
  /** Register a cleanup callback executed on component unmount */
  onCleanup(cleanup: () => void): void
  /** Reactive watcher automatically disposed when the component unmounts */
  watch<T>(
    source: () => T,
    cb: (next: T, prev: T | undefined) => void,
    options?: { immediate?: boolean },
  ): () => void
  /** Expose an imperative handle (Vue `defineExpose` / React `useImperativeHandle`) */
  expose(handle: Exposed): void
}

export interface VlComponentSpec<
  Props extends Record<string, any> = Record<string, any>,
  Exposed extends Record<string, any> = Record<string, any>,
> {
  name: string
  /** Declared prop schema/defaults (used for Vue `props` registration & default resolution) */
  props?: VlPropsConfig
  /** Declared Vue emit names (auto-populated with model `update:*` events as well) */
  emits?: string[]
  /** Named slots accepted as React props (so React adapter excludes them from DOM fallthrough attrs) */
  slots?: string[]
  setup(ctx: VlSetupContext<Props, Exposed>): () => VlNode
}

export interface VlNormalizedPropEntry {
  kind: 'boolean' | 'any'
  defaultValue: any
}

export function normalizePropsConfig(config?: VlPropsConfig): Record<string, VlNormalizedPropEntry> {
  const out: Record<string, VlNormalizedPropEntry> = {}
  if (!config) return out
  for (const [key, raw] of Object.entries(config)) {
    if (raw && typeof raw === 'object' && '__vlPropSchema' in raw) {
      out[key] = {
        kind: raw.kind,
        defaultValue: raw.defaultValue,
      }
    } else {
      out[key] = {
        kind: typeof raw === 'boolean' ? 'boolean' : 'any',
        defaultValue: raw,
      }
    }
  }
  return out
}

export function resolvePropDefault(entry: VlNormalizedPropEntry | undefined): any {
  if (!entry) return undefined
  return typeof entry.defaultValue === 'function' ? entry.defaultValue() : entry.defaultValue
}

export function toCamelCase(name: string): string {
  return name.replace(/-([a-z0-9])/g, (_, ch: string) => ch.toUpperCase())
}

export function toKebabCase(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

export function eventToReactHandlerName(event: string): string {
  if (event.startsWith('update:')) {
    const prop = toCamelCase(event.slice(7))
    if (prop === 'modelValue') return 'onChange'
    return `on${prop.charAt(0).toUpperCase()}${prop.slice(1)}Change`
  }
  const camel = toCamelCase(event)
  return `on${camel.charAt(0).toUpperCase()}${camel.slice(1)}`
}

export function createModelBinding<T>(
  options: VlModelOptions<T>,
  getRawProps: () => Record<string, any>,
  framework: VlFramework,
  emitVue: (ev: string, ...args: any[]) => void,
): VlModelBinding<T> {
  const primary = options.prop ?? 'modelValue'
  const aliases = options.aliases ?? []
  const allPropKeys = [primary, ...aliases]
  const vueEvent = options.vueEvent ?? `update:${primary}`
  const reactEvent =
    options.reactEvent ??
    (primary === 'modelValue'
      ? 'onChange'
      : `on${primary.charAt(0).toUpperCase()}${primary.slice(1)}Change`)

  const initRaw = getRawProps()
  const initialFallback =
    options.defaultProp && initRaw[options.defaultProp] !== undefined
      ? (initRaw[options.defaultProp] as T)
      : options.defaultValue
  const internal: VlSignal<T> = signal<T>(initialFallback)

  return {
    get value(): T {
      const raw = getRawProps()
      for (const k of allPropKeys) {
        if (raw[k] !== undefined) {
          return raw[k] as T
        }
      }
      return internal.value
    },
    set(next: T): void {
      internal.value = next
      if (framework === 'vue') {
        emitVue(vueEvent, next)
      } else {
        const raw = getRawProps()
        const handler = raw[reactEvent]
        if (typeof handler === 'function') {
          handler(next)
        }
        // Also support Vue-style callback prop if passed directly in JSX
        const altKey = eventToReactHandlerName(vueEvent)
        if (altKey !== reactEvent && typeof raw[altKey] === 'function') {
          raw[altKey](next)
        }
      }
    },
  }
}

export function createComponentWatcher<T>(
  registerCleanup: (fn: () => void) => void,
  source: () => T,
  cb: (next: T, prev: T | undefined) => void,
  options?: { immediate?: boolean },
): () => void {
  const stop = watch(source, cb, options)
  registerCleanup(stop)
  return stop
}

export function defineVlComponent<
  Props extends Record<string, any> = Record<string, any>,
  Exposed extends Record<string, any> = {},
>(spec: VlComponentSpec<Props, Exposed>): VlComponentTag<Props, Exposed> {
  const tag = ((props: any) => ({
    __vlKind: 'element' as const,
    tag: tag as VlComponentTag<Props, Exposed>,
    props,
    children: props?.children !== undefined ? [props.children] : [],
  })) as VlComponentTag<Props, Exposed>
  Object.defineProperties(tag, {
    __vlComponent: { value: true, enumerable: true },
    name: { value: spec.name, configurable: true },
    _spec: { value: spec, enumerable: false },
  })
  return tag
}
