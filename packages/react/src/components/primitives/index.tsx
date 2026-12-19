import '../../styles/primitives.css'
import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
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
import { getM3ShapePath, type M3ShapeName } from '../../styles/m3Shapes'
import { getSampledM3Loop, interpolateLoops, loopToSvgPath } from '../../styles/m3ShapeMorph'
import { useElasticPress, type UseElasticPressOptions } from '../../hooks/useElasticPress'
import { MotionOverlayProvider, useMotionOverlay } from '../../hooks/useMotionOverlay'
import { useLocale } from '../../hooks/useLocale'

function assignRef<T>(ref: React.ForwardedRef<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value)
  else if (ref) ref.current = value
}

// ─── VlButton (1:1 Vue/Flutter Parity) ───────────────────────────────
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
    ...rest
  },
  forwardedRef,
) {
  const isDisabled = Boolean(disabled || loading)
  const normalizedVariant = variant === 'primarySoft' ? 'primary-soft' : variant
  const btnRef = useRef<HTMLButtonElement | null>(null)
  const overlay = useMotionOverlay()
  const { pressed, elasticStyle, onPointerDown: onElasticDown } = useElasticPress(btnRef, {
    enabled: elastic && !isDisabled,
    promoteZ: overlay.promote,
  })
  const iconSize = BTN_ICON_SIZE[size]

  return (
    <button
      ref={(node) => {
        btnRef.current = node
        assignRef(forwardedRef, node)
      }}
      type={type}
      disabled={isDisabled}
      data-no-drawer-gesture={elastic && !isDisabled ? '' : undefined}
      data-no-header-drag={elastic && !isDisabled ? '' : undefined}
      className={`vl-btn v-${normalizedVariant} s-${shape} sz-${size}${block ? ' is-block' : ''}${active ? ' is-active' : ''}${loading ? ' is-loading' : ''}${pressed && !isDisabled ? ' is-pressed' : ''} ${className}`.trim()}
      style={{ ...elasticStyle, ...style }}
      onPointerDown={(e: ReactPointerEvent<HTMLButtonElement>) => {
        onElasticDown(e)
        onPointerDown?.(e)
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

// ─── VlIconButton (1:1 Vue/Flutter Parity) ───────────────────────────
export interface VlHitPadding {
  top?: number
  right?: number
  bottom?: number
  left?: number
}

export interface VlIconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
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
  hitPadding?: number | VlHitPadding
  iconTurns?: number
  ariaLabel?: string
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

export const VlIconButton = forwardRef<HTMLButtonElement, VlIconButtonProps>(function VlIconButton(
  {
    icon,
    size = 'md',
    tone = 'primary',
    variant,
    shape,
    surface,
    morphOnHover,
    circular,
    active = false,
    elastic = true,
    hitPadding,
    iconTurns = 0,
    disabled,
    title,
    ariaLabel,
    className = '',
    style,
    children,
    type = 'button',
    onPointerDown,
    ...rest
  },
  forwardedRef,
) {
  const btnRef = useRef<HTMLButtonElement | null>(null)
  const overlay = useMotionOverlay()

  const resolvedPad = useMemo(() => {
    if (hitPadding === undefined || hitPadding === 0) return { top: 0, right: 0, bottom: 0, left: 0 }
    if (typeof hitPadding === 'number') {
      return { top: hitPadding, right: hitPadding, bottom: hitPadding, left: hitPadding }
    }
    return {
      top: hitPadding.top ?? 0,
      right: hitPadding.right ?? 0,
      bottom: hitPadding.bottom ?? 0,
      left: hitPadding.left ?? 0,
    }
  }, [hitPadding])

  const hasHitPadding =
    resolvedPad.top > 0 || resolvedPad.right > 0 || resolvedPad.bottom > 0 || resolvedPad.left > 0

  const transformAlignment = useMemo(() => {
    if (!hasHitPadding) return 'center center'
    const s = ICON_BTN_BOX_PX[size]
    const totalW = s + resolvedPad.left + resolvedPad.right
    const totalH = s + resolvedPad.top + resolvedPad.bottom
    const cx = ((resolvedPad.left + s / 2) / totalW) * 100
    const cy = ((resolvedPad.top + s / 2) / totalH) * 100
    return `${cx.toFixed(2)}% ${cy.toFixed(2)}%`
  }, [hasHitPadding, resolvedPad, size])

  const lockedMaxSwell = hasHitPadding
    ? Math.max(0.03, Math.min(0.18, 7.5 / Math.max(38, ICON_BTN_BOX_PX[size])))
    : undefined

  const { pressed, elasticStyle, onPointerDown: onElasticDown } = useElasticPress(btnRef, {
    enabled: elastic && !disabled,
    maxSwell: lockedMaxSwell,
    transformAlignment,
    promoteZ: overlay.promote,
  })

  // Support BOTH Vue props (`surface`, `morphOnHover`, `circular`, `tone`) and React shorthand (`variant`, `shape`)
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
  const isMorph = morphOnHover ?? shape === 'morph'
  const resolvedTone = variant === 'danger' ? 'danger' : tone

  const hostStyle: CSSProperties = {
    ...elasticStyle,
    ...(hasHitPadding
      ? {
          padding: `${resolvedPad.top}px ${resolvedPad.right}px ${resolvedPad.bottom}px ${resolvedPad.left}px`,
        }
      : undefined),
    ...style,
  }

  return (
    <button
      ref={(node) => {
        btnRef.current = node
        assignRef(forwardedRef, node)
      }}
      type={type}
      disabled={disabled}
      title={title}
      aria-label={rest['aria-label'] ?? ariaLabel ?? title}
      aria-pressed={active || undefined}
      data-no-drawer-gesture={elastic && !disabled ? '' : undefined}
      data-no-header-drag={elastic && !disabled ? '' : undefined}
      style={hostStyle}
      className={`vl-icon-btn sz-${size} t-${resolvedTone} surf-${resolvedSurface}${active ? ' is-active' : ''}${isMorph ? ' morph-hover' : ''}${isCircular ? ' is-circular' : ''}${pressed && !disabled ? ' is-pressed' : ''}${hasHitPadding ? ' has-hit-padding' : ''} ${className}`.trim()}
      onPointerDown={(e: ReactPointerEvent<HTMLButtonElement>) => {
        onElasticDown(e)
        onPointerDown?.(e)
      }}
      {...rest}
    >
      <span className="vl-icon-btn-visual">
        <span
          className="vl-icon-btn-rot"
          style={iconTurns ? { transform: `rotate(${iconTurns}turn)` } : undefined}
        >
          {children ?? (icon && <VlIcon name={icon} size={ICON_BTN_ICON_SIZE[size]} />)}
        </span>
      </span>
    </button>
  )
})

// ─── VlBadge ─────────────────────────────────────────────────────────
export interface VlBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'neutral' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info'
  variant?: 'soft' | 'solid'
  size?: 'xs' | 'sm' | 'md'
  shape?: 'pill' | 'rect'
  dot?: boolean
  icon?: IconName
}

export const VlBadge = forwardRef<HTMLSpanElement, VlBadgeProps>(function VlBadge(
  {
    tone = 'primary',
    variant = 'soft',
    size = 'sm',
    shape = 'pill',
    dot = false,
    icon,
    className = '',
    children,
    ...rest
  },
  ref,
) {
  return (
    <span
      ref={ref}
      className={`vl-badge ${shape === 'pill' ? 'shape-pill' : 'shape-rect'} t-${tone} v-${variant} sz-${size}${dot ? ' is-dot' : ''} ${className}`.trim()}
      {...rest}
    >
      {dot && <span className="vl-badge-dot shape-circle" aria-hidden="true" />}
      {icon && <VlIcon name={icon} size={size === 'xs' ? 10 : 11} />}
      {children}
    </span>
  )
})

// ─── VlTag ───────────────────────────────────────────────────────────
export interface VlTagProps extends HTMLAttributes<HTMLSpanElement> {
  shape?: 'pill' | 'rect'
  tone?: 'neutral' | 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'info'
  size?: 'sm' | 'md'
  icon?: IconName
  active?: boolean
  selected?: boolean
  clickable?: boolean
  closable?: boolean
  onClose?: () => void
}

export const VlTag = forwardRef<HTMLSpanElement, VlTagProps>(function VlTag(
  {
    shape = 'pill',
    tone = 'primary',
    size = 'md',
    icon,
    active,
    selected,
    clickable = false,
    closable = false,
    onClose,
    onClick,
    className = '',
    children,
    ...rest
  },
  ref,
) {
  const { messages } = useLocale()
  const isActive = Boolean(active ?? selected)
  const isClickable = clickable || Boolean(onClick)
  return (
    <span
      ref={ref}
      role={isClickable ? 'button' : rest.role}
      tabIndex={isClickable ? rest.tabIndex ?? 0 : rest.tabIndex}
      className={`vl-tag ${shape === 'pill' ? 'shape-pill' : 'shape-rect'} t-${tone} sz-${size}${isActive ? ' is-active' : ''}${isClickable ? ' is-clickable' : ''} ${className}`.trim()}
      onClick={isClickable ? onClick : undefined}
      onKeyDown={(e) => {
        if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          onClick?.(e as unknown as React.MouseEvent<HTMLSpanElement>)
        }
      }}
      {...rest}
    >
      {icon && <VlIcon name={icon} size={size === 'sm' ? 11 : 12} />}
      <span className="vl-tag-label">{children}</span>
      {closable && (
        <button
          type="button"
          className="vl-tag-close shape-circle"
          aria-label={messages.tag.removeAria}
          onClick={(e) => {
            e.stopPropagation()
            onClose?.()
          }}
        >
          <VlIcon name="close" size={9} />
        </button>
      )}
    </span>
  )
})

// ─── VlDivider ───────────────────────────────────────────────────────
export interface VlDividerProps extends HTMLAttributes<HTMLDivElement> {
  orientation?: 'horizontal' | 'vertical'
  strong?: boolean
  label?: string
  spacing?: 'none' | 'sm' | 'md'
  thickness?: number
}

export const VlDivider = forwardRef<HTMLDivElement, VlDividerProps>(function VlDivider(
  {
    orientation = 'horizontal',
    strong = false,
    label,
    spacing = 'none',
    thickness = 1,
    className = '',
    style,
    ...rest
  },
  ref,
) {
  return (
    <div
      ref={ref}
      role="separator"
      aria-orientation={orientation}
      className={`vl-divider shape-rect o-${orientation} sp-${spacing}${strong ? ' is-strong' : ''}${label ? ' has-label' : ''} ${className}`.trim()}
      style={{ '--vl-div-thickness': `${thickness}px`, ...style } as CSSProperties}
      {...rest}
    >
      {orientation === 'horizontal' && label && (
        <>
          <span className="vl-divider-line" />
          <span className="vl-divider-label">{label}</span>
          <span className="vl-divider-line" />
        </>
      )}
    </div>
  )
})

// ─── VlAvatar (with M3E Shape Clipping & Status Dot) ─────────────────
export interface VlAvatarProps extends HTMLAttributes<HTMLSpanElement> {
  src?: string
  alt?: string
  name?: string
  size?: 'sm' | 'md' | 'lg' | 'xl' | number
  shape?: 'circle' | 'rect'
  m3Shape?: M3ShapeName
  tone?: 'primary' | 'secondary' | 'neutral'
  variant?: 'soft' | 'solid'
  status?: 'online' | 'busy' | 'offline' | null
}

export const VlAvatar = forwardRef<HTMLSpanElement, VlAvatarProps>(function VlAvatar(
  {
    src,
    alt = '',
    name = 'V',
    size = 'md',
    shape = 'circle',
    m3Shape,
    tone = 'primary',
    variant = 'soft',
    status = null,
    className = '',
    style,
    children,
    ...rest
  },
  ref,
) {
  const [imgError, setImgError] = useState(false)
  const rawId = useId()
  const clipId = `vl-av-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`

  const m3Path = useMemo(() => (m3Shape ? getM3ShapePath(m3Shape) : ''), [m3Shape])

  const initials = useMemo(() => {
    const clean = (name || '').trim()
    if (!clean) return 'V'
    const parts = clean.split(/\s+/)
    if (parts.length >= 2) {
      return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase()
    }
    return clean.slice(0, 2).toUpperCase()
  }, [name])

  const isNamedSize = typeof size === 'string'
  const numericStyle: CSSProperties | undefined = !isNamedSize
    ? { width: size, height: size, fontSize: Math.round(size * 0.36) }
    : undefined

  return (
    <span
      ref={ref}
      className={`vl-avatar${isNamedSize ? ` sz-${size}` : ''} t-${tone} v-${variant} ${m3Shape ? 'has-m3' : shape === 'circle' ? 'shape-circle' : 'shape-rect'} ${className}`.trim()}
      style={{ ...numericStyle, ...style }}
      {...rest}
    >
      {m3Shape ? (
        <svg className="vl-avatar-m3-svg" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <clipPath id={clipId}>
              <path d={m3Path} />
            </clipPath>
          </defs>
          <path d={m3Path} className="vl-avatar-m3-bg" />
          {src && !imgError && (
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
        !imgError && (
          <img
            src={src}
            alt={alt || name}
            className={`vl-avatar-img ${shape === 'circle' ? 'shape-circle' : 'shape-rect'}`}
            onError={() => setImgError(true)}
          />
        )
      )}

      {(!src || imgError) && <span className="vl-avatar-text">{children ?? initials}</span>}
      {status && <span className={`vl-avatar-status shape-circle st-${status}`} />}
    </span>
  )
})

// ─── VlKbd ───────────────────────────────────────────────────────────
export interface VlKbdProps extends HTMLAttributes<HTMLElement> {
  keys?: string | string[]
}

export const VlKbd = forwardRef<HTMLElement, VlKbdProps>(function VlKbd(
  { keys, children, className = '', ...rest },
  ref,
) {
  const content = children ?? (Array.isArray(keys) ? keys.join(' + ') : keys)
  return (
    <kbd ref={ref} className={`vl-kbd shape-rect ${className}`.trim()} {...rest}>
      {content}
    </kbd>
  )
})

// ─── VlShape (1:1 Vue/M3E 120Hz CSS `transition: d` Morph Engine) ───
const normalizedPathCache = new Map<M3ShapeName, string>()
function getNormalizedPath(name: M3ShapeName): string {
  const cached = normalizedPathCache.get(name)
  if (cached) return cached
  const p = loopToSvgPath(getSampledM3Loop(name))
  normalizedPathCache.set(name, p)
  return p
}

export interface VlShapeProps extends HTMLAttributes<HTMLElement> {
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
  /** Optional direct fill override for custom callers */
  fill?: string
  stroke?: string
  strokeWidth?: number
  animateMorph?: boolean
  children?: ReactNode
}

export const VlShape = forwardRef<HTMLElement, VlShapeProps>(function VlShape(
  {
    shape = 'clover-4',
    hoverShape,
    activeShape,
    morphTo,
    morphProgress = 0,
    autoMorph,
    cycleInterval = 1100,
    morphDuration = 380,
    spinDeg = 0,
    size = 56,
    tone = 'primary',
    variant = 'solid',
    interactive = false,
    active = false,
    fill,
    stroke,
    strokeWidth,
    className = '',
    style,
    children,
    onMouseEnter,
    onMouseLeave,
    ...rest
  },
  forwardedRef,
) {
  const rootRef = useRef<HTMLElement | null>(null)
  const [hovering, setHovering] = useState(false)
  const [cycleIndex, setCycleIndex] = useState(0)
  const [isInViewport, setIsInViewport] = useState(true)
  const [isPageVisible, setIsPageVisible] = useState(
    typeof document !== 'undefined' ? !document.hidden : true,
  )

  const isAutoMorphing = Boolean(autoMorph && autoMorph.length >= 2)
  const isManualMorph = Boolean(morphTo) && !isAutoMorphing
  const hasMorphTargets = Boolean(hoverShape || activeShape || isAutoMorphing)

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || !rootRef.current || !isAutoMorphing) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setIsInViewport(entries[0].isIntersecting)
      },
      { threshold: 0.01 },
    )
    io.observe(rootRef.current)
    return () => io.disconnect()
  }, [isAutoMorphing])

  useEffect(() => {
    if (typeof document === 'undefined') return
    const onVis = () => setIsPageVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  useEffect(() => {
    if (!isAutoMorphing || !isInViewport || !isPageVisible || !autoMorph) return
    const id = setInterval(() => {
      setCycleIndex((idx) => (idx + 1) % autoMorph.length)
    }, Math.max(260, cycleInterval))
    return () => clearInterval(id)
  }, [autoMorph, cycleInterval, isAutoMorphing, isInViewport, isPageVisible])

  const targetShape: M3ShapeName = isAutoMorphing
    ? autoMorph![cycleIndex % autoMorph!.length] ?? shape
    : active && activeShape
      ? activeShape
      : hovering && hoverShape
        ? hoverShape
        : shape

  const renderedPath = useMemo(() => {
    if (isManualMorph && morphTo) {
      if (morphProgress <= 0.005) return getM3ShapePath(shape)
      if (morphProgress >= 0.995) return getM3ShapePath(morphTo)
      return loopToSvgPath(
        interpolateLoops(getSampledM3Loop(shape), getSampledM3Loop(morphTo), morphProgress),
      )
    }
    if (hasMorphTargets) return getNormalizedPath(targetShape)
    return getM3ShapePath(shape)
  }, [hasMorphTargets, isManualMorph, morphProgress, morphTo, shape, targetShape])

  const sizeCss = typeof size === 'number' ? `${size}px` : size

  const pathStyle: CSSProperties = {
    ...(hasMorphTargets && !isManualMorph
      ? ({
          d: `path("${renderedPath}")`,
          '--vl-morph-ms': `${Math.max(80, morphDuration)}ms`,
        } as CSSProperties)
      : undefined),
    ...(fill ? { fill } : undefined),
    ...(stroke ? { stroke } : undefined),
    ...(strokeWidth !== undefined ? { strokeWidth } : undefined),
  }

  const sharedProps = {
    ref: (node: HTMLElement | null) => {
      rootRef.current = node
      assignRef(forwardedRef, node)
    },
    className: `vl-m3-shape t-${tone} v-${variant}${interactive ? ' is-interactive' : ''}${active ? ' is-active' : ''}${hasMorphTargets ? ' has-swap' : ''} ${className}`.trim(),
    style: { width: sizeCss, height: sizeCss, ...style },
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
      setHovering(true)
      onMouseEnter?.(e)
    },
    onMouseLeave: (e: React.MouseEvent<HTMLElement>) => {
      setHovering(false)
      onMouseLeave?.(e)
    },
    ...rest,
  }

  const inner = (
    <>
      <svg
        className="vl-m3-shape-svg"
        viewBox="0 0 100 100"
        style={spinDeg ? { transform: `rotate(${spinDeg}deg)` } : undefined}
        aria-hidden="true"
      >
        <path d={renderedPath} style={pathStyle} className="vl-m3-shape-path" />
      </svg>
      {children != null && <span className="vl-m3-shape-inner">{children}</span>}
    </>
  )

  if (interactive) {
    return (
      <button type="button" {...(sharedProps as ButtonHTMLAttributes<HTMLButtonElement>)}>
        {inner}
      </button>
    )
  }

  return <span {...sharedProps}>{inner}</span>
})

