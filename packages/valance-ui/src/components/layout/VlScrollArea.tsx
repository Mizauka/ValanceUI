import { defineVlComponent, VlProp } from '../../kernel/component'
import { signal } from '../../kernel/signal'
import { cx, domRef, rawEvent, vl, type VlStyle } from '../../kernel/vnode'

export interface VlScrollAreaHandle {
  getViewport: () => HTMLDivElement | null
  syncMetrics: () => void
}

export interface VlScrollAreaProps {
  orientation?: 'vertical' | 'horizontal'
  wheelHorizontal?: boolean
  maxHeight?: string
  padding?: string
  onScroll?: (el: HTMLElement) => void
  onMetricsChange?: (el: HTMLElement) => void
  onReady?: (handle: VlScrollAreaHandle | null) => void
  className?: string
  style?: VlStyle
  children?: any
}

const MIN_THUMB = 36

export const VlScrollArea = defineVlComponent<VlScrollAreaProps, VlScrollAreaHandle>({
  name: 'VlScrollArea',
  props: {
    orientation: VlProp.def<'vertical' | 'horizontal'>('vertical'),
    wheelHorizontal: false,
    maxHeight: VlProp.optional<string>(),
    padding: VlProp.optional<string>(),
    onReady: VlProp.optional<(handle: VlScrollAreaHandle | null) => void>(),
    className: '',
    style: VlProp.optional<VlStyle>(),
  },
  emits: ['scroll', 'metrics-change'],
  setup(ctx) {
    const viewportEl = domRef<HTMLDivElement>()
    const hasOverflow = signal(false)
    const thumbSize = signal(0)
    const thumbOffset = signal(0)
    const isHoverTrack = signal(false)
    const isDragging = signal(false)

    let dragStartCoord = 0
    let dragStartScroll = 0

    function syncMetrics() {
      const el = viewportEl.current
      if (!el) return
      const orient = ctx.props.orientation ?? 'vertical'
      if (orient === 'vertical') {
        const client = el.clientHeight
        const scroll = el.scrollHeight
        if (scroll <= client + 1) {
          hasOverflow.value = false
          thumbSize.value = 0
          thumbOffset.value = 0
          ctx.emit('metrics-change', el)
          return
        }
        hasOverflow.value = true
        const ratio = client / scroll
        const size = Math.min(client, Math.max(MIN_THUMB, Math.round(client * ratio)))
        const maxScroll = scroll - client
        const maxOffset = Math.max(0, client - size)
        thumbSize.value = size
        thumbOffset.value = maxScroll > 0 ? Math.round((el.scrollTop / maxScroll) * maxOffset) : 0
      } else {
        const client = el.clientWidth
        const scroll = el.scrollWidth
        if (scroll <= client + 1) {
          hasOverflow.value = false
          thumbSize.value = 0
          thumbOffset.value = 0
          ctx.emit('metrics-change', el)
          return
        }
        hasOverflow.value = true
        const ratio = client / scroll
        const size = Math.min(client, Math.max(MIN_THUMB, Math.round(client * ratio)))
        const maxScroll = scroll - client
        const maxOffset = Math.max(0, client - size)
        thumbSize.value = size
        thumbOffset.value = maxScroll > 0 ? Math.round((el.scrollLeft / maxScroll) * maxOffset) : 0
      }
      ctx.emit('metrics-change', el)
    }

    const handle: VlScrollAreaHandle = {
      getViewport: () => viewportEl.current,
      syncMetrics,
    }

    ctx.expose(handle)

    function onPointerMove(e: PointerEvent) {
      if (!isDragging.peek() || !viewportEl.current) return
      const el = viewportEl.current
      const orient = ctx.props.orientation ?? 'vertical'
      const delta = (orient === 'vertical' ? e.clientY : e.clientX) - dragStartCoord
      if (orient === 'vertical') {
        const maxScroll = el.scrollHeight - el.clientHeight
        const maxOffset = el.clientHeight - thumbSize.peek()
        if (maxOffset > 0) {
          el.scrollTop = dragStartScroll + (delta / maxOffset) * maxScroll
        }
      } else {
        const maxScroll = el.scrollWidth - el.clientWidth
        const maxOffset = el.clientWidth - thumbSize.peek()
        if (maxOffset > 0) {
          el.scrollLeft = dragStartScroll + (delta / maxOffset) * maxScroll
        }
      }
    }

    function stopDrag() {
      if (!isDragging.peek()) return
      isDragging.value = false
      if (typeof document !== 'undefined') document.body.style.userSelect = ''
      if (typeof window !== 'undefined') {
        window.removeEventListener('pointermove', onPointerMove)
        window.removeEventListener('pointerup', stopDrag)
        window.removeEventListener('pointercancel', stopDrag)
      }
    }

    function onThumbPointerDown(ev: PointerEvent) {
      const e = rawEvent<PointerEvent>(ev)
      if (e.button !== 0 || !viewportEl.current || typeof window === 'undefined') return
      e.preventDefault()
      e.stopPropagation()
      const orient = ctx.props.orientation ?? 'vertical'
      isDragging.value = true
      dragStartCoord = orient === 'vertical' ? e.clientY : e.clientX
      dragStartScroll = orient === 'vertical' ? viewportEl.current.scrollTop : viewportEl.current.scrollLeft
      if (typeof document !== 'undefined') document.body.style.userSelect = 'none'
      window.addEventListener('pointermove', onPointerMove)
      window.addEventListener('pointerup', stopDrag)
      window.addEventListener('pointercancel', stopDrag)
    }

    function handleWheel(ev: WheelEvent) {
      const e = rawEvent<WheelEvent>(ev)
      const orient = ctx.props.orientation ?? 'vertical'
      if (orient === 'horizontal' && ctx.props.wheelHorizontal && viewportEl.current) {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault()
          viewportEl.current.scrollLeft += e.deltaY
          syncMetrics()
        }
      }
    }

    function onTrackClick(ev: MouseEvent) {
      const e = rawEvent<MouseEvent>(ev)
      const target = (ev as { target?: EventTarget | null }).target ?? e.target
      const currentTarget = ((ev as { currentTarget?: HTMLElement | null }).currentTarget ??
        e.currentTarget) as HTMLElement | null
      if (!currentTarget || target !== currentTarget) return
      const el = viewportEl.current
      if (!el || !hasOverflow.peek()) return
      const rect = currentTarget.getBoundingClientRect()
      const orient = ctx.props.orientation ?? 'vertical'
      const curThumbSize = thumbSize.peek()
      if (orient === 'vertical') {
        const clickY = e.clientY - rect.top
        const ratio = Math.max(
          0,
          Math.min(1, (clickY - curThumbSize / 2) / Math.max(1, rect.height - curThumbSize)),
        )
        el.scrollTo({ top: ratio * (el.scrollHeight - el.clientHeight), behavior: 'smooth' })
      } else {
        const clickX = e.clientX - rect.left
        const ratio = Math.max(
          0,
          Math.min(1, (clickX - curThumbSize / 2) / Math.max(1, rect.width - curThumbSize)),
        )
        el.scrollTo({ left: ratio * (el.scrollWidth - el.clientWidth), behavior: 'smooth' })
      }
    }

    ctx.onMount(() => {
      ctx.props.onReady?.(handle)
      const el = viewportEl.current
      if (!el) {
        return () => {
          ctx.props.onReady?.(null)
        }
      }
      syncMetrics()

      let observedChild: Element | null = null
      let ro: ResizeObserver | null = null
      const observeFirstChild = () => {
        if (!ro) return
        const nextChild = el.firstElementChild
        if (nextChild === observedChild) return
        if (observedChild) ro.unobserve(observedChild)
        observedChild = nextChild
        if (observedChild) ro.observe(observedChild)
      }

      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(syncMetrics)
        ro.observe(el)
        observeFirstChild()
      }

      let mo: MutationObserver | null = null
      if (typeof MutationObserver !== 'undefined') {
        mo = new MutationObserver(() => {
          observeFirstChild()
          if (typeof requestAnimationFrame === 'function') requestAnimationFrame(syncMetrics)
          else syncMetrics()
        })
        mo.observe(el, { childList: true, subtree: true })
      }

      return () => {
        ctx.props.onReady?.(null)
        stopDrag()
        ro?.disconnect()
        mo?.disconnect()
      }
    })

    return () => {
      const orient = ctx.props.orientation ?? 'vertical'
      const rootStyle: VlStyle = {
        ...(ctx.props.maxHeight ? { maxHeight: ctx.props.maxHeight } : {}),
        ...(ctx.props.style ?? {}),
      }
      const activeTrack = isHoverTrack.value || isDragging.value

      return (
        <div
          class={cx('vl-csa-root', `csa-${orient}`, ctx.props.className)}
          style={Object.keys(rootStyle).length > 0 ? rootStyle : undefined}
          data-no-drawer-gesture={orient === 'horizontal' ? '' : undefined}
        >
          <div
            ref={viewportEl}
            class={cx('vl-csa-viewport csa-viewport vl-scroll-viewport', `csa-vp-${orient}`)}
            style={ctx.props.padding ? { padding: ctx.props.padding } : undefined}
            onScroll={() => {
              syncMetrics()
              if (viewportEl.current) ctx.emit('scroll', viewportEl.current)
            }}
            onWheel={handleWheel}
          >
            {ctx.slot('default')}
          </div>

          {hasOverflow.value ? (
            <div
              class={cx('vl-csa-track vl-scroll-track', `csa-track-${orient}`, activeTrack && 'active')}
              onPointerEnter={(ev: PointerEvent) => {
                if (rawEvent<PointerEvent>(ev).pointerType !== 'touch') isHoverTrack.value = true
              }}
              onPointerLeave={() => {
                isHoverTrack.value = false
              }}
              onClick={onTrackClick}
            >
              <div
                class={cx('vl-csa-thumb vl-scroll-thumb', `csa-thumb-${orient}`)}
                style={
                  orient === 'vertical'
                    ? { height: `${thumbSize.value}px`, transform: `translateY(${thumbOffset.value}px)` }
                    : { width: `${thumbSize.value}px`, transform: `translateX(${thumbOffset.value}px)` }
                }
                onPointerDown={onThumbPointerDown}
              >
                <span
                  class={cx('vl-csa-thumb-bar', `csa-bar-${orient}`, activeTrack && 'active')}
                />
              </div>
            </div>
          ) : null}
        </div>
      )
    }
  },
})
