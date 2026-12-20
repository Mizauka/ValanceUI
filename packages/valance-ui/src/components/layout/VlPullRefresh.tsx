import { defineVlComponent, VlProp } from '../../kernel/component'
import { signal } from '../../kernel/signal'
import { cx, domRef, rawEvent, vl } from '../../kernel/vnode'
import { getVlMessages } from '../../stores/localeStore'
import type { M3ShapeName } from '../../styles/m3Shapes'
import { VlIcon } from '../icons/VlIcon'
import { VlShape } from '../primitives'

const PULL_STAGE_SHAPES: M3ShapeName[] = ['circle', 'cookie-4', 'clover-4', 'sunny', 'flower']

export interface VlPullRefreshProps {
  refreshing?: boolean
  threshold?: number
  maxPull?: number
  tone?: 'primary' | 'secondary'
  pullLabel?: string
  releaseLabel?: string
  refreshingLabel?: string
  disabled?: boolean
  onRefresh?: () => void
  children?: any
  className?: string
}

export interface VlPullRefreshHandle {
  triggerRefresh: () => void
}

export const VlPullRefresh = defineVlComponent<VlPullRefreshProps, VlPullRefreshHandle>({
  name: 'VlPullRefresh',
  props: {
    refreshing: false,
    threshold: 72,
    maxPull: 118,
    tone: VlProp.def<'primary' | 'secondary'>('primary'),
    pullLabel: VlProp.optional<string>(),
    releaseLabel: VlProp.optional<string>(),
    refreshingLabel: VlProp.optional<string>(),
    disabled: false,
    className: '',
  },
  emits: ['refresh'],
  setup(ctx) {
    const bodyEl = domRef<HTMLDivElement>()
    const pulling = signal(false)
    const pullDistance = signal(0)

    let startX = 0
    let startY = 0
    let activePointer = -1
    let touchTracking = false
    let touchLockedVertical = false

    function isAtTop(): boolean {
      const el = bodyEl.current
      if (!el) return true
      const scrollable = el.querySelector<HTMLElement>('.vl-scroll-viewport') ?? el
      return scrollable.scrollTop <= 1
    }

    function applyPullDelta(dy: number) {
      if (dy <= 0) {
        pullDistance.value = 0
        return
      }
      const maxPull = ctx.props.maxPull ?? 118
      const damped = maxPull * (1 - Math.exp(-dy / (maxPull * 1.1)))
      pullDistance.value = Math.min(maxPull, damped)
    }

    function finishPull() {
      const threshold = ctx.props.threshold ?? 72
      const shouldTrigger = pullDistance.peek() >= threshold
      pulling.value = false
      pullDistance.value = 0
      if (shouldTrigger) ctx.emit('refresh')
    }

    function onWindowMove(e: PointerEvent) {
      if (!pulling.peek() || e.pointerId !== activePointer) return
      const dy = e.clientY - startY
      if (dy <= 0) {
        pullDistance.value = 0
        return
      }
      if (e.cancelable && dy > 6) e.preventDefault()
      applyPullDelta(dy)
    }

    function cleanupWindowPull() {
      if (typeof window === 'undefined') return
      window.removeEventListener('pointermove', onWindowMove)
      window.removeEventListener('pointerup', onWindowUp)
      window.removeEventListener('pointercancel', onWindowUp)
    }

    function onWindowUp(e: PointerEvent) {
      if (!pulling.peek() || e.pointerId !== activePointer) return
      cleanupWindowPull()
      activePointer = -1
      finishPull()
    }

    ctx.onCleanup(cleanupWindowPull)

    function onPointerDown(ev: PointerEvent) {
      const e = rawEvent<PointerEvent>(ev)
      if (e.pointerType === 'touch') return
      if (ctx.props.disabled || ctx.props.refreshing || e.button !== 0 || !isAtTop()) return
      pulling.value = true
      activePointer = e.pointerId
      startX = e.clientX
      startY = e.clientY
      if (typeof window !== 'undefined') {
        window.addEventListener('pointermove', onWindowMove, { passive: false })
        window.addEventListener('pointerup', onWindowUp)
        window.addEventListener('pointercancel', onWindowUp)
      }
    }

    function onTouchStart(ev: TouchEvent) {
      const e = rawEvent<TouchEvent>(ev)
      if (ctx.props.disabled || ctx.props.refreshing || e.touches.length !== 1 || !isAtTop()) return
      const t = e.touches[0]!
      touchTracking = true
      touchLockedVertical = false
      startX = t.clientX
      startY = t.clientY
    }

    function onTouchMove(ev: TouchEvent) {
      const e = rawEvent<TouchEvent>(ev)
      if (!touchTracking || e.touches.length !== 1) return
      const t = e.touches[0]!
      const dx = t.clientX - startX
      const dy = t.clientY - startY

      if (!touchLockedVertical) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
        if (dy > 0 && Math.abs(dy) >= Math.abs(dx) && isAtTop()) {
          touchLockedVertical = true
          pulling.value = true
        } else {
          touchTracking = false
          return
        }
      }

      if (touchLockedVertical) {
        if (dy <= 0) {
          pullDistance.value = 0
          return
        }
        if (e.cancelable) e.preventDefault()
        e.stopPropagation()
        applyPullDelta(dy)
      }
    }

    function onTouchEnd() {
      if (!touchTracking) return
      touchTracking = false
      const wasLocked = touchLockedVertical
      touchLockedVertical = false
      if (wasLocked) finishPull()
    }

    function triggerRefresh() {
      if (ctx.props.disabled || ctx.props.refreshing) return
      ctx.emit('refresh')
    }

    ctx.expose({ triggerRefresh })

    return () => {
      const messages = getVlMessages()
      const refreshing = Boolean(ctx.props.refreshing)
      const threshold = Math.max(1, ctx.props.threshold ?? 72)
      const dist = pullDistance.value
      const isPulling = pulling.value
      const tone = ctx.props.tone ?? 'primary'

      const pullProgress = refreshing ? 1 : Math.max(0, Math.min(1, dist / threshold))
      const currentHeaderHeight = refreshing ? 54 : Math.round(dist)
      const readyToRelease = !refreshing && dist >= threshold

      const statusText = refreshing
        ? (ctx.props.refreshingLabel ?? messages.pullRefresh.refreshingLabel)
        : readyToRelease
          ? (ctx.props.releaseLabel ?? messages.pullRefresh.releaseLabel)
          : (ctx.props.pullLabel ?? messages.pullRefresh.pullLabel)

      const scaled = pullProgress * (PULL_STAGE_SHAPES.length - 1)
      const idx = Math.min(PULL_STAGE_SHAPES.length - 2, Math.floor(scaled))
      const morphFrom = PULL_STAGE_SHAPES[idx] ?? 'circle'
      const morphTo = PULL_STAGE_SHAPES[idx + 1] ?? 'flower'
      const morphT = Math.max(0, Math.min(1, scaled - idx))

      return (
        <div
          class={cx(
            'vl-pull-refresh shape-rect',
            `t-${tone}`,
            isPulling && 'pulling',
            refreshing && 'refreshing',
            ctx.props.className,
          )}
          onPointerDown={onPointerDown}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          onTouchCancel={onTouchEnd}
        >
          <div
            class={cx(
              'vl-pull-indicator-zone',
              (currentHeaderHeight > 4 || refreshing) && 'visible',
              isPulling && 'dragging',
            )}
            style={{ height: `${currentHeaderHeight}px` }}
          >
            <div class={cx('vl-pull-pill shape-pill', (readyToRelease || refreshing) && 'ready')}>
              {refreshing ? (
                <VlShape
                  autoMorph={['clover-4', 'sunny', 'cookie-7', 'flower', 'soft-burst']}
                  cycleInterval={680}
                  morphDuration={480}
                  tone={tone}
                  variant="solid"
                  size={28}
                  className="vl-pull-spin"
                >
                  <VlIcon name="refresh" size={13} />
                </VlShape>
              ) : (
                <VlShape
                  shape={morphFrom}
                  morphTo={morphTo}
                  morphProgress={morphT}
                  spinDeg={Math.round(pullProgress * 180)}
                  tone={tone}
                  variant={readyToRelease ? 'solid' : 'soft'}
                  size={28}
                >
                  <VlIcon name="arrow-down" size={12} />
                </VlShape>
              )}
              <span class="vl-pull-text">{statusText}</span>
            </div>
          </div>

          <div ref={bodyEl} class="vl-pull-body">
            {ctx.slot('default', {
              pulling: isPulling,
              progress: pullProgress,
              triggerRefresh,
              'trigger-refresh': triggerRefresh,
            })}
          </div>
        </div>
      )
    }
  },
})
