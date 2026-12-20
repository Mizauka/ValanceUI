import {
  createElasticPressController,
  type VlElasticMotion,
} from '../../controllers/elasticPressController'
import {
  MOTION_OVERLAY_CONTEXT,
  createScopedMotionOverlayContext,
} from '../../controllers/motionOverlayController'
import { defineVlComponent, VlProp } from '../../kernel/component'
import { computed, signal } from '../../kernel/signal'
import { cx, domRef, VlContextProvider, VlFragment, vl } from '../../kernel/vnode'
import { messagesSignal } from '../../stores/localeStore'
import { getSampledM3Loop, interpolateLoops, loopToSvgPath } from '../../styles/m3ShapeMorph'
import { getM3ShapePath, type M3ShapeName } from '../../styles/m3Shapes'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'

// ─── VlButton ────────────────────────────────────────────────────────
export type VlButtonVariant =
  | 'primary'
  | 'primary-soft'
  | 'primarySoft'
  | 'secondary'
  | 'neutral'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'danger-soft'

export type VlButtonSize = 'xs' | 'sm' | 'md' | 'lg'
export type VlButtonShape = 'morph' | 'rect' | 'pill' | 'circle'
export type VlMouseEvent = MouseEvent & { readonly nativeEvent: MouseEvent }
export type VlPointerEvent = PointerEvent & { readonly nativeEvent: PointerEvent }

export interface VlButtonProps {
  variant?: VlButtonVariant
  size?: VlButtonSize
  shape?: VlButtonShape
  icon?: IconName
  iconRight?: IconName
  iconTurns?: number
  iconRightTurns?: number
  loading?: boolean
  disabled?: boolean
  block?: boolean
  active?: boolean
  elastic?: boolean
  type?: 'button' | 'submit' | 'reset'
  title?: string
  onClick?: (e: VlMouseEvent) => void
  onPointerDown?: (e: VlPointerEvent) => void
  className?: string
  style?: Record<string, any>
  children?: any
}

const BTN_ICON_SIZE: Record<VlButtonSize, number> = {
  xs: 11,
  sm: 12,
  md: 14,
  lg: 15,
}

export const VlButton = defineVlComponent<VlButtonProps>({
  name: 'VlButton',
  props: {
    variant: VlProp.def<VlButtonVariant>('neutral'),
    size: VlProp.def<VlButtonSize>('md'),
    shape: VlProp.def<VlButtonShape>('morph'),
    icon: VlProp.optional<IconName>(),
    iconRight: VlProp.optional<IconName>(),
    iconTurns: 0,
    iconRightTurns: 0,
    loading: false,
    disabled: false,
    block: false,
    active: false,
    elastic: true,
    type: VlProp.def<'button' | 'submit' | 'reset'>('button'),
    title: VlProp.optional<string>(),
  },
  emits: ['click', 'pointerdown'],
  setup(ctx) {
    const btnRef = domRef<HTMLButtonElement>()
    const overlay = ctx.inject(MOTION_OVERLAY_CONTEXT)
    const isDisabled = computed(() => Boolean(ctx.props.disabled || ctx.props.loading))

    const elasticCtrl = createElasticPressController(() => btnRef.current, {
      enabled: () => Boolean(ctx.props.elastic && !isDisabled.value),
      promoteZ: overlay.promote,
    })
    ctx.onCleanup(() => elasticCtrl.dispose())

    return () => {
      const {
        variant = 'neutral',
        size = 'md',
        shape = 'morph',
        icon,
        iconRight,
        iconTurns = 0,
        iconRightTurns = 0,
        loading,
        block,
        active,
        elastic,
        type = 'button',
        title,
      } = ctx.props
      const dis = isDisabled.value
      const normalizedVariant = variant === 'primarySoft' ? 'primary-soft' : variant
      const iconSize = BTN_ICON_SIZE[size]
      const hasDefaultSlot = ctx.hasSlot('default')

      return (
        <button
          ref={btnRef}
          type={type}
          title={title}
          disabled={dis}
          data-no-drawer-gesture={elastic && !dis ? '' : undefined}
          data-no-header-drag={elastic && !dis ? '' : undefined}
          class={cx(
            'vl-btn',
            `v-${normalizedVariant}`,
            `s-${shape}`,
            `sz-${size}`,
            block && 'is-block',
            active && 'is-active',
            loading && 'is-loading',
            elasticCtrl.pressed.value && !dis && 'is-pressed',
          )}
          style={elasticCtrl.elasticStyle.value}
          onPointerDown={(e) => {
            elasticCtrl.onPointerDown(e)
            ctx.emit('pointerdown', e)
          }}
          onClick={(e) => {
            if (!dis) ctx.emit('click', e)
          }}
        >
          {loading ? (
            <VlIcon name="refresh" size={iconSize} spin />
          ) : (
            icon && (
              <span
                class="vl-btn-icon-rot"
                style={iconTurns ? { transform: `rotate(${iconTurns}turn)` } : undefined}
              >
                <VlIcon name={icon} size={iconSize} />
              </span>
            )
          )}
          {hasDefaultSlot && <span class="vl-btn-label">{ctx.slot('default')}</span>}
          {iconRight && !loading && (
            <span
              class="vl-btn-icon-rot"
              style={iconRightTurns ? { transform: `rotate(${iconRightTurns}turn)` } : undefined}
            >
              <VlIcon name={iconRight} size={iconSize} />
            </span>
          )}
        </button>
      )
    }
  },
})

