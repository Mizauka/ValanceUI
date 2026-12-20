/**
 * Valance UI — Universal Lightweight Virtual Node & Per-Factory JSX Runtime (`vl`)
 * Compiles JSX in `src/components/*.tsx` into framework-agnostic `VlNode` trees
 * with zero React or Vue runtime dependency.
 */

import type { VlContextKey } from './context'

export interface VlDomRef<E extends Element = HTMLElement> {
  (el: E | null): void
  current: E | null
  value: E | null
}

export function domRef<E extends Element = HTMLElement>(
  onChange?: (el: E | null) => void,
): VlDomRef<E> {
  const fn = ((el: E | null) => {
    fn.current = el
    fn.value = el
    onChange?.(el)
  }) as VlDomRef<E>
  fn.current = null
  fn.value = null
  return fn
}

export function rawEvent<E extends Event = Event>(ev: unknown): E {
  if (ev && typeof ev === 'object' && 'nativeEvent' in ev) {
    return (ev as { nativeEvent: E }).nativeEvent
  }
  return ev as E
}

export type VlKey = string | number | null
export type VlStyleRecord = Record<string, any>
export type VlStyle = VlStyleRecord

export interface VlComponentTag<P = any, Exposed extends Record<string, any> = {}> {
  (
    props: Omit<P, 'children'> & {
      key?: string | number | null
      children?: P extends { children?: infer C } ? C : VlChild | ((...args: any[]) => VlChild)
    },
  ): VlNode
  readonly __vlComponent: true
  readonly __vlExposed?: Exposed
  readonly name: string
  readonly _spec: any
}

export type VlChild =
  | VlElementNode
  | VlFragmentNode
  | VlPortalNode
  | VlContextNode<any>
  | VlHostSlotNode
  | string
  | number
  | boolean
  | null
  | undefined
  | VlChild[]

export type VlNode = VlChild

export interface VlElementNode {
  readonly __vlKind: 'element'
  readonly tag: string | VlComponentTag<any>
  readonly props: Record<string, any> | null
  readonly children: VlChild[]
}

export interface VlFragmentNode {
  readonly __vlKind: 'fragment'
  readonly key?: string | number | null
  readonly children: VlChild[]
}

export interface VlPortalNode {
  readonly __vlKind: 'portal'
  readonly target?: Element | string | null
  readonly disabled?: boolean
  readonly key?: string | number | null
  readonly children: VlChild[]
}

export interface VlContextNode<T = any> {
  readonly __vlKind: 'context'
  readonly context: VlContextKey<T>
  readonly value: T
  readonly key?: string | number | null
  readonly children: VlChild[]
}

export interface VlHostSlotNode {
  readonly __vlKind: 'host-slot'
  readonly key?: string | number | null
  readonly render: () => unknown
}

export function hostSlot(render: () => unknown, key?: string | number | null): VlHostSlotNode {
  return {
    __vlKind: 'host-slot',
    key,
    render,
  }
}

export function VlFragment(props: { key?: string | number | null; children?: VlChild } | null, ...rest: VlChild[]): VlFragmentNode {
  const children = rest.length > 0 ? rest : props?.children !== undefined ? [props.children] : []
  return {
    __vlKind: 'fragment',
    key: props?.key,
    children,
  }
}

export function VlPortal(
  props: {
    target?: Element | string | null
    disabled?: boolean
    key?: string | number | null
    children?: VlChild
  },
  ...rest: VlChild[]
): VlPortalNode {
  const children = rest.length > 0 ? rest : props.children !== undefined ? [props.children] : []
  return {
    __vlKind: 'portal',
    target: props.target,
    disabled: props.disabled,
    key: props.key,
    children,
  }
}

export function VlContextProvider<T>(
  props: {
    context: VlContextKey<T>
    value: T
    key?: string | number | null
    children?: VlChild
  },
  ...rest: VlChild[]
): VlContextNode<T> {
  const children = rest.length > 0 ? rest : props.children !== undefined ? [props.children] : []
  return {
    __vlKind: 'context',
    context: props.context,
    value: props.value,
    key: props.key,
    children,
  }
}

export function vl(
  tag: string | VlComponentTag<any> | ((props: any, ...children: VlChild[]) => VlNode),
  props: Record<string, any> | null,
  ...children: VlChild[]
): VlNode {
  if (typeof tag === 'function' && !('__vlComponent' in tag)) {
    const merged = children.length > 0 ? { ...(props ?? {}), children } : (props ?? {})
    return tag(merged, ...children)
  }
  return {
    __vlKind: 'element',
    tag: tag as string | VlComponentTag<any>,
    props,
    children,
  }
}

