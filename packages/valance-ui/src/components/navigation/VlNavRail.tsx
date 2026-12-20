import { createNavScrubController } from '../../controllers/navScrubController'
import { defineVlComponent, VlProp } from '../../kernel/component'
import { signal } from '../../kernel/signal'
import { cx, domRef, vl } from '../../kernel/vnode'
import { messagesSignal } from '../../stores/localeStore'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'

export interface NavRailItem {
  id: string
  label: string
  icon: IconName
  badge?: string | number
}

export interface VlNavRailProps {
  modelValue?: string
  activeId?: string
  value?: string
  items: NavRailItem[]
  onChange?: (id: string) => void
  onPressChange?: (pressed: boolean) => void
  onDragFollow?: (offset: { x: number; y: number; dragging: boolean }) => void
  variant?: 'capsule' | 'bar'
  side?: 'left' | 'right'
  contained?: boolean
  showLabels?: boolean
  ariaLabel?: string
  className?: string
  style?: Record<string, string | number | undefined>
}

export const VlNavRail = defineVlComponent<VlNavRailProps>({
  name: 'VlNavRail',
  props: {
    modelValue: VlProp.optional<string>(),
    activeId: VlProp.optional<string>(),
    value: VlProp.optional<string>(),
    items: VlProp.def<NavRailItem[]>(() => []),
    variant: VlProp.def<'capsule' | 'bar'>('capsule'),
    side: VlProp.def<'left' | 'right'>('left'),
    contained: false,
    showLabels: true,
    ariaLabel: VlProp.optional<string>(),
  },
  emits: ['update:modelValue', 'press-change', 'drag-follow'],
  setup(ctx) {
    const model = ctx.model<string>({
      prop: 'modelValue',
      aliases: ['activeId', 'value'],
      defaultValue: '',
    })

    function resolveCurrentId(): string {
      const items = ctx.props.items ?? []
      return model.value || items[0]?.id || ''
    }

    const capsuleRef = domRef<HTMLElement>()
    const barRef = domRef<HTMLElement>()
    const capsuleItemEls: Array<HTMLButtonElement | null> = []
    const barItemEls: Array<HTMLButtonElement | null> = []

    const indY = signal(0)
    const indH = signal(0)
    const ready = signal(false)
    const animated = signal(false)

    function measure(enableAnim: boolean) {
      const items = ctx.props.items ?? []
      const curId = resolveCurrentId()
      const curVar = ctx.props.variant ?? 'capsule'
      const idx = items.findIndex((i) => i.id === curId)
      const list = curVar === 'capsule' ? capsuleItemEls : barItemEls
      const btn = list[idx] ?? null
      if (!btn || btn.offsetHeight <= 0) return
      if (enableAnim && ready.peek()) animated.value = true
      else if (!enableAnim) animated.value = false
      indY.value = btn.offsetTop
      indH.value = btn.offsetHeight
      if (!ready.peek()) ready.value = true
    }

    const scrub = createNavScrubController({
      axis: 'y',
      getContainer: () =>
        (ctx.props.variant ?? 'capsule') === 'capsule' ? capsuleRef.current : barRef.current,
      getItems: () =>
        (ctx.props.variant ?? 'capsule') === 'capsule' ? capsuleItemEls : barItemEls,
      getActiveIndex: () => (ctx.props.items ?? []).findIndex((i) => i.id === resolveCurrentId()),
      maxOvershoot: 12,
      containerFollow: () =>
        (ctx.props.variant ?? 'capsule') === 'capsule' ? { maxPrimary: 10, maxCross: 5 } : false,
      onCommit: (idx) => {
        const items = ctx.props.items ?? []
        const item = items[idx]
        const curId = resolveCurrentId()
        if (!item || item.id === curId) return
        const list = (ctx.props.variant ?? 'capsule') === 'capsule' ? capsuleItemEls : barItemEls
        const btn = list[idx] ?? null
        if (btn && btn.offsetHeight > 0) {
          indY.value = btn.offsetTop
          indH.value = btn.offsetHeight
          ready.value = true
        }
        animated.value = true
        model.set(item.id)
      },
    })
    ctx.onCleanup(() => scrub.dispose())

    ctx.watch(
      () => scrub.pressed.value,
      (isPressed, prev) => {
        if (prev !== undefined || isPressed) {
          ctx.emit('press-change', isPressed)
        }
      },
    )

    ctx.watch(
      () => `${scrub.followX.value}|${scrub.followY.value}|${scrub.dragging.value}`,
      (_val, prev) => {
        if (prev !== undefined) {
          ctx.emit('drag-follow', {
            x: scrub.followX.peek(),
            y: scrub.followY.peek(),
            dragging: scrub.dragging.peek(),
          })
        }
      },
    )

    ctx.watch(
      () => resolveCurrentId(),
      () => {
        Promise.resolve().then(() => measure(true))
      },
    )

    let ro: ResizeObserver | null = null
    function observeActiveContainer() {
      ro?.disconnect()
      ro = null
      const host =
        (ctx.props.variant ?? 'capsule') === 'capsule' ? capsuleRef.current : barRef.current
      if (typeof ResizeObserver !== 'undefined' && host) {
        ro = new ResizeObserver(() => measure(false))
        ro.observe(host)
      }
    }

    ctx.watch(
      () => `${(ctx.props.items ?? []).length}|${ctx.props.variant ?? 'capsule'}`,
      () => {
        Promise.resolve().then(() => {
          observeActiveContainer()
          measure(false)
        })
      },
    )

    ctx.onMount(() => {
      let raf = 0
      measure(false)
      if (typeof requestAnimationFrame !== 'undefined') {
        raf = requestAnimationFrame(() => {
          measure(false)
          if (ready.peek()) animated.value = true
        })
      }
      observeActiveContainer()
      const onResize = () => measure(false)
      if (typeof window !== 'undefined') {
        window.addEventListener('resize', onResize, { passive: true })
      }
      return () => {
        if (raf) cancelAnimationFrame(raf)
        ro?.disconnect()
        if (typeof window !== 'undefined') {
          window.removeEventListener('resize', onResize)
        }
      }
    })

    function select(id: string) {
      if (scrub.consumeSuppressedClick()) return
      if (id === resolveCurrentId()) return
      animated.value = true
      model.set(id)
    }

    return () => {
      const {
        items = [],
        variant = 'capsule',
        side = 'left',
        contained,
        showLabels = true,
        ariaLabel,
      } = ctx.props
      const messages = messagesSignal.value
      const currentId = resolveCurrentId()

      const isDragging = scrub.dragging.value
      const isPressed = scrub.pressed.value
      const pressPos = scrub.pressTargetPos.value
      const pressSz = scrub.pressTargetSize.value
      const dragPos = scrub.dragStartPos.value
      const dragSz = scrub.dragSize.value
      const covered = scrub.coveredIndex.value
      const fx = scrub.followX.value
      const fy = scrub.followY.value
      const isReady = ready.value
      const baseY = indY.value
      const baseH = indH.value
      const isAnim = animated.value

      const displayActiveId: string | null =
        isDragging || (isPressed && pressPos !== null)
          ? covered !== null
            ? (items[covered]?.id ?? null)
            : null
          : currentId

      const resolvedY =
        isDragging && dragPos !== null
          ? dragPos
          : isPressed && pressPos !== null
            ? pressPos
            : baseY

      const resolvedH =
        isDragging && dragSz !== null
          ? dragSz
          : isPressed && pressSz !== null
            ? pressSz
            : baseH

      const indicatorStyle: Record<string, string | undefined> = {
        height: `${resolvedH}px`,
        transform: `translate3d(0, ${resolvedY}px, 0)`,
        display: (isReady && baseH > 0) || resolvedH > 0 ? undefined : 'none',
      }

      capsuleItemEls.length = items.length
      barItemEls.length = items.length

      if (variant === 'capsule') {
        const hostFollowStyle: Record<string, string | undefined> = {}
        if (fx !== 0 || fy !== 0) {
          hostFollowStyle.transform = `translate3d(${fx}px, ${fy}px, 0)`
        }

        return (
          <div
            class={cx(
              'vl-nav-rail-host',
              `side-${side}`,
              contained && 'contained',
              isDragging && 'dragging',
            )}
            style={hostFollowStyle}
          >
            <nav
              ref={capsuleRef}
              class={cx('vl-nav-rail-capsule', isPressed && 'pressed', isDragging && 'dragging')}
              style={{ gridTemplateRows: `repeat(${Math.max(1, items.length)}, 1fr)` }}
              aria-label={ariaLabel ?? messages.nav.navRailAria}
              onPointerDown={(e) => scrub.onPointerDown(e)}
            >
              <span
                class={cx(
                  'vl-rail-indicator',
                  isAnim && !isDragging && 'animated',
                  isPressed && 'pressed',
                  isDragging && 'dragging',
                )}
                style={indicatorStyle}
                aria-hidden="true"
              />
              {items.map((item, idx) => (
                <button
                  key={item.id}
                  ref={(el: HTMLButtonElement | null) => {
                    capsuleItemEls[idx] = el
                  }}
                  type="button"
                  class={cx('vl-rail-tab', displayActiveId === item.id && 'active')}
                  aria-current={currentId === item.id ? 'page' : undefined}
                  onPointerDown={(e) => {
                    e.stopPropagation()
                    scrub.onPointerDown(e, idx)
                  }}
                  onClick={() => select(item.id)}
                >
                  <span class="vl-rail-icon-wrap">
                    <VlIcon name={item.icon} size={18} />
                    {item.badge !== undefined && <span class="vl-rail-badge">{item.badge}</span>}
                  </span>
                  {showLabels && <span class="vl-rail-label">{item.label}</span>}
                </button>
              ))}
            </nav>
          </div>
        )
      }

      return (
        <nav
          ref={barRef}
          class={cx(
            'vl-nav-rail-bar shape-rect',
            `side-${side}`,
            contained && 'contained',
            isPressed && 'pressed',
            isDragging && 'dragging',
          )}
          style={{ gridTemplateRows: `repeat(${Math.max(1, items.length)}, 1fr)` }}
          aria-label={ariaLabel ?? messages.nav.navRailAria}
          onPointerDown={(e) => scrub.onPointerDown(e)}
        >
          <span
            class={cx(
              'vl-rail-bar-block shape-rect',
              isAnim && !isDragging && 'animated',
              isPressed && 'pressed',
              isDragging && 'dragging',
            )}
            style={indicatorStyle}
            aria-hidden="true"
          />
          <span
            class={cx(
              'vl-rail-bar-line shape-rect',
              `side-${side}`,
              isAnim && !isDragging && 'animated',
              isPressed && 'pressed',
              isDragging && 'dragging',
            )}
            style={indicatorStyle}
            aria-hidden="true"
          />
          {items.map((item, idx) => (
            <button
              key={item.id}
              ref={(el: HTMLButtonElement | null) => {
                barItemEls[idx] = el
              }}
              type="button"
              class={cx(
                'vl-rail-bar-item shape-rect',
                displayActiveId === item.id && 'active',
                !isReady && resolvedH <= 0 && 'no-glide-fallback',
              )}
              aria-current={currentId === item.id ? 'page' : undefined}
              onPointerDown={(e) => {
                e.stopPropagation()
                scrub.onPointerDown(e, idx)
              }}
              onClick={() => select(item.id)}
            >
              <span class="vl-rail-bar-icon">
                <VlIcon name={item.icon} size={18} />
                {item.badge !== undefined && <span class="vl-rail-badge">{item.badge}</span>}
              </span>
              {showLabels && <span class="vl-rail-bar-label">{item.label}</span>}
            </button>
          ))}
        </nav>
      )
    }
  },
})