// ─── VlIconButton ────────────────────────────────────────────────────
export interface VlHitPadding {
  top?: number
  right?: number
  bottom?: number
  left?: number
}

export interface VlIconButtonProps {
  icon?: IconName
  size?: VlButtonSize
  tone?: 'primary' | 'secondary' | 'danger' | 'neutral'
  variant?: 'ghost' | 'neutral' | 'primary' | 'primary-soft' | 'outline' | 'danger'
  shape?: 'circle' | 'rect' | 'morph'
  surface?: 'chip' | 'transparent'
  morphOnHover?: boolean
  circular?: boolean
  active?: boolean
  elastic?: boolean
  disabled?: boolean
  hitPadding?: number | VlHitPadding
  iconTurns?: number
  title?: string
  ariaLabel?: string
  label?: string
  type?: 'button' | 'submit' | 'reset'
  onClick?: (e: VlMouseEvent) => void
  onPointerDown?: (e: VlPointerEvent) => void
  className?: string
  style?: Record<string, any>
  children?: any
}

const ICON_BTN_ICON_SIZE: Record<VlButtonSize, number> = {
  xs: 10,
  sm: 13,
  md: 15,
  lg: 18,
}

const ICON_BTN_BOX_PX: Record<VlButtonSize, number> = {
  xs: 20,
  sm: 28,
  md: 32,
  lg: 36,
}

