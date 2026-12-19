import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { getM3ShapePath, morphM3ShapePath, type M3ShapeName } from '../../styles/m3Shapes'
import { useElasticPress, type UseElasticPressOptions } from '../../hooks/useElasticPress'
import { useMotionOverlay } from '../../hooks/useMotionOverlay'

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

export interface VlButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: VlButtonVariant
  size?: VlButtonSize
  shape?: VlButtonShape
  icon?: IconName
  iconRight?: IconName
  iconTurns?: number
  iconRightTurns?: number
  loading?: boolean
  block?: boolean
  active?: boolean
  elastic?: boolean
}

const BTN_ICON_SIZE: Record<VlButtonSize, number> = {
  xs: 11,
  sm: 12,
  md: 14,
  lg: 15,
}

export const VlButton = forwardRef<HTMLButtonElement, VlButtonProps>(function VlButton(
  {
    variant = 'neutral',
    size = 'md',
    shape = 'morph',
    icon,
    iconRight,
    iconTurns = 0,
    iconRightTurns = 0,
    loading = false,
    block = false,
    active = false,
    elastic = true,
    disabled,
    className = '',
    style,
    children,
    type = 'button',
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onPointerLeave,
    ...rest
  },
  ref,
) {
  const isDisabled = Boolean(disabled || loading)
  const normalizedVariant = variant === 'primarySoft' ? 'primary-soft' : variant
  const overlay = useMotionOverlay()
  const elasticPress = useElasticPress({
    disabled: !elastic || isDisabled,
    promoteZ: overlay.promote,
  })
  const iconSize = BTN_ICON_SIZE[size]

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      data-no-drawer-gesture={elastic && !isDisabled ? '' : undefined}
      data-no-header-drag={elastic && !isDisabled ? '' : undefined}
      className={`vl-btn v-${normalizedVariant} s-${size} sh-${shape}${block ? ' is-block' : ''}${active ? ' is-active' : ''}${loading ? ' is-loading' : ''}${elasticPress.pressed && !isDisabled ? ' is-pressed' : ''} ${className}`.trim()}
      style={{ ...elasticPress.style, ...style }}
      onPointerDown={(e: ReactPointerEvent<HTMLButtonElement>) => {
        elasticPress.handlers.onPointerDown(e)
        onPointerDown?.(e)
      }}
      onPointerMove={(e: ReactPointerEvent<HTMLButtonElement>) => {
        elasticPress.handlers.onPointerMove(e)
        onPointerMove?.(e)
      }}
      onPointerUp={(e: ReactPointerEvent<HTMLButtonElement>) => {
        elasticPress.handlers.onPointerUp()
        onPointerUp?.(e)
      }}
      onPointerCancel={(e: ReactPointerEvent<HTMLButtonElement>) => {
        elasticPress.handlers.onPointerCancel()
        onPointerCancel?.(e)
      }}
      onPointerLeave={(e: ReactPointerEvent<HTMLButtonElement>) => {
        elasticPress.handlers.onPointerLeave()
        onPointerLeave?.(e)
      }}
      {...rest}
    >
      {loading ? (
        <VlIcon name="refresh" size={iconSize} spin />
      ) : (
        icon && (
          <span
            className="vl-btn-icon-rot"
            style={iconTurns ? { transform: `rotate(${iconTurns}turn)` } : undefined}
          >
            <VlIcon name={icon} size={iconSize} />
          </span>
        )
      )}
      {children != null && children !== false && <span className="vl-btn-label">{children}</span>}
      {iconRight && !loading && (
        <span
          className="vl-btn-icon-rot"
          style={iconRightTurns ? { transform: `rotate(${iconRightTurns}turn)` } : undefined}
        >
          <VlIcon name={iconRight} size={iconSize} />
        </span>
      )}
    </button>
  )
})

export interface VlHitPadding {
  top?: number
  right?: number
  bottom?: number
  left?: number
}

export interface VlIconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName
  size?: VlButtonSize
  variant?: 'ghost' | 'neutral' | 'primary' | 'primary-soft' | 'outline' | 'danger'
  shape?: 'circle' | 'rect' | 'morph'
  active?: boolean
  elastic?: boolean
  hitPadding?: VlHitPadding
  iconTurns?: number
}

const ICON_BTN_SIZE: Record<VlButtonSize, number> = {
  xs: 13,
  sm: 15,
  md: 17,
  lg: 20,
}

