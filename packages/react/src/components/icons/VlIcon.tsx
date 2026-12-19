import { forwardRef, type SVGProps } from 'react'
import { ICON_REGISTRY, type IconName } from './iconRegistry'

export interface VlIconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName
  size?: number | string
  strokeWidth?: number
  spin?: boolean
  color?: string
}

function toReactSvgAttrs(attrs: Record<string, string | number>): Record<string, string | number> {
  const out: Record<string, string | number> = {}
  for (const [k, v] of Object.entries(attrs)) {
    const camel = k.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase())
    out[camel] = v
  }
  return out
}

export const VlIcon = forwardRef<SVGSVGElement, VlIconProps>(function VlIcon(
  { name, size = 16, strokeWidth, spin = false, color, style, className = '', ...rest },
  ref,
) {
  const nodes = ICON_REGISTRY[name] ?? ICON_REGISTRY['help-circle'] ?? ICON_REGISTRY['info'] ?? []
  return (
    <svg
      ref={ref}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={strokeWidth}
      aria-hidden={rest['aria-label'] ? undefined : true}
      style={color ? { color, ...style } : style}
      className={`vl-icon${spin ? ' is-spin' : ''} ${className}`.trim()}
      {...rest}
    >
      {nodes.map((node, i) => {
        const props = toReactSvgAttrs(node.attrs)
        if (node.tag === 'path') return <path key={i} {...props} />
        if (node.tag === 'circle') return <circle key={i} {...props} />
        if (node.tag === 'rect') return <rect key={i} {...props} />
        if (node.tag === 'line') return <line key={i} {...props} />
        if (node.tag === 'polygon') return <polygon key={i} {...props} />
        return null
      })}
    </svg>
  )
})
