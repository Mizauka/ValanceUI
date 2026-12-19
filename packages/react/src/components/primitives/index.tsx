import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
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
  | 'secondary'
  | 'neutral'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'danger-soft'

export type VlButtonSize = 'sm' | 'md' | 'lg'
export type VlButtonShape = 'rect' | 'pill' | 'circle'

export interface VlButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: VlButtonVariant
  size?: VlButtonSize
  shape?: VlButtonShape
  icon?: IconName
  iconRight?: IconName
  loading?: boolean
  block?: boolean
}

export const VlButton = forwardRef<HTMLButtonElement, VlButtonProps>(function VlButton(
  {
    variant = 'neutral',
    size = 'md',
    shape = 'rect',
    icon,
    iconRight,
    loading = false,
    block = false,
    disabled,
    className = '',
    children,
    type = 'button',
    ...rest
  },
  ref,
) {
  const iconSize = size === 'sm' ? 14 : size === 'lg' ? 17 : 15
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={`vl-btn v-${variant} s-${size} sh-${shape}${block ? ' is-block' : ''} ${className}`.trim()}
      {...rest}
    >
      {icon && <VlIcon name={icon} size={iconSize} />}
      {children}
      {iconRight && <VlIcon name={iconRight} size={iconSize} />}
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
  shape?: 'circle' | 'rect'
  active?: boolean
  hitPadding?: VlHitPadding
}

export const VlIconButton = forwardRef<HTMLButtonElement, VlIconButtonProps>(function VlIconButton(
  {
    icon,
    size = 'md',
    variant = 'ghost',
    shape = 'circle',
    active = false,
    hitPadding,
    className = '',
    style,
    type = 'button',
    ...rest
  },
  ref,
) {
  const iconSize = size === 'sm' ? 15 : size === 'lg' ? 20 : 17
  const mergedStyle: CSSProperties | undefined = hitPadding
    ? {
        paddingTop: hitPadding.top,
        paddingRight: hitPadding.right,
        paddingBottom: hitPadding.bottom,
        paddingLeft: hitPadding.left,
        ...style,
      }
    : style
  return (
    <button
      ref={ref}
      type={type}
      style={mergedStyle}
      aria-pressed={active || undefined}
      className={`vl-icon-btn v-${variant} s-${size} sh-${shape}${active ? ' is-active' : ''} ${className}`.trim()}
      {...rest}
    >
      <VlIcon name={icon} size={iconSize} />
    </button>
  )
})

export interface VlBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'neutral' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info'
  dot?: boolean
}

export const VlBadge = forwardRef<HTMLSpanElement, VlBadgeProps>(function VlBadge(
  { tone = 'neutral', dot = false, className = '', children, ...rest },
  ref,
) {
  return (
    <span ref={ref} className={`vl-badge t-${tone} ${className}`.trim()} {...rest}>
      {dot && (
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: 'currentColor',
          }}
        />
      )}
      {children}
    </span>
  )
})

export interface VlTagProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'neutral' | 'primary' | 'secondary' | 'danger'
  size?: 'sm' | 'md'
  closable?: boolean
  onClose?: () => void
}

export const VlTag = forwardRef<HTMLSpanElement, VlTagProps>(function VlTag(
  { tone = 'neutral', size = 'md', closable = false, onClose, className = '', children, ...rest },
  ref,
) {
  return (
    <span ref={ref} className={`vl-tag t-${tone} s-${size} ${className}`.trim()} {...rest}>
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
}

export const VlAvatar = forwardRef<HTMLSpanElement, VlAvatarProps>(function VlAvatar(
  { src, alt = '', name, size = 34, shape = 'circle', className = '', style, children, ...rest },
  ref,
) {
  const initials = name ? name.trim().slice(0, 2).toUpperCase() : ''
  return (
    <span
      ref={ref}
      className={`vl-avatar sh-${shape} ${className}`.trim()}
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

export interface VlElasticPressProps extends HTMLAttributes<HTMLDivElement>, UseElasticPressOptions {
  children: ReactNode
}

export const VlElasticPress = forwardRef<HTMLDivElement, VlElasticPressProps>(function VlElasticPress(
  { disabled, pressScale, maxOffset, spring, style, children, ...rest },
  ref,
) {
  const elastic = useElasticPress({ disabled, pressScale, maxOffset, spring })
  return (
    <div
      ref={ref}
      {...elastic.handlers}
      style={{ display: 'inline-flex', ...elastic.style, ...style }}
      {...rest}
    >
      {children}
    </div>
  )
})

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
