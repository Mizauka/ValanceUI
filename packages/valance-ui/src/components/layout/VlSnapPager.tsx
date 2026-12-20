import { defineVlComponent, VlProp } from '../../kernel/component'
import { signal } from '../../kernel/signal'
import { cx, domRef, rawEvent, vl, type VlNode, type VlStyle } from '../../kernel/vnode'
import { getVlMessages } from '../../stores/localeStore'

type SlideDirection = 'next' | 'prev'
type AnimParity = 'a' | 'b'
type PagerTransition = 'slide' | 'fade'

export interface VlSnapPagerSlotScope {
  pageId: string
  'page-id': string
  active: boolean
}

export interface VlSnapPagerProps {
  modelValue?: string
  value?: string
  pages?: string[]
  direction?: SlideDirection
  transition?: PagerTransition
  preload?: boolean
  ariaLabel?: string
  renderPage?: (pageId: string, active: boolean) => VlNode | any
  /** Legacy numeric index scroll-snap mode */
  activeIndex?: number
  onIndexChange?: (index: number) => void
  children?:
    | ((scope: VlSnapPagerSlotScope) => any)
    | string
    | number
    | boolean
    | null
    | undefined
    | object
  className?: string
}

export const VlSnapPager = defineVlComponent<VlSnapPagerProps>({
  name: 'VlSnapPager',
  props: {
    modelValue: VlProp.optional<string>(),
    value: VlProp.optional<string>(),
    pages: VlProp.def<string[]>(() => []),
    direction: VlProp.optional<SlideDirection>(),
    transition: VlProp.def<PagerTransition>('slide'),
    preload: true,
    ariaLabel: VlProp.optional<string>(),
    renderPage: VlProp.optional<(pageId: string, active: boolean) => any>(),
    activeIndex: VlProp.optional<number>(),
    className: '',
  },
  emits: ['index-change'],
  setup(ctx) {
    const legacyEl = domRef<HTMLDivElement>()
    const trackEl = domRef<HTMLDivElement>()

    const getCurrentId = () => ctx.rawProps.modelValue ?? ctx.rawProps.value
    const initId = getCurrentId() as string | undefined

    const mountedIds = signal<string[]>(initId ? [initId] : [])
    const pageSlots = signal<Record<string, number>>(initId ? { [initId]: 0 } : {})
    const fadeLeavingId = signal<string | null>(null)
    const isTransitioning = signal(false)
    const animParity = signal<AnimParity>('a')
    const fromPercent = signal(0)
    const toPercent = signal(0)
    const kfDurationMs = signal(420)

    let transitionToken = 0
    let settleTimer: ReturnType<typeof setTimeout> | null = null
    let preloadTimer: ReturnType<typeof setTimeout> | null = null

    function ensureMounted(id: string | undefined) {
      if (!id || mountedIds.peek().includes(id)) return
      mountedIds.value = [...mountedIds.peek(), id]
    }

    function prewarmDeclaredPages() {
      const pages = ctx.props.pages ?? []
      if (!ctx.props.preload || pages.length === 0) return
      for (const id of pages) ensureMounted(id)
    }

    function clearTransitionTimers() {
      if (settleTimer) {
        clearTimeout(settleTimer)
        settleTimer = null
      }
    }

    function resolveDirection(next: string, prev: string): SlideDirection {
      if (ctx.props.direction) return ctx.props.direction
      const pages = ctx.props.pages ?? []
      const ni = pages.indexOf(next)
      const pi = pages.indexOf(prev)
      if (ni !== -1 && pi !== -1 && ni !== pi) return ni < pi ? 'prev' : 'next'
      return 'next'
    }

    function getCurrentTrackPercent(): number {
      const track = trackEl.current
      if (!track || typeof getComputedStyle !== 'function') return 0
      const w = track.clientWidth
      if (w <= 0) return 0
      const tf = getComputedStyle(track).transform
      if (!tf || tf === 'none') return 0
      if (typeof DOMMatrixReadOnly === 'function') {
        const tx = new DOMMatrixReadOnly(tf).m41
        return Number.isFinite(tx) ? (tx / w) * 100 : 0
      }
      const match = tf.match(/^matrix\(([^)]+)\)$/)
      if (match && match[1]) {
        const parts = match[1].split(',')
        const tx = Number.parseFloat(parts[4] ?? '0')
        return Number.isFinite(tx) ? (tx / w) * 100 : 0
      }
      return 0
    }

    function finishTransition(token: number) {
      if (token !== transitionToken) return
      clearTransitionTimers()
      isTransitioning.value = false
      fadeLeavingId.value = null
      fromPercent.value = 0
      toPercent.value = 0
      const curId = getCurrentId() as string | undefined
      pageSlots.value = curId ? { [curId]: 0 } : {}
    }

    function onTrackAnimationEnd(ev: AnimationEvent) {
      const event = rawEvent<AnimationEvent>(ev)
      if (!isTransitioning.peek()) return
      if (ctx.props.transition === 'fade') {
        if (event.animationName.includes(`fade-in-${animParity.peek()}`)) {
          finishTransition(transitionToken)
        }
        return
      }
      const target = (ev as { target?: EventTarget | null }).target ?? event.target
      if (target !== trackEl.current) return
      if (
        !event.animationName.includes(`kf-${animParity.peek()}`) &&
        !event.animationName.includes(`track-${animParity.peek()}`)
      ) {
        return
      }
      finishTransition(transitionToken)
    }

    ctx.watch(
      () => (ctx.props.pages ?? []).join('|'),
      () => {
        if (ctx.props.preload && getCurrentId() !== undefined) prewarmDeclaredPages()
      },
    )

    ctx.watch(
      () => ctx.props.activeIndex,
      (idx) => {
        if (getCurrentId() !== undefined || idx === undefined || !legacyEl.current) return
        const el = legacyEl.current
        const targetLeft = idx * el.clientWidth
        if (Math.abs(el.scrollLeft - targetLeft) > 4 && typeof el.scrollTo === 'function') {
          el.scrollTo({ left: targetLeft, behavior: 'smooth' })
        }
      },
    )

    ctx.watch(
      () => getCurrentId() as string | undefined,
      (next, prev) => {
        if (next === undefined) return
        ensureMounted(next)
        if (!prev || next === prev) return
        ensureMounted(prev)

        const token = ++transitionToken
        clearTransitionTimers()

        const reducedMotion =
          typeof window !== 'undefined' &&
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches

        if (reducedMotion) {
          finishTransition(token)
          return
        }

        if (ctx.props.transition === 'fade') {
          fadeLeavingId.value = prev
          pageSlots.value = { [prev]: 0, [next]: 0 }
          animParity.value = animParity.peek() === 'a' ? 'b' : 'a'
          isTransitioning.value = true
          settleTimer = setTimeout(() => finishTransition(token), 440)
          return
        }

        fadeLeavingId.value = null
        const dir = resolveDirection(next, prev)
        const curPct = isTransitioning.peek() ? getCurrentTrackPercent() : 0

        const nextSlots: Record<string, number> = {}
        if (isTransitioning.peek()) {
          for (const [id, slot] of Object.entries(pageSlots.peek())) {
            const leftEdge = curPct + slot * 100
            const rightEdge = leftEdge + 100
            if (rightEdge > 0.5 && leftEdge < 99.5) {
              nextSlots[id] = slot
            }
          }
        }
        if (Object.keys(nextSlots).length === 0) nextSlots[prev] = 0

        let targetSlot = nextSlots[next]
        if (targetSlot === undefined) {
          const vals = Object.values(nextSlots)
          targetSlot = dir === 'next' ? Math.max(...vals) + 1 : Math.min(...vals) - 1
          nextSlots[next] = targetSlot
        }

        const nextToPct = -targetSlot * 100
        pageSlots.value = nextSlots

        if (Math.abs(nextToPct - curPct) < 0.05) {
          finishTransition(token)
          return
        }

        fromPercent.value = curPct
        toPercent.value = nextToPct
        animParity.value = animParity.peek() === 'a' ? 'b' : 'a'
        isTransitioning.value = true

        const travelScreens = Math.abs(nextToPct - curPct) / 100
        const duration = Math.round(Math.min(500, Math.max(240, 420 * Math.pow(travelScreens, 0.45))))
        kfDurationMs.value = duration
        settleTimer = setTimeout(() => finishTransition(token), duration + 80)
      },
    )

    ctx.onMount(() => {
      const curId = getCurrentId() as string | undefined
      if (curId !== undefined) {
        ensureMounted(curId)
        if (pageSlots.peek()[curId] === undefined) {
          pageSlots.value = { [curId]: 0 }
        }
        if (ctx.props.preload && (ctx.props.pages?.length ?? 0) > 0) {
          preloadTimer = setTimeout(() => {
            preloadTimer = null
            prewarmDeclaredPages()
          }, 150)
        }
      }
      return () => {
        transitionToken++
        clearTransitionTimers()
        if (preloadTimer) {
          clearTimeout(preloadTimer)
          preloadTimer = null
        }
      }
    })

    return () => {
      const curId = getCurrentId() as string | undefined
      if (curId === undefined) {
        return (
          <div
            ref={legacyEl}
            class={cx('vl-snap-pager', ctx.props.className)}
            onScroll={(ev: Event) => {
              const el = ((ev as { currentTarget?: HTMLElement | null }).currentTarget ??
                rawEvent<Event>(ev).currentTarget) as HTMLElement | null
              if (!el || el.clientWidth <= 0) return
              const idx = Math.round(el.scrollLeft / el.clientWidth)
              if (idx !== ctx.props.activeIndex) {
                ctx.emit('index-change', idx)
              }
            }}
          >
            {ctx.slot('default')}
          </div>
        )
      }

      const messages = getVlMessages()
      const transitioning = isTransitioning.value
      const transitionMode = ctx.props.transition ?? 'slide'
      const parity = animParity.value
      const slots = pageSlots.value
      const leaving = fadeLeavingId.value

      const trackStyle: VlStyle | undefined =
        transitioning && transitionMode !== 'fade'
          ? {
              '--vl-pager-from': `${fromPercent.value.toFixed(3)}%`,
              '--vl-pager-to': `${toPercent.value.toFixed(3)}%`,
              '--vl-pager-kf-ms': `${kfDurationMs.value}ms`,
            }
          : undefined

      const trackClass =
        transitioning && transitionMode !== 'fade' ? `is-driving-kf-${parity}` : undefined

      return (
        <div
          class={cx('vl-snap-pager', transitioning && 'is-animating', ctx.props.className)}
          role="region"
          aria-label={ctx.props.ariaLabel ?? messages.snapPager.ariaLabel}
        >
          <div
            ref={trackEl}
            class={cx('vl-pager-track', trackClass)}
            style={trackStyle}
            onAnimationEnd={onTrackAnimationEnd}
          >
            {mountedIds.value.map((id) => {
              const active = id === curId
              let pageClass = 'is-parked'
              if (transitionMode === 'fade') {
                if (!transitioning) pageClass = active ? 'is-slot-anchor' : 'is-parked'
                else if (active) pageClass = `is-slot-anchor is-fade-kf-enter-${parity}`
                else if (id === leaving) {
                  pageClass = `is-slot-overlay is-leaving is-fade-kf-leave-${parity}`
                }
              } else {
                const slot = slots[id]
                if (slot !== undefined) {
                  pageClass = active ? 'is-slot-anchor' : 'is-slot-overlay is-leaving'
                }
              }

              const slot = slots[id]
              const pageStyle: VlStyle | undefined =
                transitionMode !== 'fade' && slot !== undefined && slot !== 0
                  ? { transform: `translate3d(${slot * 100}%, 0, 0)` }
                  : undefined

              const hidden = active
                ? false
                : transitionMode === 'fade'
                  ? !(transitioning && id === leaving)
                  : slot === undefined

              const renderPageFn = ctx.rawProps.renderPage
              const pageBody =
                typeof renderPageFn === 'function'
                  ? renderPageFn(id, active)
                  : ctx.slot('default', { pageId: id, 'page-id': id, active })

              return (
                <div
                  key={id}
                  class={cx('vl-snap-page', pageClass)}
                  style={pageStyle}
                  aria-hidden={hidden ? 'true' : undefined}
                >
                  {pageBody}
                </div>
              )
            })}
          </div>
        </div>
      )
    }
  },
})