export const VlIconButton = defineVlComponent<VlIconButtonProps>({
  name: 'VlIconButton',
  props: {
    icon: VlProp.optional<IconName>(),
    size: VlProp.def<VlButtonSize>('md'),
    tone: VlProp.def<'primary' | 'secondary' | 'danger' | 'neutral'>('primary'),
    variant: VlProp.optional<'ghost' | 'neutral' | 'primary' | 'primary-soft' | 'outline' | 'danger'>(),
    shape: VlProp.optional<'circle' | 'rect' | 'morph'>(),
    surface: VlProp.optional<'chip' | 'transparent'>(),
    morphOnHover: VlProp.bool(),
    circular: VlProp.bool(),
    active: false,
    elastic: true,
    disabled: false,
    hitPadding: VlProp.optional<number | VlHitPadding>(),
    iconTurns: 0,
    title: VlProp.optional<string>(),
    ariaLabel: VlProp.optional<string>(),
    label: VlProp.optional<string>(),
    type: VlProp.def<'button' | 'submit' | 'reset'>('button'),
  },
  emits: ['click', 'pointerdown'],
  setup(ctx) {
    const btnRef = domRef<HTMLButtonElement>()
    const overlay = ctx.inject(MOTION_OVERLAY_CONTEXT)

    const resolvedPad = computed(() => {
      const hp = ctx.props.hitPadding
      if (hp === undefined || hp === 0) return { top: 0, right: 0, bottom: 0, left: 0 }
      if (typeof hp === 'number') return { top: hp, right: hp, bottom: hp, left: hp }
      return {
        top: hp.top ?? 0,
        right: hp.right ?? 0,
        bottom: hp.bottom ?? 0,
        left: hp.left ?? 0,
      }
    })

    const hasHitPadding = computed(() => {
      const p = resolvedPad.value
      return p.top > 0 || p.right > 0 || p.bottom > 0 || p.left > 0
    })

    const transformAlignment = computed(() => {
      if (!hasHitPadding.value) return 'center center'
      const p = resolvedPad.value
      const s = ICON_BTN_BOX_PX[ctx.props.size ?? 'md']
      const totalW = s + p.left + p.right
      const totalH = s + p.top + p.bottom
      const cxPct = ((p.left + s / 2) / totalW) * 100
      const cyPct = ((p.top + s / 2) / totalH) * 100
      return `${cxPct.toFixed(2)}% ${cyPct.toFixed(2)}%`
    })

    const lockedMaxSwell = computed(() => {
      if (!hasHitPadding.value) return undefined
      const s = ICON_BTN_BOX_PX[ctx.props.size ?? 'md']
      return Math.max(0.03, Math.min(0.18, 7.5 / Math.max(38, s)))
    })

    const elasticCtrl = createElasticPressController(() => btnRef.current, {
      enabled: () => Boolean(ctx.props.elastic && !ctx.props.disabled),
      maxSwell: () => lockedMaxSwell.value,
      transformAlignment: () => transformAlignment.value,
      promoteZ: overlay.promote,
    })
    ctx.onCleanup(() => elasticCtrl.dispose())

    return () => {
      const {
        icon,
        size = 'md',
        tone = 'primary',
        variant,
        shape,
        surface,
        morphOnHover,
        circular,
        active,
        elastic,
        disabled,
        iconTurns = 0,
        title,
        ariaLabel,
        label,
        type = 'button',
      } = ctx.props

      const resolvedSurface =
        surface ??
        (variant === 'ghost'
          ? 'transparent'
          : variant === 'neutral'
            ? 'chip'
            : variant === 'outline'
              ? 'outline'
              : variant === 'primary'
                ? 'primary'
                : variant === 'primary-soft'
                  ? 'primary-soft'
                  : variant === 'danger'
                    ? 'danger'
                    : 'chip')

      const isCircular = circular ?? shape === 'circle'
      const isMorph = morphOnHover ?? (shape !== undefined ? shape === 'morph' : true)
      const resolvedTone = variant === 'danger' ? 'danger' : tone
      const p = resolvedPad.value
      const hasPad = hasHitPadding.value

      const hostStyle: Record<string, string | number | undefined> = {
        ...elasticCtrl.elasticStyle.value,
        ...(hasPad
          ? {
              padding: `${p.top}px ${p.right}px ${p.bottom}px ${p.left}px`,
            }
          : {}),
      }

      return (
        <button
          ref={btnRef}
          type={type}
          disabled={disabled}
          title={title ?? label}
          aria-label={ariaLabel ?? label ?? title}
          aria-pressed={active || undefined}
          data-no-drawer-gesture={elastic && !disabled ? '' : undefined}
          data-no-header-drag={elastic && !disabled ? '' : undefined}
          style={hostStyle}
          class={cx(
            'vl-icon-btn',
            `sz-${size}`,
            `t-${resolvedTone}`,
            `surf-${resolvedSurface}`,
            active && 'is-active',
            isMorph && !isCircular && 'morph-hover',
            isCircular && 'is-circular',
            elasticCtrl.pressed.value && !disabled && 'is-pressed',
            hasPad && 'has-hit-padding',
          )}
          onPointerDown={(e) => {
            elasticCtrl.onPointerDown(e)
            ctx.emit('pointerdown', e)
          }}
          onClick={(e) => {
            if (!disabled) ctx.emit('click', e)
          }}
        >
          <span class="vl-icon-btn-visual">
            <span
              class="vl-icon-btn-rot"
              style={iconTurns ? { transform: `rotate(${iconTurns}turn)` } : undefined}
            >
              {ctx.hasSlot('default')
                ? ctx.slot('default')
                : icon && <VlIcon name={icon} size={ICON_BTN_ICON_SIZE[size]} />}
            </span>
          </span>
        </button>
      )
    }
  },
})

// ─── VlBadge ─────────────────────────────────────────────────────────
export interface VlBadgeProps {
  tone?: 'neutral' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info'
  variant?: 'soft' | 'solid'
  size?: 'xs' | 'sm' | 'md'
  shape?: 'pill' | 'rect'
  dot?: boolean
  icon?: IconName
  className?: string
  style?: Record<string, any>
  children?: any
}