// ─── VlElasticPress ──────────────────────────────────────────────────
export interface VlElasticPressProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    UseElasticPressOptions {
  block?: boolean
  children: ReactNode | ((state: { pressed: boolean }) => ReactNode)
}

export const VlElasticPress = forwardRef<HTMLDivElement, VlElasticPressProps>(
  function VlElasticPress(
    {
      enabled,
      disabled,
      maxSwell,
      maxPull,
      pressScale,
      maxOffset,
      spring,
      block = false,
      style,
      children,
      onPointerDown,
      ...rest
    },
    forwardedRef,
  ) {
    const divRef = useRef<HTMLDivElement | null>(null)
    const overlay = useMotionOverlay()
    const elastic = useElasticPress(divRef, {
      enabled,
      disabled,
      maxSwell,
      maxPull,
      pressScale,
      maxOffset,
      spring,
      promoteZ: overlay.promote,
    })
    return (
      <div
        ref={(node) => {
          divRef.current = node
          assignRef(forwardedRef, node)
        }}
        data-no-drawer-gesture={!disabled ? '' : undefined}
        data-no-header-drag={!disabled ? '' : undefined}
        style={{
          display: block ? 'flex' : 'inline-flex',
          width: block ? '100%' : undefined,
          ...elastic.elasticStyle,
          ...style,
        }}
        onPointerDown={(e) => {
          elastic.onPointerDown(e)
          onPointerDown?.(e)
        }}
        {...rest}
      >
        {typeof children === 'function' ? children({ pressed: elastic.pressed }) : children}
      </div>
    )
  },
)

// ─── VlFocusable & VlMotionOverlay ───────────────────────────────────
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
  clip?: boolean
  active?: boolean
}

export const VlMotionOverlay = forwardRef<HTMLDivElement, VlMotionOverlayProps>(
  function VlMotionOverlay({ clip = false, active: _active, className = '', children, ...rest }, ref) {
    const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null)
    return (
      <MotionOverlayProvider stageEl={stageEl}>
        <div
          ref={ref}
          className={`vl-motion-overlay${clip ? ' is-clipped' : ''} ${className}`.trim()}
          {...rest}
        >
          {children}
          <div ref={setStageEl} className="vl-motion-overlay-stage" aria-hidden="true" />
        </div>
      </MotionOverlayProvider>
    )
  },
)