export interface VlDomProps {
  key?: string | number | null
  ref?: ((el: any) => void) | VlDomRef<any> | null
  id?: string
  class?: string
  className?: string
  style?: VlStyleRecord | string
  role?: string
  title?: string
  tabIndex?: number
  disabled?: boolean
  checked?: boolean
  value?: string | number
  defaultValue?: string | number
  type?: string
  name?: string
  placeholder?: string
  readOnly?: boolean
  required?: boolean
  autoFocus?: boolean
  autoComplete?: string
  min?: number | string
  max?: number | string
  step?: number | string
  rows?: number
  cols?: number
  maxLength?: number
  multiple?: boolean
  accept?: string
  href?: string
  target?: string
  rel?: string
  src?: string
  alt?: string
  width?: number | string
  height?: number | string
  htmlFor?: string
  for?: string
  colSpan?: number
  rowSpan?: number
  draggable?: boolean | 'true' | 'false'
  // SVG attributes
  viewBox?: string
  fill?: string
  stroke?: string
  strokeWidth?: number | string
  'stroke-width'?: number | string
  strokeLinecap?: string
  'stroke-linecap'?: string
  strokeLinejoin?: string
  'stroke-linejoin'?: string
  strokeDasharray?: number | string
  'stroke-dasharray'?: number | string
  strokeDashoffset?: number | string
  'stroke-dashoffset'?: number | string
  fillRule?: string
  'fill-rule'?: string
  clipRule?: string
  'clip-rule'?: string
  clipPath?: string
  'clip-path'?: string
  d?: string
  cx?: number | string
  cy?: number | string
  r?: number | string
  rx?: number | string
  ry?: number | string
  x?: number | string
  y?: number | string
  x1?: number | string
  y1?: number | string
  x2?: number | string
  y2?: number | string
  points?: string
  transform?: string
  opacity?: number | string
  preserveAspectRatio?: string
  xmlns?: string
  // DOM events
  onClick?: (e: MouseEvent) => void
  onClickCapture?: (e: MouseEvent) => void
  onDblClick?: (e: MouseEvent) => void
  onDoubleClick?: (e: MouseEvent) => void
  onContextMenu?: (e: MouseEvent) => void
  onMouseDown?: (e: MouseEvent) => void
  onMouseMove?: (e: MouseEvent) => void
  onMouseUp?: (e: MouseEvent) => void
  onMouseEnter?: (e: MouseEvent) => void
  onMouseLeave?: (e: MouseEvent) => void
  onPointerDown?: (e: PointerEvent) => void
  onPointerMove?: (e: PointerEvent) => void
  onPointerUp?: (e: PointerEvent) => void
  onPointerCancel?: (e: PointerEvent) => void
  onPointerEnter?: (e: PointerEvent) => void
  onPointerLeave?: (e: PointerEvent) => void
  onTouchStart?: (e: TouchEvent) => void
  onTouchMove?: (e: TouchEvent) => void
  onTouchEnd?: (e: TouchEvent) => void
  onTouchCancel?: (e: TouchEvent) => void
  onWheel?: (e: WheelEvent) => void
  onScroll?: (e: Event) => void
  onFocus?: (e: FocusEvent) => void
  onBlur?: (e: FocusEvent) => void
  onKeyDown?: (e: KeyboardEvent) => void
  onKeyUp?: (e: KeyboardEvent) => void
  onInput?: (e: Event) => void
  onChange?: (e: Event) => void
  onDragEnter?: (e: DragEvent) => void
  onDragOver?: (e: DragEvent) => void
  onDragLeave?: (e: DragEvent) => void
  onDrop?: (e: DragEvent) => void
  onAnimationEnd?: (e: AnimationEvent) => void
  onTransitionEnd?: (e: TransitionEvent) => void
  children?: VlChild
  [attr: string]: any
}

// Per-factory JSX namespace (`jsxFactory: "vl"`) — completely isolated from global Vue/React JSX!
export namespace vl {
  export namespace JSX {
    export type Element = VlNode
    export type ElementClass = never
    export interface ElementAttributesProperty {
      _phantomProps: {}
    }
    export interface ElementChildrenAttribute {
      children: {}
    }
    export interface IntrinsicAttributes {
      key?: string | number | null
    }
    export interface IntrinsicElements {
      [elemName: string]: VlDomProps
    }
  }
}

export function cx(...parts: Array<string | false | null | undefined | Record<string, boolean | undefined>>): string {
  const out: string[] = []
  for (const p of parts) {
    if (!p) continue
    if (typeof p === 'string') {
      const trimmed = p.trim()
      if (trimmed) out.push(trimmed)
    } else if (typeof p === 'object') {
      for (const [k, v] of Object.entries(p)) {
        if (v) out.push(k)
      }
    }
  }
  return out.join(' ')
}
