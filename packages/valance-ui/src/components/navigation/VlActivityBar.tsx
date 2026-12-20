import { defineVlComponent, VlProp } from '../../kernel/component'
import { computed, signal } from '../../kernel/signal'
import { cx, domRef, vl } from '../../kernel/vnode'
import { messagesSignal } from '../../stores/localeStore'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'

export interface ActivityBarItem {
  id: string
  icon: IconName
  label: string
  title?: string
  tone?: 'primary' | 'secondary'
  active?: boolean
  badge?: string | number
}

export type ActivityBarGroupAlign = 'start' | 'center' | 'end' | 'custom' | 'top' | 'bottom'

export interface ActivityBarGroup {
  id: string
  align?: ActivityBarGroupAlign
  offset?: string
  items: ActivityBarItem[]
}

export interface VlActivityBarProps {
  items?: ActivityBarItem[]
  centerItems?: ActivityBarItem[]
  bottomItems?: ActivityBarItem[]
  groups?: ActivityBarGroup[]
  modelValue?: string
  activeId?: string
  value?: string
  activeVisible?: boolean
  mobile?: boolean
  expanded?: boolean
  ariaLabel?: string
  bottom?: any
  onChange?: (id: string) => void
  onSelect?: (item: ActivityBarItem) => void
  className?: string
  style?: Record<string, string | number | undefined>
}

function normalizeAlign(align?: ActivityBarGroupAlign): 'start' | 'center' | 'end' | 'custom' {
  if (align === 'top' || align === 'start' || !align) return 'start'
  if (align === 'bottom' || align === 'end') return 'end'
  return align
}