export const VlBadge = defineVlComponent<VlBadgeProps>({
  name: 'VlBadge',
  props: {
    tone: VlProp.def<NonNullable<VlBadgeProps['tone']>>('primary'),
    variant: VlProp.def<'soft' | 'solid'>('soft'),
    size: VlProp.def<'xs' | 'sm' | 'md'>('sm'),
    shape: VlProp.def<'pill' | 'rect'>('pill'),
    dot: false,
    icon: VlProp.optional<IconName>(),
  },
  setup(ctx) {
    return () => {
      const { tone = 'primary', variant = 'soft', size = 'sm', shape = 'pill', dot, icon } = ctx.props
      return (
        <span
          class={cx(
            'vl-badge',
            shape === 'pill' ? 'shape-pill' : 'shape-rect',
            `t-${tone}`,
            `v-${variant}`,
            `sz-${size}`,
            dot && 'is-dot',
          )}
        >
          {dot && <span class="vl-badge-dot shape-circle" aria-hidden="true" />}
          {icon && <VlIcon name={icon} size={size === 'xs' ? 10 : 11} />}
          {ctx.slot('default')}
        </span>
      )
    }
  },
})

// ─── VlTag ───────────────────────────────────────────────────────────
export interface VlTagProps {
  shape?: 'pill' | 'rect'
  tone?: 'neutral' | 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'info'
  size?: 'sm' | 'md'
  icon?: IconName
  active?: boolean
  selected?: boolean
  clickable?: boolean
  closable?: boolean
  onClose?: () => void
  onClick?: (e: MouseEvent) => void
  className?: string
  style?: Record<string, any>
  children?: any
}

export const VlTag = defineVlComponent<VlTagProps>({
  name: 'VlTag',
  props: {
    shape: VlProp.def<'pill' | 'rect'>('pill'),
    tone: VlProp.def<NonNullable<VlTagProps['tone']>>('primary'),
    size: VlProp.def<'sm' | 'md'>('md'),
    icon: VlProp.optional<IconName>(),
    active: VlProp.bool(),
    selected: VlProp.bool(),
    clickable: false,
    closable: false,
  },
  emits: ['close', 'click'],
  setup(ctx) {
    return () => {
      const { shape = 'pill', tone = 'primary', size = 'md', icon, active, selected, clickable, closable } =
        ctx.props
      const isActive = Boolean(active ?? selected)
      const hasOnClick = typeof ctx.rawProps.onClick === 'function'
      const isClickable = Boolean(clickable || hasOnClick)
      const messages = messagesSignal.value

      return (
        <span
          role={isClickable ? 'button' : undefined}
          tabIndex={isClickable ? 0 : undefined}
          class={cx(
            'vl-tag',
            shape === 'pill' ? 'shape-pill' : 'shape-rect',
            `t-${tone}`,
            `sz-${size}`,
            isActive && 'is-active',
            isClickable && 'is-clickable',
          )}
          onClick={isClickable ? (e) => ctx.emit('click', e) : undefined}
          onKeyDown={(e) => {
            if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault()
              ctx.emit('click', e)
            }
          }}
        >
          {icon && <VlIcon name={icon} size={size === 'sm' ? 11 : 12} />}
          <span class="vl-tag-label">{ctx.slot('default')}</span>
          {closable && (
            <button
              type="button"
              class="vl-tag-close shape-circle"
              aria-label={messages.tag.removeAria}
              onClick={(e) => {
                e.stopPropagation()
                ctx.emit('close')
              }}
            >
              <VlIcon name="close" size={9} />
            </button>
          )}
        </span>
      )
    }
  },
})

// ─── VlDivider ───────────────────────────────────────────────────────
export interface VlDividerProps {
  orientation?: 'horizontal' | 'vertical'
  strong?: boolean
  label?: string
  spacing?: 'none' | 'sm' | 'md'
  thickness?: number
  className?: string
  style?: Record<string, any>
}