export const VlIconButton = forwardRef<HTMLButtonElement, VlIconButtonProps>(function VlIconButton(
  {
    icon,
    size = 'md',
    variant = 'ghost',
    shape = 'circle',
    active = false,
    elastic = true,
    hitPadding,
    iconTurns = 0,
    disabled,
    className = '',
    style,
    type = 'button',
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onPointerLeave,
    ...rest
  },
  ref,
) {
  const iconSize = ICON_BTN_SIZE[size]
  const overlay = useMotionOverlay()
  const elasticPress = useElasticPress({
    disabled: !elastic || Boolean(disabled),
    promoteZ: overlay.promote,
  })

  const hasHitPad = Boolean(
    hitPadding && (hitPadding.top || hitPadding.right || hitPadding.bottom || hitPadding.left),
  )

  const hitStyle: CSSProperties | undefined = hasHitPad
    ? ({
        '--vl-hit-top': `${hitPadding?.top ?? 0}px`,
        '--vl-hit-right': `${hitPadding?.right ?? 0}px`,
        '--vl-hit-bottom': `${hitPadding?.bottom ?? 0}px`,
        '--vl-hit-left': `${hitPadding?.left ?? 0}px`,
      } as CSSProperties)
    : undefined

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-pressed={active || undefined}
      data-no-drawer-gesture={elastic && !disabled ? '' : undefined}
      data-no-header-drag={elastic && !disabled ? '' : undefined}
      style={{ ...hitStyle, ...elasticPress.style, ...style }}
      className={`vl-icon-btn v-${variant} s-${size} sh-${shape}${active ? ' is-active' : ''}${elasticPress.pressed && !disabled ? ' is-pressed' : ''}${hasHitPad ? ' has-hit-pad' : ''} ${className}`.trim()}
      onPointerDown={(e: ReactPointerEvent<HTMLButtonElement>) => {
        elasticPress.handlers.onPointerDown(e)
        onPointerDown?.(e)
      }}
      onPointerMove={(e: ReactPointerEvent<HTMLButtonElement>) => {
        elasticPress.handlers.onPointerMove(e)
        onPointerMove?.(e)
      }}
      onPointerUp={(e: ReactPointerEvent<HTMLButtonElement>) => {
        elasticPress.handlers.onPointerUp()
        onPointerUp?.(e)
      }}
      onPointerCancel={(e: ReactPointerEvent<HTMLButtonElement>) => {
        elasticPress.handlers.onPointerCancel()
        onPointerCancel?.(e)
      }}
      onPointerLeave={(e: ReactPointerEvent<HTMLButtonElement>) => {
        elasticPress.handlers.onPointerLeave()
        onPointerLeave?.(e)
      }}
      {...rest}
    >
      <span
        className="vl-btn-icon-rot"
        style={iconTurns ? { transform: `rotate(${iconTurns}turn)` } : undefined}
      >
        <VlIcon name={icon} size={iconSize} />
      </span>
    </button>
  )
})

export interface VlBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'neutral' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info'
  dot?: boolean
  icon?: IconName
  shape?: 'pill' | 'rect'
  size?: 'sm' | 'md'
}

export const VlBadge = forwardRef<HTMLSpanElement, VlBadgeProps>(function VlBadge(
  { tone = 'neutral', dot = false, icon, shape = 'pill', size = 'md', className = '', children, ...rest },
  ref,
) {
  return (
    <span ref={ref} className={`vl-badge t-${tone} sh-${shape} s-${size} ${className}`.trim()} {...rest}>
      {dot && (
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: 'currentColor',
            flexShrink: 0,
          }}
        />
      )}
      {icon && <VlIcon name={icon} size={size === 'sm' ? 11 : 12} />}
      {children}
    </span>
  )
})

export interface VlTagProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'neutral' | 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'info'
  size?: 'sm' | 'md'
  icon?: IconName
  selected?: boolean
  closable?: boolean
  onClose?: () => void
}

export const VlTag = forwardRef<HTMLSpanElement, VlTagProps>(function VlTag(
  {
    tone = 'neutral',
    size = 'md',
    icon,
    selected = false,
    closable = false,
    onClose,
    className = '',
    children,
    ...rest
  },
  ref,
) {
  return (
    <span
      ref={ref}
      className={`vl-tag t-${tone} s-${size}${selected ? ' is-selected' : ''} ${className}`.trim()}
      {...rest}
    >
      {icon && <VlIcon name={icon} size={size === 'sm' ? 11 : 12} />}
      {children}
      {closable && (
        <button
          type="button"
          className="vl-tag-close"
          aria-label="Remove"
          onClick={(e) => {
            e.stopPropagation()
            onClose?.()
          }}
        >
          <VlIcon name="close" size={12} />
        </button>
      )}
    </span>
  )
})

export interface VlDividerProps extends HTMLAttributes<HTMLHRElement> {
  orientation?: 'horizontal' | 'vertical'
  strong?: boolean
}

export const VlDivider = forwardRef<HTMLHRElement, VlDividerProps>(function VlDivider(
  { orientation = 'horizontal', strong = false, className = '', ...rest },
  ref,
) {
  return (
    <hr
      ref={ref}
      role="separator"
      aria-orientation={orientation}
      className={`vl-divider is-${orientation}${strong ? ' is-strong' : ''} ${className}`.trim()}
      {...rest}
    />
  )
})

export interface VlAvatarProps extends HTMLAttributes<HTMLSpanElement> {
  src?: string
  alt?: string
  name?: string
  size?: number
  shape?: 'circle' | 'rect'
  tone?: 'primary' | 'secondary' | 'neutral'
}