export const VlActivityBar = defineVlComponent<VlActivityBarProps>({
  name: 'VlActivityBar',
  props: {
    items: VlProp.def<ActivityBarItem[]>(() => []),
    centerItems: VlProp.def<ActivityBarItem[]>(() => []),
    bottomItems: VlProp.def<ActivityBarItem[]>(() => []),
    groups: VlProp.optional<ActivityBarGroup[]>(),
    modelValue: VlProp.optional<string>(),
    activeId: VlProp.optional<string>(),
    value: VlProp.optional<string>(),
    activeVisible: true,
    mobile: false,
    expanded: false,
    ariaLabel: VlProp.optional<string>(),
  },
  slots: ['bottom'],
  emits: ['update:modelValue', 'select'],
  setup(ctx) {
    const model = ctx.model<string | undefined>({
      prop: 'modelValue',
      aliases: ['activeId', 'value'],
      defaultValue: undefined,
    })

    const normalizedGroups = computed(() => {
      const { groups, items = [], centerItems = [], bottomItems = [] } = ctx.props
      if (groups && groups.length > 0) {
        return groups.map((g) => ({
          ...g,
          align: normalizeAlign(g.align),
        }))
      }
      const list: Array<
        Omit<ActivityBarGroup, 'align'> & { align: 'start' | 'center' | 'end' | 'custom' }
      > = []
      if (items.length > 0) list.push({ id: '__start', align: 'start', items })
      if (centerItems.length > 0) list.push({ id: '__center', align: 'center', items: centerItems })
      if (bottomItems.length > 0) list.push({ id: '__end', align: 'end', items: bottomItems })
      return list
    })

    function isItemActive(item: ActivityBarItem): boolean {
      if (typeof item.active === 'boolean') return item.active
      if (!(ctx.props.activeVisible ?? true)) return false
      return model.value === item.id
    }

    const navRef = domRef<HTMLElement>()
    const btnMap = new Map<string, HTMLButtonElement>()
    const stripTop = signal<number | null>(null)
    const stripSecondary = signal(false)
    const stripReady = signal(false)

    function measureActiveStrip() {
      const nav = navRef.current
      if (!nav) return
      let activeItem: ActivityBarItem | null = null
      for (const g of normalizedGroups.peek()) {
        for (const item of g.items) {
          if (isItemActive(item)) {
            activeItem = item
            break
          }
        }
        if (activeItem) break
      }
      if (!activeItem) {
        stripTop.value = null
        return
      }
      const el = btnMap.get(activeItem.id)
      if (!el) return
      const navRect = nav.getBoundingClientRect()
      const btnRect = el.getBoundingClientRect()
      if (btnRect.height <= 0) return
      stripTop.value = btnRect.top - navRect.top + btnRect.height / 2 - 11
      stripSecondary.value = activeItem.tone === 'secondary'
      stripReady.value = true
    }

    ctx.watch(
      () =>
        `${model.value ?? ''}|${ctx.props.activeVisible}|${ctx.props.expanded}|${ctx.props.mobile}|${normalizedGroups.value.length}`,
      () => {
        Promise.resolve().then(measureActiveStrip)
      },
    )

    ctx.onMount(() => {
      measureActiveStrip()
      let ro: ResizeObserver | null = null
      if (typeof ResizeObserver !== 'undefined' && navRef.current) {
        ro = new ResizeObserver(measureActiveStrip)
        ro.observe(navRef.current)
      }
      return () => ro?.disconnect()
    })

    function handleClick(item: ActivityBarItem) {
      ctx.emit('select', item)
      if (typeof item.active !== 'boolean') {
        model.set(item.id)
      }
    }

    return () => {
      const { mobile, expanded, ariaLabel } = ctx.props
      const messages = messagesSignal.value
      const groups = normalizedGroups.value
      const hasCenterGroup = groups.some((g) => g.align === 'center')
      const firstEndIdx = groups.findIndex((g) => g.align === 'end')
      const hasBottomSlot = ctx.hasSlot('bottom')
      const sTop = stripTop.value

      return (
        <nav
          ref={navRef}
          class={cx(
            'vl-activity-bar shape-rect',
            mobile && 'mobile',
            expanded && 'expanded',
            hasCenterGroup && 'has-center',
          )}
          aria-label={ariaLabel ?? messages.nav.activityBarAria}
        >
          {sTop !== null && stripReady.value && (
            <span
              class={cx('vl-act-shared-strip shape-rect', stripSecondary.value && 'secondary')}
              style={{ transform: `translate3d(0, ${sTop.toFixed(1)}px, 0)` }}
              aria-hidden="true"
            />
          )}

          {groups.map((group, gIdx) => {
            const isFirstEnd = group.align === 'end' && gIdx === firstEndIdx
            return (
              <div
                key={group.id}
                class={cx(
                  'vl-activity-group',
                  `align-${group.align}`,
                  isFirstEnd && !hasCenterGroup && 'push-bottom',
                )}
                style={
                  group.align === 'custom' && group.offset ? { marginTop: group.offset } : undefined
                }
              >
                {isFirstEnd && hasBottomSlot && ctx.slot('bottom')}
                {group.items.map((item) => {
                  const active = isItemActive(item)
                  return (
                    <button
                      key={item.id}
                      ref={(el: HTMLButtonElement | null) => {
                        if (el) btnMap.set(item.id, el)
                        else btnMap.delete(item.id)
                      }}
                      type="button"
                      class={cx(
                        'vl-activity-btn',
                        item.tone === 'secondary' ? 'secondary-mode' : 'primary-mode',
                        active && 'active',
                        expanded && 'expanded',
                      )}
                      title={item.title ?? item.label}
                      aria-label={item.label}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => handleClick(item)}
                    >
                      <span class="vl-act-strip shape-rect" aria-hidden="true" />
                      <span class="vl-act-icon">
                        <VlIcon name={item.icon} size={18} />
                        {item.badge !== undefined && (
                          <span class="vl-act-badge shape-pill">{item.badge}</span>
                        )}
                      </span>
                      {expanded && <span class="vl-act-label">{item.label}</span>}
                    </button>
                  )
                })}
              </div>
            )
          })}

          {firstEndIdx === -1 && hasBottomSlot && (
            <div class="vl-activity-group align-end push-bottom">{ctx.slot('bottom')}</div>
          )}
        </nav>
      )
    }
  },
})