export const VlDivider = defineVlComponent<VlDividerProps>({
  name: 'VlDivider',
  props: {
    orientation: VlProp.def<'horizontal' | 'vertical'>('horizontal'),
    strong: false,
    label: VlProp.optional<string>(),
    spacing: VlProp.def<'none' | 'sm' | 'md'>('none'),
    thickness: 1,
  },
  setup(ctx) {
    return () => {
      const { orientation = 'horizontal', strong, label, spacing = 'none', thickness = 1 } = ctx.props
      return (
        <div
          role="separator"
          aria-orientation={orientation}
          class={cx(
            'vl-divider shape-rect',
            `o-${orientation}`,
            `sp-${spacing}`,
            strong && 'is-strong',
            Boolean(label) && 'has-label',
          )}
          style={{ '--vl-div-thickness': `${thickness}px` }}
        >
          {orientation === 'horizontal' && label && (
            <VlFragment>
              <span class="vl-divider-line" />
              <span class="vl-divider-label">{label}</span>
              <span class="vl-divider-line" />
            </VlFragment>
          )}
        </div>
      )
    }
  },
})

// ─── VlAvatar ────────────────────────────────────────────────────────
export interface VlAvatarProps {
  src?: string
  alt?: string
  name?: string
  size?: 'sm' | 'md' | 'lg' | 'xl' | number
  shape?: 'circle' | 'rect'
  m3Shape?: M3ShapeName
  tone?: 'primary' | 'secondary' | 'neutral'
  variant?: 'soft' | 'solid'
  status?: 'online' | 'busy' | 'offline' | null
  className?: string
  style?: Record<string, any>
  children?: any
}

let nextAvatarSeq = 1

export const VlAvatar = defineVlComponent<VlAvatarProps>({
  name: 'VlAvatar',
  props: {
    src: VlProp.optional<string>(),
    alt: '',
    name: 'V',
    size: VlProp.def<NonNullable<VlAvatarProps['size']>>('md'),
    shape: VlProp.def<'circle' | 'rect'>('circle'),
    m3Shape: VlProp.optional<M3ShapeName>(),
    tone: VlProp.def<'primary' | 'secondary' | 'neutral'>('primary'),
    variant: VlProp.def<'soft' | 'solid'>('soft'),
    status: VlProp.def<'online' | 'busy' | 'offline' | null>(null),
  },
  setup(ctx) {
    const imgError = signal(false)
    const clipId = `vl-av-clip-${nextAvatarSeq++}`

    ctx.watch(
      () => ctx.props.src,
      () => {
        imgError.value = false
      },
    )

    return () => {
      const {
        src,
        alt = '',
        name = 'V',
        size = 'md',
        shape = 'circle',
        m3Shape,
        tone = 'primary',
        variant = 'soft',
        status,
      } = ctx.props

      const m3Path = m3Shape ? getM3ShapePath(m3Shape) : ''
      const clean = (name || '').trim()
      let initials = 'V'
      if (clean) {
        const parts = clean.split(/\s+/)
        initials =
          parts.length >= 2
            ? `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase()
            : clean.slice(0, 2).toUpperCase()
      }

      const isNamedSize = typeof size === 'string'
      const numericStyle =
        typeof size === 'number'
          ? { width: `${size}px`, height: `${size}px`, fontSize: `${Math.round(size * 0.36)}px` }
          : undefined

      return (
        <span
          class={cx(
            'vl-avatar',
            isNamedSize && `sz-${size}`,
            `t-${tone}`,
            `v-${variant}`,
            m3Shape ? 'has-m3' : shape === 'circle' ? 'shape-circle' : 'shape-rect',
          )}
          style={numericStyle}
        >
          {m3Shape ? (
            <svg class="vl-avatar-m3-svg" viewBox="0 0 100 100" aria-hidden="true">
              <defs>
                <clipPath id={clipId}>
                  <path d={m3Path} />
                </clipPath>
              </defs>
              <path d={m3Path} class="vl-avatar-m3-bg" />
              {src && !imgError.value && (
                <image
                  href={src}
                  x="0"
                  y="0"
                  width="100"
                  height="100"
                  preserveAspectRatio="xMidYMid slice"
                  clipPath={`url(#${clipId})`}
                />
              )}
            </svg>
          ) : (
            src &&
            !imgError.value && (
              <img
                src={src}
                alt={alt || name}
                class={cx('vl-avatar-img', shape === 'circle' ? 'shape-circle' : 'shape-rect')}
                onError={() => {
                  imgError.value = true
                }}
              />
            )
          )}
          {(!src || imgError.value) && (
            <span class="vl-avatar-text">
              {ctx.hasSlot('default') ? ctx.slot('default') : initials}
            </span>
          )}
          {status && <span class={cx('vl-avatar-status shape-circle', `st-${status}`)} />}
        </span>
      )
    }
  },
})

