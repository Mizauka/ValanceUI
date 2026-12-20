/**
 * Valance UI — Cross-Framework Scoped Context Descriptor
 * Maps to native `provide`/`inject` in Vue 3 and native `React.Context` in React 18/19.
 */

export interface VlContextKey<T> {
  readonly __vlContext: true
  readonly id: symbol
  readonly name: string
  readonly defaultValue: T
  /** Lazy native React.Context cache populated by the React adapter */
  _reactContext?: unknown
}

export function createVlContext<T>(name: string, defaultValue: T): VlContextKey<T> {
  return {
    __vlContext: true,
    id: Symbol(name),
    name,
    defaultValue,
  }
}