export const VlAvatar = forwardRef<HTMLSpanElement, VlAvatarProps>(function VlAvatar(
  {
    src,
    alt = '',
    name,
    size = 34,
    shape = 'circle',
    tone = 'primary',
    className = '',
    style,
    children,
    ...rest
  },
  ref,
) {
  const initials = name ? name.trim().slice(0, 2).toUpperCase() : ''
  return (
    <span
      ref={ref}
      className={`vl-avatar sh-${shape} t-${tone} ${className}`.trim()}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38), ...style }}
      {...rest}
    >
      {src ? <img src={src} alt={alt || name || ''} /> : children ?? initials}
    </span>
  )
})

export const VlKbd = forwardRef<HTMLElement, HTMLAttributes<HTMLElement>>(function VlKbd(
  { className = '', ...rest },
  ref,
) {
  return <kbd ref={ref} className={`vl-kbd ${className}`.trim()} {...rest} />
})

export interface VlShapeProps extends HTMLAttributes<SVGSVGElement> {
  shape: M3ShapeName
  morphTo?: M3ShapeName
  morphProgress?: number
  size?: number
  fill?: string
  stroke?: string
  strokeWidth?: number
  animateMorph?: boolean
  morphDuration?: number
}

export const VlShape = forwardRef<SVGSVGElement, VlShapeProps>(function VlShape(
  {
    shape,
    morphTo,
    morphProgress,
    size = 32,
    fill = 'currentColor',
    stroke = 'none',
    strokeWidth = 0,
    animateMorph = false,
    morphDuration = 280,
    className = '',
    ...rest
  },
  ref,
) {
  const prevShapeRef = useRef<M3ShapeName>(shape)
  const [animatedD, setAnimatedD] = useState<string>(() => getM3ShapePath(shape))

  useEffect(() => {
    if (morphTo && typeof morphProgress === 'number') {
      setAnimatedD(morphM3ShapePath(shape, morphTo, morphProgress))
      return
    }
    const from = prevShapeRef.current
    prevShapeRef.current = shape
    if (!animateMorph || from === shape || typeof requestAnimationFrame === 'undefined') {
      setAnimatedD(getM3ShapePath(shape))
      return
    }
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / Math.max(1, morphDuration))
      const eased = 1 - (1 - t) * (1 - t) * (1 - t)
      setAnimatedD(morphM3ShapePath(from, shape, eased))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [animateMorph, morphDuration, morphProgress, morphTo, shape])

  const d =
    morphTo && typeof morphProgress === 'number'
      ? morphM3ShapePath(shape, morphTo, morphProgress)
      : animatedD

  return (
    <svg
      ref={ref}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`vl-shape ${className}`.trim()}
      aria-hidden="true"
      {...rest}
    >
      <path d={d} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
    </svg>
  )
})

export interface VlElasticPressProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    UseElasticPressOptions {
  block?: boolean
  children: ReactNode | ((state: { pressed: boolean }) => ReactNode)
}

export const VlElasticPress = forwardRef<HTMLDivElement, VlElasticPressProps>(
  function VlElasticPress(
    { disabled, pressScale, maxOffset, spring, block = false, style, children, ...rest },
    ref,
  ) {
    const overlay = useMotionOverlay()
    const elastic = useElasticPress({
      disabled,
      pressScale,
      maxOffset,
      spring,
      promoteZ: overlay.promote,
    })
    return (
      <div
        ref={ref}
        {...elastic.handlers}
        data-no-drawer-gesture={!disabled ? '' : undefined}
        data-no-header-drag={!disabled ? '' : undefined}
        style={{
          display: block ? 'flex' : 'inline-flex',
          width: block ? '100%' : undefined,
          ...elastic.style,
          ...style,
        }}
        {...rest}
      >
        {typeof children === 'function' ? children({ pressed: elastic.pressed }) : children}
      </div>
    )
  },
)

export interface VlFocusableProps extends HTMLAttributes<HTMLDivElement> {
  disabled?: boolean
}

export const VlFocusable = forwardRef<HTMLDivElement, VlFocusableProps>(function VlFocusable(
  { disabled = false, className = '', tabIndex, ...rest },
  ref,
) {
  return (
    <div
      ref={ref}
      tabIndex={disabled ? -1 : tabIndex ?? 0}
      aria-disabled={disabled || undefined}
      className={`vl-focusable ${className}`.trim()}
      {...rest}
    />
  )
})

export interface VlMotionOverlayProps extends HTMLAttributes<HTMLDivElement> {
  active?: boolean
}

export const VlMotionOverlay = forwardRef<HTMLDivElement, VlMotionOverlayProps>(
  function VlMotionOverlay({ active, className = '', ...rest }, ref) {
    const ctx = useMotionOverlay()
    const visible = active ?? ctx.active
    if (!visible) return null
    return <div ref={ref} className={`vl-motion-overlay ${className}`.trim()} {...rest} />
  },
)