// ─── VlKbd ───────────────────────────────────────────────────────────
export interface VlKbdProps {
  keys?: string | string[]
  className?: string
  style?: Record<string, any>
  children?: any
}

export const VlKbd = defineVlComponent<VlKbdProps>({
  name: 'VlKbd',
  props: {
    keys: VlProp.optional<string | string[]>(),
  },
  setup(ctx) {
    return () => {
      const { keys } = ctx.props
      return (
        <kbd class="vl-kbd shape-rect">
          {ctx.hasSlot('default')
            ? ctx.slot('default')
            : Array.isArray(keys)
              ? keys.join(' + ')
              : keys}
        </kbd>
      )
    }
  },
})

// ─── VlShape ─────────────────────────────────────────────────────────
const normalizedPathCache = new Map<M3ShapeName, string>()
function getNormalizedPath(name: M3ShapeName): string {
  const cached = normalizedPathCache.get(name)
  if (cached) return cached
  const p = loopToSvgPath(getSampledM3Loop(name))
  normalizedPathCache.set(name, p)
  return p
}

export interface VlShapeProps {
  shape?: M3ShapeName
  hoverShape?: M3ShapeName
  activeShape?: M3ShapeName
  morphTo?: M3ShapeName
  morphProgress?: number
  autoMorph?: M3ShapeName[]
  cycleInterval?: number
  morphDuration?: number
  spinDeg?: number
  size?: number | string
  tone?: 'primary' | 'secondary' | 'neutral' | 'success' | 'warning' | 'danger' | 'info'
  variant?: 'solid' | 'soft' | 'outline'
  interactive?: boolean
  active?: boolean
  fill?: string
  stroke?: string
  strokeWidth?: number
  animateMorph?: boolean
  onClick?: (e: MouseEvent) => void
  className?: string
  style?: Record<string, any>
  children?: any
}

