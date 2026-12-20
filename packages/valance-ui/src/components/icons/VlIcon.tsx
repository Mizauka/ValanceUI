import { defineVlComponent, VlProp } from '../../kernel/component'
import { cx, vl } from '../../kernel/vnode'
import { ICON_REGISTRY, type IconName } from './iconRegistry'

export interface VlIconProps {
  name: IconName
  size?: number | string
  strokeWidth?: number
  spin?: boolean
  color?: string
  ariaLabel?: string
  className?: string
  style?: Record<string, string | number | undefined>
}

export const VlIcon = defineVlComponent<VlIconProps>({
  name: 'VlIcon',
  props: {
    name: VlProp.def<IconName>('info'),
    size: VlProp.def<number | string>(16),
    strokeWidth: VlProp.optional<number>(),
    spin: false,
    color: VlProp.optional<string>(),
    ariaLabel: VlProp.optional<string>(),
  },
  setup(ctx) {
    return () => {
      const { name, size, strokeWidth, spin, color, ariaLabel } = ctx.props
      const nodes =
        ICON_REGISTRY[name] ?? ICON_REGISTRY['help-circle'] ?? ICON_REGISTRY['info'] ?? []

      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={strokeWidth}
          aria-label={ariaLabel}
          aria-hidden={ariaLabel ? undefined : 'true'}
          style={color ? { color } : undefined}
          class={cx('vl-icon', spin && 'is-spin')}
        >
          {nodes.map((node, i) => {
            if (node.tag === 'path') return <path key={i} {...node.attrs} />
            if (node.tag === 'circle') return <circle key={i} {...node.attrs} />
            if (node.tag === 'rect') return <rect key={i} {...node.attrs} />
            if (node.tag === 'line') return <line key={i} {...node.attrs} />
            if (node.tag === 'polygon') return <polygon key={i} {...node.attrs} />
            return null
          })}
        </svg>
      )
    }
  },
})
