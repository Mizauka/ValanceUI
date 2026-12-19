import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { VlIconButton, VlMotionOverlay } from '../primitives'
import { VlCollapsibleMobileBar } from '../navigation'
import { VlScrollArea } from '../layout'
import { useExpandableHeader } from '../../hooks/useExpandableHeader'
import { useBackHandler } from '../../hooks/useBackNavigation'
import { useLocale } from '../../hooks/useLocale'
import { useFocusMemory } from '../../styles/motion'
import { VL_SPRINGS, VlSpring } from '../../styles/vlSpring'

export interface VlSourceRect {
  left: number
  top: number
  width: number
  height: number
}

export interface VlPushPageProps {
  open: boolean
  onClose?: () => void
  onOpenChange?: (open: boolean) => void
  onBackProgress?: (progress: number) => void
  title: string
  subtitle?: string
  showScrollDivider?: boolean
  scrollable?: boolean
  contained?: boolean
  backLabel?: string
  sourceRect?: VlSourceRect | null
  sharedTitle?: boolean
  edgeSwipeBack?: boolean
  backgroundColor?: string
  trailing?: ReactNode
  headerBottom?: ReactNode
  footer?: ReactNode
  children?: ReactNode
  className?: string
}

export function VlPushPage({
  open,
  onClose,
  onOpenChange,
  onBackProgress,
  title,
  subtitle,
  showScrollDivider = true,
  scrollable = true,
  contained = false,
  backLabel,
  sourceRect = null,
  edgeSwipeBack = true,
  backgroundColor,
  trailing,
  headerBottom,
  footer,
  children,
  className = '',
}: VlPushPageProps) {
  const { messages } = useLocale()
  const isClient = typeof window !== 'undefined'
  const headerCtrl = useExpandableHeader()
  const focusMem = useFocusMemory()

  const pageRef = useRef<HTMLDivElement | null>(null)
  const [swipeOffset, setSwipeOffset] = useState(0)
  const [swiping, setSwiping] = useState(false)
  const [backProgress, setBackProgress] = useState(0)

  const swipeSpringRef = useRef<VlSpring | null>(null)
  const swipingRef = useRef(false)
  const edgeStartXRef = useRef(0)
  const edgeStartYRef = useRef(0)
  const edgeStartTimeRef = useRef(0)
  const edgeLockedRef = useRef(false)

  const close = useCallback(() => {
    onOpenChange?.(false)
    onClose?.()
  }, [onClose, onOpenChange])

  useBackHandler(
    open && !contained,
    () => {
      close()
      return true
    },
    220,
  )

  useEffect(() => {
    const spring = new VlSpring(0, { rest: 0.5 })
    swipeSpringRef.current = spring
    const unsub = spring.subscribe((val) => {
      setSwipeOffset(val)
      const w = pageRef.current?.clientWidth || (isClient ? window.innerWidth : 390)
      const p = Math.max(0, Math.min(1, val / Math.max(1, w)))
      setBackProgress(p)
      onBackProgress?.(p)
    })
    return () => {
      unsub()
      spring.dispose()
      swipeSpringRef.current = null
    }
  }, [isClient, onBackProgress])

  const prevOpenRef = useRef(open)
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      focusMem.capture()
      swipeSpringRef.current?.jumpTo(0)
      headerCtrl.setExpanded(false)
    } else if (!open && prevOpenRef.current) {
      focusMem.restore()
    }
    prevOpenRef.current = open
  }, [open, focusMem, headerCtrl])

  useEffect(() => {
    if (!isClient) return
    const onKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) close()
    }
    window.addEventListener('keydown', onKeydown)
    return () => window.removeEventListener('keydown', onKeydown)
  }, [isClient, open, close])

  const edgeHandlersRef = useRef<{
    move: (e: PointerEvent) => void
    up: (e: PointerEvent) => void
  } | null>(null)

  const cleanupEdge = useCallback(() => {
    if (!isClient || !edgeHandlersRef.current) return
    window.removeEventListener('pointermove', edgeHandlersRef.current.move)
    window.removeEventListener('pointerup', edgeHandlersRef.current.up)
    window.removeEventListener('pointercancel', edgeHandlersRef.current.up)
  }, [isClient])

  edgeHandlersRef.current = {
    move: (e: PointerEvent) => {
      if (!swipingRef.current) return
      const dx = e.clientX - edgeStartXRef.current
      const dy = e.clientY - edgeStartYRef.current
      if (!edgeLockedRef.current) {
        if (Math.hypot(dx, dy) < 8) return
        if (Math.abs(dy) > Math.abs(dx) || dx < 0) {
          cleanupEdge()
          swipingRef.current = false
          setSwiping(false)
          return
        }
        edgeLockedRef.current = true
      }
      swipeSpringRef.current?.jumpTo(Math.max(0, dx))
    },
    up: (e: PointerEvent) => {
      cleanupEdge()
      if (!swipingRef.current) return
      swipingRef.current = false
      setSwiping(false)
      if (!edgeLockedRef.current) return
      const dx = Math.max(0, e.clientX - edgeStartXRef.current)
      const dt = Math.max(0.016, (Date.now() - edgeStartTimeRef.current) / 1000)
      const vx = dx / dt
      const w = pageRef.current?.clientWidth || (isClient ? window.innerWidth : 390)

      if (dx > w * 0.34 || vx > 480) {
        close()
        swipeSpringRef.current?.jumpTo(0)
      } else {
        swipeSpringRef.current?.springTo(0, VL_SPRINGS.sheet)
      }
    },
  }

  useEffect(() => cleanupEdge, [cleanupEdge])

  const onPagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    headerCtrl.onPointerDown(e)
    if (!edgeSwipeBack || !open || e.button !== 0) return
    const rect = pageRef.current?.getBoundingClientRect()
    const localX = rect ? e.clientX - rect.left : e.clientX
    if (localX > 28) return
    const target = e.target as HTMLElement | null
    if (target?.closest('[data-no-drawer-gesture]')) return

    swipingRef.current = true
    setSwiping(true)
    edgeLockedRef.current = false
    edgeStartXRef.current = e.clientX
    edgeStartYRef.current = e.clientY
    edgeStartTimeRef.current = Date.now()

    if (isClient && edgeHandlersRef.current) {
      window.addEventListener('pointermove', edgeHandlersRef.current.move, { passive: true })
      window.addEventListener('pointerup', edgeHandlersRef.current.up)
      window.addEventListener('pointercancel', edgeHandlersRef.current.up)
    }
  }

  if (!open) return null

  const pageDynamicStyle: CSSProperties = {}
  if (backgroundColor) pageDynamicStyle.backgroundColor = backgroundColor
  if (swipeOffset > 0.5) {
    pageDynamicStyle.transform = `translate3d(${swipeOffset.toFixed(1)}px, 0, 0)`
    pageDynamicStyle.boxShadow = `-12px 0 32px rgba(0, 0, 0, ${(0.22 * (1 - backProgress)).toFixed(3)})`
  }

  const content = (
    <div
      ref={pageRef}
      className={`vl-push-page vl-motion-shadow shape-rect${contained ? ' contained' : ''}${swiping ? ' swiping' : ''}${sourceRect ? ' from-source' : ''} ${className}`.trim()}
      style={pageDynamicStyle}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onPointerDown={onPagePointerDown}
      onPointerMove={headerCtrl.onPointerMove}
      onPointerUp={headerCtrl.onPointerUp}
    >
      <VlMotionOverlay className="vl-push-page-inner">
        <VlCollapsibleMobileBar
          title={title}
          subtitle={subtitle}
          controller={headerCtrl}
          showScrollDivider={showScrollDivider}
          backgroundColor={backgroundColor}
          leading={
            <VlIconButton
              icon="arrow-left"
              size="md"
              circular
              tone="neutral"
              title={backLabel ?? messages.pushPage.backLabel}
              aria-label={backLabel ?? messages.pushPage.backLabel}
              className="vl-push-back-btn"
              onClick={close}
            />
          }
          trailing={trailing}
          bottom={headerBottom}
        />

        {scrollable ? (
          <VlScrollArea className="vl-push-scroll" onScroll={headerCtrl.onScroll}>
            <div className="vl-push-body">{children}</div>
          </VlScrollArea>
        ) : (
          <div className="vl-push-static-body">{children}</div>
        )}

        {footer && <footer className="vl-push-footer">{footer}</footer>}
      </VlMotionOverlay>
    </div>
  )

  if (!contained && isClient && typeof document !== 'undefined') {
    return createPortal(content, document.body)
  }
  return content
}

export function VlPushPageDelayedContent({
  ready = true,
  delayMs = 120,
  children,
}: {
  ready?: boolean
  delayMs?: number
  children?: ReactNode
}) {
  const [visible, setVisible] = useState(ready && delayMs <= 0)

  useEffect(() => {
    if (!ready) {
      setVisible(false)
      return
    }
    if (delayMs <= 0) {
      setVisible(true)
      return
    }
    const timer = setTimeout(() => setVisible(true), delayMs)
    return () => clearTimeout(timer)
  }, [ready, delayMs])

  if (!visible) return null
  return <div className="vl-push-delayed">{children}</div>
}