export const VlShape = defineVlComponent<VlShapeProps>({
  name: 'VlShape',
  props: {
    shape: VlProp.def<M3ShapeName>('clover-4'),
    hoverShape: VlProp.optional<M3ShapeName>(),
    activeShape: VlProp.optional<M3ShapeName>(),
    morphTo: VlProp.optional<M3ShapeName>(),
    morphProgress: 0,
    autoMorph: VlProp.optional<M3ShapeName[]>(),
    cycleInterval: 1100,
    morphDuration: 380,
    spinDeg: 0,
    size: VlProp.def<number | string>(56),
    tone: VlProp.def<NonNullable<VlShapeProps['tone']>>('primary'),
    variant: VlProp.def<'solid' | 'soft' | 'outline'>('solid'),
    interactive: false,
    active: false,
    fill: VlProp.optional<string>(),
    stroke: VlProp.optional<string>(),
    strokeWidth: VlProp.optional<number>(),
    animateMorph: true,
  },
  emits: ['click'],
  setup(ctx) {
    const rootRef = domRef<HTMLElement>()
    const hovering = signal(false)
    const cycleIndex = signal(0)
    const isInViewport = signal(true)
    const isPageVisible = signal(typeof document !== 'undefined' ? !document.hidden : true)

    let cycleTimer: ReturnType<typeof setInterval> | null = null
    let io: IntersectionObserver | null = null

    function restartCycleTimer() {
      if (cycleTimer !== null) {
        clearInterval(cycleTimer)
        cycleTimer = null
      }
      const list = ctx.props.autoMorph
      if (!list || list.length < 2 || !isInViewport.peek() || !isPageVisible.peek()) return
      cycleTimer = setInterval(() => {
        const curList = ctx.props.autoMorph
        if (curList && curList.length >= 2) {
          cycleIndex.value = (cycleIndex.peek() + 1) % curList.length
        }
      }, Math.max(260, ctx.props.cycleInterval ?? 1100))
    }

    ctx.onMount(() => {
      const onVis = () => {
        isPageVisible.value = !document.hidden
        restartCycleTimer()
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', onVis)
      }
      if (typeof IntersectionObserver !== 'undefined' && rootRef.current && ctx.props.autoMorph?.length) {
        io = new IntersectionObserver(
          (entries) => {
            if (entries[0]) {
              isInViewport.value = entries[0].isIntersecting
              restartCycleTimer()
            }
          },
          { threshold: 0.01 },
        )
        io.observe(rootRef.current)
      }
      restartCycleTimer()

      return () => {
        if (cycleTimer !== null) clearInterval(cycleTimer)
        io?.disconnect()
        if (typeof document !== 'undefined') {
          document.removeEventListener('visibilitychange', onVis)
        }
      }
    })

    ctx.watch(
      () => `${ctx.props.autoMorph?.join(',') ?? ''}|${ctx.props.cycleInterval ?? 1100}`,
      () => restartCycleTimer(),
    )

    return () => {
      const {
        shape = 'clover-4',
        hoverShape,
        activeShape,
        morphTo,
        morphProgress = 0,
        autoMorph,
        morphDuration = 380,
        spinDeg = 0,
        size = 56,
        tone = 'primary',
        variant = 'solid',
        interactive,
        active,
        fill,
        stroke,
        strokeWidth,
      } = ctx.props

      const isAutoMorphing = Boolean(autoMorph && autoMorph.length >= 2)
      const isManualMorph = Boolean(morphTo) && !isAutoMorphing
      const hasMorphTargets = Boolean(hoverShape || activeShape || isAutoMorphing)

      const targetShape: M3ShapeName = isAutoMorphing
        ? autoMorph![cycleIndex.value % autoMorph!.length] ?? shape
        : active && activeShape
          ? activeShape
          : hovering.value && hoverShape
            ? hoverShape
            : shape

      let renderedPath: string
      if (isManualMorph && morphTo) {
        if (morphProgress <= 0.005) renderedPath = getM3ShapePath(shape)
        else if (morphProgress >= 0.995) renderedPath = getM3ShapePath(morphTo)
        else {
          renderedPath = loopToSvgPath(
            interpolateLoops(getSampledM3Loop(shape), getSampledM3Loop(morphTo), morphProgress),
          )
        }
      } else if (hasMorphTargets) {
        renderedPath = getNormalizedPath(targetShape)
      } else {
        renderedPath = getM3ShapePath(shape)
      }

      const sizeCss = typeof size === 'number' ? `${size}px` : size
      const pathStyle: Record<string, string | number | undefined> = {
        ...(hasMorphTargets && !isManualMorph
          ? {
              d: `path("${renderedPath}")`,
              '--vl-morph-ms': `${Math.max(80, morphDuration)}ms`,
            }
          : {}),
        ...(fill ? { fill } : {}),
        ...(stroke ? { stroke } : {}),
        ...(strokeWidth !== undefined ? { strokeWidth } : {}),
      }

      const inner = (
        <VlFragment>
          <svg
            class="vl-m3-shape-svg"
            viewBox="0 0 100 100"
            style={spinDeg ? { transform: `rotate(${spinDeg}deg)` } : undefined}
            aria-hidden="true"
          >
            <path d={renderedPath} style={pathStyle} class="vl-m3-shape-path" />
          </svg>
          {ctx.hasSlot('default') && <span class="vl-m3-shape-inner">{ctx.slot('default')}</span>}
        </VlFragment>
      )

      const cls = cx(
        'vl-m3-shape',
        `t-${tone}`,
        `v-${variant}`,
        interactive && 'is-interactive',
        active && 'is-active',
        hasMorphTargets && 'has-swap',
      )

      if (interactive) {
        return (
          <button
            ref={rootRef}
            type="button"
            class={cls}
            style={{ width: sizeCss, height: sizeCss }}
            onMouseEnter={() => {
              hovering.value = true
            }}
            onMouseLeave={() => {
              hovering.value = false
            }}
            onClick={(e) => ctx.emit('click', e)}
          >
            {inner}
          </button>
        )
      }

      return (
        <span
          ref={rootRef}
          class={cls}
          style={{ width: sizeCss, height: sizeCss }}
          onMouseEnter={() => {
            hovering.value = true
          }}
          onMouseLeave={() => {
            hovering.value = false
          }}
        >
          {inner}
        </span>
      )
    }
  },
})

