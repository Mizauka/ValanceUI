import { createNavScrubController } from '../../controllers/navScrubController'
import { defineVlComponent, VlProp } from '../../kernel/component'
import { signal, unwrapValue } from '../../kernel/signal'
import { cx, domRef, vl } from '../../kernel/vnode'
import { messagesSignal } from '../../stores/localeStore'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { DOCK_STYLE_CONTEXT, type VlDockStyle } from '../overlays/vlDockSheetMetrics'

export interface BottomDockItem {
  id: string
  label: string
  icon: IconName
  badge?: string | number
}

export interface VlBottomDockProps {
  modelValue?: string
  activeId?: string
  value?: string
  items: BottomDockItem[]
  onChange?: (id: string) => void
  onPressChange?: (pressed: boolean) => void
  onDragFollow?: (offset: { x: number; y: number; dragging: boolean }) => void
  variant?: 'capsule' | 'bar'
  dockStyle?: VlDockStyle
  contained?: boolean
  embedded?: boolean
  width?: string
  ariaLabel?: string
  className?: string
  style?: Record<string, string | number | undefined>
}

export const VlBottomDock = defineVlComponent<VlBottomDockProps>({
  name: 'VlBottomDock',
  props: {
    modelValue: VlProp.optional<string>(),
    activeId: VlProp.optional<string>(),
    value: VlProp.optional<string>(),
    items: VlProp.def<BottomDockItem[]>(() => []),
    variant: VlProp.optional<'capsule' | 'bar'>(),
    dockStyle: VlProp.optional<VlDockStyle>(),
    contained: false,
    embedded: false,
    width: '',
    ariaLabel: VlProp.optional<string>(),
  },
  emits: ['update:modelValue', 'press-change', 'drag-follow'],
  setup(ctx) {
    const model = ctx.model<string>({
      prop: 'modelValue',
      aliases: ['activeId', 'value'],
      defaultValue: '',
    })

    const injectedDockStyle = ctx.inject(DOCK_STYLE_CONTEXT)

    function resolveCurrentId(): string {
      const items = ctx.props.items ?? []
      return model.value || items[0]?.id || ''
    }

    function resolveEffectiveVariant(): 'capsule' | 'bar' {
      if (ctx.props.variant) return ctx.props.variant
      const scoped: VlDockStyle =
        ctx.props.dockStyle ??
        (injectedDockStyle !== null ? unwrapValue(injectedDockStyle) : 'floating')
      return scoped === 'flush' ? 'bar' : 'capsule'
    }

    const trackRef = domRef<HTMLDivElement>()
    const barRef = domRef<HTMLElement>()
    const itemEls: Array<HTMLButtonElement | null> = []
    const barItemEls: Array<HTMLButtonElement | null> = []

    const indX = signal(0)
    const indW = signal(0)
    const ready = signal(false)
    const animated = signal(false)

    function measure(enableAnim: boolean) {
      const items = ctx.props.items ?? []
      const curId = resolveCurrentId()
      const curVar = resolveEffectiveVariant()
      const idx = items.findIndex((i) => i.id === curId)
      const list = curVar === 'capsule' ? itemEls : barItemEls
      const btn = list[idx] ?? null
      if (!btn || btn.offsetWidth <= 0) return
      if (enableAnim && ready.peek()) animated.value = true
      else if (!enableAnim) animated.value = false
      indX.value = btn.offsetLeft
      indW.value = btn.offsetWidth
      if (!ready.peek()) ready.value = true
    }

    const scrub = createNavScrubController({
      axis: 'x',
      getContainer: () =>
        resolveEffectiveVariant() === 'capsule' ? trackRef.current : barRef.current,
      getItems: () => (resolveEffectiveVariant() === 'capsule' ? itemEls : barItemEls),
      getActiveIndex: () => (ctx.props.items ?? []).findIndex((i) => i.id === resolveCurrentId()),
      maxOvershoot: () => (resolveEffectiveVariant() === 'bar' ? 0 : 12),
      containerFollow: () =>
        resolveEffectiveVariant() === 'bar' ? false : { maxPrimary: 10, maxCross: 5 },
      onCommit: (idx) => {
        const items = ctx.props.items ?? []
        const item = items[idx]
        const curId = resolveCurrentId()
        if (!item || item.id === curId) return
        const list = resolveEffectiveVariant() === 'capsule' ? itemEls : barItemEls
        const btn = list[idx] ?? null
        if (btn && btn.offsetWidth > 0) {
          indX.value = btn.offsetLeft
          indW.value = btn.offsetWidth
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
      const el = resolveEffectiveVariant() === 'capsule' ? trackRef.current : barRef.current
      if (typeof ResizeObserver !== 'undefined' && el) {
        ro = new ResizeObserver(() => measure(false))
        ro.observe(el)
      }
    }

    ctx.watch(
      () =>
        `${(ctx.props.items ?? []).length}|${resolveEffectiveVariant()}|${ctx.props.embedded}|${ctx.props.width}`,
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

    function selectTab(id: string) {
      if (scrub.consumeSuppressedClick()) return
      if (id === resolveCurrentId()) return
      animated.value = true
      model.set(id)
    }

    return () => {
      const { items = [], contained, embedded, width = '', ariaLabel } = ctx.props
      const messages = messagesSignal.value
      const currentId = resolveCurrentId()
      const effectiveVariant = resolveEffectiveVariant()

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
      const baseX = indX.value
      const baseW = indW.value
      const isAnim = animated.value

      const displayActiveId: string | null =
        isDragging || (isPressed && pressPos !== null)
          ? covered !== null
            ? (items[covered]?.id ?? null)
            : null
          : currentId

      const resolvedX =
        isDragging && dragPos !== null
          ? dragPos
          : isPressed && pressPos !== null
            ? pressPos
            : baseX

      const resolvedW =
        isDragging && dragSz !== null
          ? dragSz
          : isPressed && pressSz !== null
            ? pressSz
            : baseW

      const indicatorStyle: Record<string, string | undefined> = {
        width: `${resolvedW}px`,
        transform: `translate3d(${resolvedX}px, 0, 0)`,
        display: (isReady && baseW > 0) || resolvedW > 0 ? undefined : 'none',
      }

      itemEls.length = items.length
      barItemEls.length = items.length

      if (effectiveVariant === 'capsule') {
        const hostStyle: Record<string, string | undefined> = {}
        if (embedded) {
          hostStyle.width = '100%'
        } else {
          if (width) hostStyle.width = width
          if (fx !== 0 || fy !== 0) {
            hostStyle.transform = `translate3d(calc(-50% + ${fx}px), ${fy}px, 0)`
          }
        }

        const indAnimated = (isAnim || (isPressed && pressPos !== null)) && !isDragging

        return (
          <nav
            class={cx(
              'vl-bottom-dock vl-dock-capsule-host',
              contained && 'contained',
              embedded && 'embedded',
              isPressed && 'pressed',
              isDragging && 'dragging',
            )}
            style={hostStyle}
            aria-label={ariaLabel ?? messages.nav.bottomDockAria}
          >
            <div
              ref={trackRef}
              class={cx('vl-dock-capsule', isPressed && 'pressed', isDragging && 'dragging')}
              style={{ gridTemplateColumns: `repeat(${Math.max(1, items.length)}, 1fr)` }}
            >
              <span
                class={cx(
                  'vl-dock-indicator',
                  indAnimated && 'animated',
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
                    itemEls[idx] = el
                  }}
                  type="button"
                  class={cx('vl-dock-tab', displayActiveId === item.id && 'active')}
                  aria-current={currentId === item.id ? 'page' : undefined}
                  onPointerDown={(e) => scrub.onPointerDown(e, idx)}
                  onClick={() => selectTab(item.id)}
                >
                  <span class="vl-dock-icon-wrap">
                    <VlIcon name={item.icon} size={18} />
                    {item.badge !== undefined && <span class="vl-dock-badge">{item.badge}</span>}
                  </span>
                  <span class="vl-dock-label">{item.label}</span>
                </button>
              ))}
            </div>
          </nav>
        )
      }

      return (
        <nav
          ref={barRef}
          class={cx(
            'vl-bottom-dock vl-dock-bar shape-rect',
            contained && 'contained',
            embedded && 'embedded',
            isPressed && 'pressed',
            isDragging && 'dragging',
          )}
          style={{ gridTemplateColumns: `repeat(${Math.max(1, items.length)}, 1fr)` }}
          aria-label={ariaLabel ?? messages.nav.bottomDockAria}
        >
          <span
            class={cx(
              'vl-bar-glide-block shape-rect',
              isAnim && !isDragging && 'animated',
              isPressed && 'pressed',
              isDragging && 'dragging',
            )}
            style={indicatorStyle}
            aria-hidden="true"
          />
          <span
            class={cx(
              'vl-bar-glide-line shape-rect',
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
                'vl-bar-item shape-rect',
                displayActiveId === item.id && 'active',
                (!isReady || baseW <= 0) && resolvedW <= 0 && 'no-glide-fallback',
              )}
              aria-current={currentId === item.id ? 'page' : undefined}
              onPointerDown={(e) => scrub.onPointerDown(e, idx)}
              onClick={() => selectTab(item.id)}
            >
              <span class="vl-bar-icon">
                <VlIcon name={item.icon} size={18} />
                {item.badge !== undefined && <span class="vl-dock-badge">{item.badge}</span>}
              </span>
              <span class="vl-bar-label">{item.label}</span>
            </button>
          ))}
        </nav>
      )
    }
  },
})