// ─── VlElasticPress ──────────────────────────────────────────────────
export interface VlElasticPressProps {
  enabled?: boolean
  disabled?: boolean
  maxSwell?: number
  maxPull?: number
  applyTransform?: boolean
  transformAlignment?: string
  elevateWhileActive?: boolean
  captureDrag?: boolean
  block?: boolean
  onPressedChanged?: (pressed: boolean) => void
  onMotionChanged?: (motion: VlElasticMotion) => void
  className?: string
  style?: Record<string, any>
  children?: any
}

export const VlElasticPress = defineVlComponent<VlElasticPressProps>({
  name: 'VlElasticPress',
  props: {
    enabled: true,
    disabled: false,
    maxSwell: VlProp.optional<number>(),
    maxPull: 12,
    applyTransform: true,
    transformAlignment: 'center center',
    elevateWhileActive: true,
    captureDrag: true,
    block: false,
  },
  emits: ['pressed-changed', 'motion-changed'],
  setup(ctx) {
    const divRef = domRef<HTMLDivElement>()
    const overlay = ctx.inject(MOTION_OVERLAY_CONTEXT)
    const isEnabled = computed(() => Boolean((ctx.props.enabled ?? true) && !ctx.props.disabled))

    const elastic = createElasticPressController(() => divRef.current, {
      enabled: () => isEnabled.value,
      maxSwell: () => ctx.props.maxSwell,
      maxPull: () => ctx.props.maxPull,
      applyTransform: () => ctx.props.applyTransform,
      transformAlignment: () => ctx.props.transformAlignment,
      elevateWhileActive: () => ctx.props.elevateWhileActive,
      captureDrag: () => ctx.props.captureDrag,
      onPressedChanged: (p) => ctx.emit('pressed-changed', p),
      onMotionChanged: (m) => ctx.emit('motion-changed', m),
      promoteZ: overlay.promote,
    })
    ctx.onCleanup(() => elastic.dispose())

    return () => {
      const { block } = ctx.props
      const en = isEnabled.value
      return (
        <div
          ref={divRef}
          data-no-drawer-gesture={en ? '' : undefined}
          data-no-header-drag={en ? '' : undefined}
          class={cx('vl-elastic-press', elastic.pressed.value && 'is-pressed')}
          style={{
            display: block ? 'flex' : 'inline-flex',
            width: block ? '100%' : undefined,
            ...elastic.elasticStyle.value,
          }}
          onPointerDown={(e) => elastic.onPointerDown(e)}
        >
          {ctx.slot('default', {
            pressed: elastic.pressed.value,
            scale: elastic.scale.value,
            offsetX: elastic.offsetX.value,
            offsetY: elastic.offsetY.value,
          })}
        </div>
      )
    }
  },
})

// ─── VlFocusable & VlMotionOverlay ───────────────────────────────────
export interface VlFocusableProps {
  disabled?: boolean
  tabIndex?: number
  className?: string
  style?: Record<string, any>
  children?: any
}

export const VlFocusable = defineVlComponent<VlFocusableProps>({
  name: 'VlFocusable',
  props: {
    disabled: false,
    tabIndex: 0,
  },
  setup(ctx) {
    return () => {
      const { disabled, tabIndex = 0 } = ctx.props
      return (
        <div
          tabIndex={disabled ? -1 : tabIndex}
          aria-disabled={disabled || undefined}
          class="vl-focusable"
        >
          {ctx.slot('default')}
        </div>
      )
    }
  },
})

export interface VlMotionOverlayProps {
  clip?: boolean
  active?: boolean
  className?: string
  style?: Record<string, any>
  children?: any
}

export const VlMotionOverlay = defineVlComponent<VlMotionOverlayProps>({
  name: 'VlMotionOverlay',
  props: {
    clip: false,
    active: true,
  },
  setup(ctx) {
    const stageSig = signal<HTMLElement | null>(null)
    const stageRef = domRef<HTMLDivElement>((el) => {
      stageSig.value = el
    })
    const scopedCtx = createScopedMotionOverlayContext(stageSig)

    return () => {
      const { clip } = ctx.props
      return (
        <VlContextProvider context={MOTION_OVERLAY_CONTEXT} value={scopedCtx}>
          <div class={cx('vl-motion-overlay', clip && 'is-clipped')}>
            {ctx.slot('default')}
            <div ref={stageRef} class="vl-motion-overlay-stage" aria-hidden="true" />
          </div>
        </VlContextProvider>
      )
    }
  },
})
