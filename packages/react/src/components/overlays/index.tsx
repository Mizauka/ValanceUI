import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlButton, VlIconButton, VlKbd } from '../primitives'
import { useBackHandler } from '../../hooks/useBackNavigation'
import { useToast } from '../../hooks/useToast'
import { vlRubberBand } from '../../styles/vlSpring'
import { useDockStyle, vlConcentricFloatingTopRadius, type VlDockStyle } from './vlDockSheetMetrics'

// ─── VlDialog ────────────────────────────────────────────────────────
export interface VlDialogProps {
  open: boolean
  onClose?: () => void
  title?: string
  subtitle?: string
  width?: number | string
  footer?: ReactNode
  children: ReactNode
  className?: string
}

export function VlDialog({
  open,
  onClose,
  title,
  subtitle,
  width,
  footer,
  children,
  className = '',
}: VlDialogProps) {
  useBackHandler(open, () => {
    onClose?.()
    return true
  }, 50)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div
      className="vl-overlay-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`vl-dialog ${className}`.trim()}
        style={width ? { width } : undefined}
      >
        {(title || onClose) && (
          <div className="vl-panel-header">
            <div>
              {title && <strong style={{ fontSize: 15 }}>{title}</strong>}
              {subtitle && (
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{subtitle}</div>
              )}
            </div>
            {onClose && <VlIconButton icon="close" size="sm" onClick={onClose} aria-label="Close" />}
          </div>
        )}
        <div style={{ padding: 16, flex: 1, overflowY: 'auto' }}>{children}</div>
        {footer && (
          <div
            style={{
              padding: '12px 16px',
              borderTop: '1px solid var(--divider-hairline)',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 8,
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── VlSheet (Swipe-to-Dismiss Bottom/Right Sheet) ───────────────────
export interface VlSheetProps {
  open: boolean
  onClose?: () => void
  title?: string
  placement?: 'bottom' | 'right'
  footer?: ReactNode
  children: ReactNode
  className?: string
}

export function VlSheet({
  open,
  onClose,
  title,
  placement = 'bottom',
  footer,
  children,
  className = '',
}: VlSheetProps) {
  const [dragOffset, setDragOffset] = useState(0)
  const [dragging, setDragging] = useState(false)
  const dragRef = useRef<{ pointerId: number; start: number; last: number; lastT: number; v: number } | null>(null)

  useBackHandler(open, () => {
    onClose?.()
    return true
  }, 40)

  useEffect(() => {
    if (!open) {
      setDragOffset(0)
      setDragging(false)
      return
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const onHandleDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const coord = placement === 'bottom' ? e.clientY : e.clientX
    dragRef.current = { pointerId: e.pointerId, start: coord, last: coord, lastT: performance.now(), v: 0 }
    setDragging(true)
  }

  const onHandleMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    const coord = placement === 'bottom' ? e.clientY : e.clientX
    const now = performance.now()
    const dt = Math.max(1, now - d.lastT)
    d.v = ((coord - d.last) / dt) * 1000
    d.last = coord
    d.lastT = now
    const raw = coord - d.start
    setDragOffset(raw < 0 ? vlRubberBand(raw, 28, 0.45) : raw)
  }

  const onHandleUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    dragRef.current = null
    setDragging(false)
    if (dragOffset > 90 || d.v > 480) {
      setDragOffset(0)
      onClose?.()
    } else {
      setDragOffset(0)
    }
  }

  const backdropAlpha = Math.max(0.08, 0.36 * (1 - Math.max(0, dragOffset) / 360))
  const sheetTransform =
    placement === 'bottom'
      ? `translate3d(0, ${dragOffset.toFixed(1)}px, 0)`
      : `translate3d(${dragOffset.toFixed(1)}px, 0, 0)`

  return (
    <div
      className={`vl-sheet-backdrop is-${placement}`}
      role="presentation"
      style={{ background: `rgba(15, 20, 22, ${backdropAlpha.toFixed(3)})` }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`vl-sheet is-${placement}${dragging ? ' is-dragging' : ''} ${className}`.trim()}
        style={{
          transform: dragOffset !== 0 ? sheetTransform : undefined,
          transition: dragging ? 'none' : 'transform 260ms var(--ease-decel)',
        }}
      >
        <div
          className="vl-sheet-handle-zone"
          onPointerDown={onHandleDown}
          onPointerMove={onHandleMove}
          onPointerUp={onHandleUp}
          onPointerCancel={onHandleUp}
        >
          <span className={`vl-sheet-handle${dragging ? ' is-active' : ''}`} />
        </div>
        {title && (
          <div className="vl-sheet-header">
            <strong style={{ fontSize: 15 }}>{title}</strong>
            {onClose && <VlIconButton icon="close" size="sm" variant="neutral" onClick={onClose} aria-label="Close" />}
          </div>
        )}
        <div className="vl-sheet-body">{children}</div>
        {footer && <div className="vl-sheet-footer">{footer}</div>}
      </div>
    </div>
  )
}

// ─── VlDockSheet (3-Detent Draggable Sheet + Integrated Dock) ────────
export type DockSheetDetent = 'docked' | 'half' | 'full'

export interface DockSheetMorphState {
  detent: DockSheetDetent
  progress: number
}

export interface VlDockSheetProps {
  detent?: DockSheetDetent
  onDetentChange?: (detent: DockSheetDetent) => void
  onMorphChange?: (state: DockSheetMorphState) => void
  dockStyle?: VlDockStyle
  header?: ReactNode
  dock?: ReactNode
  children?: ReactNode
  className?: string
}

export function VlDockSheet({
  detent = 'docked',
  onDetentChange,
  onMorphChange,
  dockStyle,
  header,
  dock,
  children,
  className = '',
}: VlDockSheetProps) {
  const inherited = useDockStyle('floating')
  const mode = dockStyle ?? inherited
  const expanded = detent !== 'docked'
  const topRadius = mode === 'floating' ? vlConcentricFloatingTopRadius() : 0

  const [dragging, setDragging] = useState(false)
  const [dragDy, setDragDy] = useState(0)
  const dragRef = useRef<{
    pointerId: number
    startY: number
    lastY: number
    lastT: number
    vy: number
    moved: boolean
  } | null>(null)

  useBackHandler(expanded, () => {
    onDetentChange?.('docked')
    return true
  }, 35)

  useEffect(() => {
    const progress = detent === 'full' ? 1 : detent === 'half' ? 0.5 : 0
    onMorphChange?.({ detent, progress })
  }, [detent, onMorphChange])

  const onHeaderPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    dragRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      lastY: e.clientY,
      lastT: performance.now(),
      vy: 0,
      moved: false,
    }
    setDragging(true)
    setDragDy(0)
  }

  const onHeaderPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    const dy = e.clientY - d.startY
    if (Math.abs(dy) > 4) d.moved = true
    const now = performance.now()
    const dt = Math.max(1, now - d.lastT)
    d.vy = ((e.clientY - d.lastY) / dt) * 1000
    d.lastY = e.clientY
    d.lastT = now
    setDragDy(vlRubberBand(dy, 120, 0.65))
  }

  const onHeaderPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    dragRef.current = null
    setDragging(false)
    const finalDy = dragDy
    setDragDy(0)

    if (!d.moved) {
      onDetentChange?.(detent === 'docked' ? 'half' : detent === 'half' ? 'full' : 'docked')
      return
    }

    // Flick up -> expand; flick down -> collapse
    if (d.vy < -320 || finalDy < -44) {
      onDetentChange?.(detent === 'docked' ? 'half' : 'full')
    } else if (d.vy > 320 || finalDy > 44) {
      onDetentChange?.(detent === 'full' ? 'half' : 'docked')
    }
  }

  return (
    <>
      {expanded && (
        <div
          className="vl-docksheet-backdrop"
          aria-hidden="true"
          onClick={() => onDetentChange?.('docked')}
        />
      )}
      <div
        className={`vl-docksheet is-${mode}${expanded ? ' is-expanded' : ''}${dragging ? ' is-dragging' : ''} ${className}`.trim()}
        data-detent={detent}
        style={{
          left: mode === 'floating' ? 12 : 0,
          right: mode === 'floating' ? 12 : 0,
          bottom: mode === 'floating' ? 'calc(12px + var(--vl-safe-bottom, 0px))' : 0,
          borderTopLeftRadius: expanded ? topRadius : mode === 'floating' ? 28 : 0,
          borderTopRightRadius: expanded ? topRadius : mode === 'floating' ? 28 : 0,
          borderBottomLeftRadius: mode === 'floating' ? 28 : 0,
          borderBottomRightRadius: mode === 'floating' ? 28 : 0,
          transform: dragDy !== 0 ? `translate3d(0, ${dragDy.toFixed(1)}px, 0)` : undefined,
          transition: dragging
            ? 'none'
            : 'transform 260ms var(--ease-decel), border-radius 240ms var(--ease-decel)',
        }}
      >
        <div
          className="vl-docksheet-header"
          onPointerDown={onHeaderPointerDown}
          onPointerMove={onHeaderPointerMove}
          onPointerUp={onHeaderPointerUp}
          onPointerCancel={onHeaderPointerUp}
        >
          <span className={`vl-sheet-handle${dragging ? ' is-active' : ''}`} />
          {header}
        </div>
        {expanded && children && (
          <div
            className="vl-docksheet-body"
            style={{ maxHeight: detent === 'full' ? '74dvh' : '44dvh' }}
          >
            {children}
          </div>
        )}
        {!expanded && dock && <div className="vl-docksheet-dock-slot">{dock}</div>}
      </div>
    </>
  )
}

// ─── VlPushPage & VlPushPageDelayedContent ───────────────────────────
export interface VlSourceRect {
  x: number
  y: number
  width: number
  height: number
}

export interface VlPushPageProps {
  open: boolean
  title?: string
  subtitle?: string
  onClose?: () => void
  trailing?: ReactNode
  sourceRect?: VlSourceRect | null
  noDivider?: boolean
  children: ReactNode
  className?: string
}

export function VlPushPage({
  open,
  title,
  subtitle,
  onClose,
  trailing,
  noDivider = false,
  children,
  className = '',
}: VlPushPageProps) {
  const [edgeDragX, setEdgeDragX] = useState(0)
  const dragRef = useRef<{ pointerId: number; startX: number; active: boolean } | null>(null)

  useBackHandler(open, () => {
    onClose?.()
    return true
  }, 45)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className={`vl-push-page ${className}`.trim()}
      style={{
        transform: edgeDragX > 0 ? `translate3d(${edgeDragX}px, 0, 0)` : undefined,
        transition: edgeDragX > 0 ? 'none' : 'transform 240ms var(--ease-decel)',
      }}
      onPointerDown={(e) => {
        if (e.clientX <= 24) {
          dragRef.current = { pointerId: e.pointerId, startX: e.clientX, active: true }
        }
      }}
      onPointerMove={(e) => {
        const d = dragRef.current
        if (!d || !d.active || d.pointerId !== e.pointerId) return
        const dx = Math.max(0, e.clientX - d.startX)
        setEdgeDragX(dx)
      }}
      onPointerUp={(e) => {
        const d = dragRef.current
        if (!d || d.pointerId !== e.pointerId) return
        dragRef.current = null
        if (edgeDragX > 96) {
          setEdgeDragX(0)
          onClose?.()
        } else {
          setEdgeDragX(0)
        }
      }}
    >
      <header
        className="vl-panel-header"
        style={{
          minHeight: 54,
          borderBottom: noDivider ? 'none' : undefined,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          {onClose && (
            <VlIconButton
              icon="chevron-left"
              variant="neutral"
              shape="circle"
              size="md"
              onClick={onClose}
              aria-label="Back"
            />
          )}
          <div style={{ minWidth: 0 }}>
            {title && <strong style={{ fontSize: 16, display: 'block' }}>{title}</strong>}
            {subtitle && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{subtitle}</span>}
          </div>
        </div>
        {trailing}
      </header>
      <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>{children}</div>
    </div>
  )
}

export function VlPushPageDelayedContent({
  delayMs = 0,
  children,
}: {
  delayMs?: number
  children: ReactNode
}) {
  const [ready, setReady] = useState(delayMs <= 0)
  useEffect(() => {
    if (delayMs <= 0) {
      setReady(true)
      return
    }
    const id = setTimeout(() => setReady(true), delayMs)
    return () => clearTimeout(id)
  }, [delayMs])
  return ready ? <>{children}</> : null
}

// ─── VlToast ─────────────────────────────────────────────────────────
export function VlToast({ className = '' }: { className?: string }) {
  const { toast, dismiss } = useToast()
  if (!toast) return null
  return (
    <div
      role="status"
      aria-live="polite"
      className={`vl-toast ${className}`.trim()}
      style={{ bottom: toast.bottomOffset ?? '24px' }}
    >
      <span>{toast.text}</span>
      {toast.actionLabel && (
        <VlButton
          size="sm"
          variant="primary-soft"
          shape="pill"
          onClick={() => {
            toast.onAction?.()
            dismiss()
          }}
        >
          {toast.actionLabel}
        </VlButton>
      )}
      <VlIconButton icon="close" size="sm" onClick={dismiss} aria-label="Dismiss" />
    </div>
  )
}

// ─── VlTooltip ───────────────────────────────────────────────────────
export function VlTooltip({
  content,
  children,
  className = '',
}: {
  content: string
  children: ReactNode
  className?: string
}) {
  const [visible, setVisible] = useState(false)
  return (
    <span
      className={className}
      style={{ position: 'relative', display: 'inline-flex' }}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && content && (
        <span
          role="tooltip"
          style={{
            position: 'absolute',
            bottom: 'calc(100% + 6px)',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '4px 8px',
            background: 'var(--text-primary)',
            color: 'var(--bg-base)',
            fontSize: 11.5,
            whiteSpace: 'nowrap',
            zIndex: 100,
            pointerEvents: 'none',
          }}
        >
          {content}
        </span>
      )}
    </span>
  )
}

// ─── VlDropdown, VlPopover, VlPopconfirm, VlContextMenu ──────────────
export interface DropdownItem {
  id: string
  label: string
  icon?: IconName
  shortcut?: string
  danger?: boolean
  disabled?: boolean
}

export function VlDropdown({
  trigger,
  items,
  align = 'left',
  onSelect,
  className = '',
}: {
  trigger: ReactNode
  items: DropdownItem[]
  align?: 'left' | 'right'
  onSelect?: (id: string) => void
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const hostRef = useRef<HTMLDivElement | null>(null)

  useBackHandler(open, () => {
    setOpen(false)
    return true
  }, 55)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (hostRef.current && !hostRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={hostRef} className={className} style={{ position: 'relative', display: 'inline-block' }}>
      <span onClick={() => setOpen((v) => !v)}>{trigger}</span>
      {open && (
        <div
          role="menu"
          className="vl-select-menu"
          style={{
            minWidth: 170,
            left: align === 'left' ? 0 : 'auto',
            right: align === 'right' ? 0 : 'auto',
          }}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              className="vl-select-option"
              style={{ color: item.danger ? 'var(--accent-danger-text)' : undefined }}
              onClick={() => {
                onSelect?.(item.id)
                setOpen(false)
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                {item.icon && <VlIcon name={item.icon} size={14} />}
                <span>{item.label}</span>
              </span>
              {item.shortcut && <VlKbd>{item.shortcut}</VlKbd>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function VlPopover({
  trigger,
  content,
  align = 'left',
  open: controlledOpen,
  onOpenChange,
  className = '',
}: {
  trigger: ReactNode
  content: ReactNode
  align?: 'left' | 'right'
  open?: boolean
  onOpenChange?: (open: boolean) => void
  className?: string
}) {
  const [innerOpen, setInnerOpen] = useState(false)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const isOpen = controlledOpen ?? innerOpen
  const setOpen = (next: boolean) => {
    setInnerOpen(next)
    onOpenChange?.(next)
  }

  useEffect(() => {
    if (!isOpen) return
    const onDown = (e: MouseEvent) => {
      if (hostRef.current && !hostRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [isOpen]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={hostRef} className={className} style={{ position: 'relative', display: 'inline-block' }}>
      <span onClick={() => setOpen(!isOpen)}>{trigger}</span>
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: align === 'left' ? 0 : 'auto',
            right: align === 'right' ? 0 : 'auto',
            zIndex: 80,
            padding: 12,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--divider-strong)',
          }}
        >
          {content}
        </div>
      )}
    </div>
  )
}

export function VlPopconfirm({
  title,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  children,
}: {
  title: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm?: () => void
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <VlPopover
      open={open}
      onOpenChange={setOpen}
      trigger={children}
      content={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 180 }}>
          <div style={{ fontSize: 13, fontWeight: 600 }}>{title}</div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
            <VlButton size="sm" variant="outline" onClick={() => setOpen(false)}>
              {cancelLabel}
            </VlButton>
            <VlButton
              size="sm"
              variant="danger"
              onClick={() => {
                onConfirm?.()
                setOpen(false)
              }}
            >
              {confirmLabel}
            </VlButton>
          </div>
        </div>
      }
    />
  )
}

export function VlContextMenu({
  items,
  onSelect,
  children,
}: {
  items: DropdownItem[]
  onSelect?: (id: string) => void
  children: ReactNode
}) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)

  useEffect(() => {
    if (!pos) return
    const close = () => setPos(null)
    window.addEventListener('pointerdown', close)
    return () => window.removeEventListener('pointerdown', close)
  }, [pos])

  return (
    <div
      onContextMenu={(e) => {
        e.preventDefault()
        setPos({ x: e.clientX, y: e.clientY })
      }}
    >
      {children}
      {pos && (
        <div
          role="menu"
          className="vl-select-menu"
          style={
            {
              position: 'fixed',
              top: pos.y,
              left: pos.x,
              right: 'auto',
              minWidth: 165,
              zIndex: 920,
            } as CSSProperties
          }
          onPointerDown={(e) => e.stopPropagation()}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              className="vl-select-option"
              style={{ color: item.danger ? 'var(--accent-danger-text)' : undefined }}
              onClick={() => {
                onSelect?.(item.id)
                setPos(null)
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                {item.icon && <VlIcon name={item.icon} size={14} />}
                <span>{item.label}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── VlCommandPalette (Grouped + Full Keyboard Nav) ──────────────────
export interface CommandPaletteItem {
  id: string
  label: string
  subtitle?: string
  excerpt?: string
  category?: string
  badge?: string
  icon?: IconName
  shortcut?: string
  keywords?: string[]
}

export interface VlCommandPaletteProps {
  open: boolean
  onClose?: () => void
  items: CommandPaletteItem[]
  onSelect?: (item: CommandPaletteItem) => void
  placeholder?: string
  emptyText?: string
}

export function VlCommandPalette({
  open,
  onClose,
  items,
  onSelect,
  placeholder = 'Search commands...',
  emptyText = 'No matching commands',
}: VlCommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [activeIdx, setActiveIdx] = useState(0)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.subtitle?.toLowerCase().includes(q) ||
        i.category?.toLowerCase().includes(q) ||
        i.excerpt?.toLowerCase().includes(q) ||
        i.keywords?.some((k) => k.toLowerCase().includes(q)),
    )
  }, [items, query])

  useEffect(() => {
    if (!open) {
      setQuery('')
      setActiveIdx(0)
    }
  }, [open])

  useEffect(() => {
    setActiveIdx(0)
  }, [query])

  useBackHandler(open, () => {
    onClose?.()
    return true
  }, 60)

  if (!open) return null

  const grouped: Array<{ category: string; entries: Array<{ item: CommandPaletteItem; flatIdx: number }> }> = []
  const byCat = new Map<string, Array<{ item: CommandPaletteItem; flatIdx: number }>>()
  filtered.forEach((item, flatIdx) => {
    const cat = item.category ?? ''
    if (!byCat.has(cat)) {
      const arr: Array<{ item: CommandPaletteItem; flatIdx: number }> = []
      byCat.set(cat, arr)
      grouped.push({ category: cat, entries: arr })
    }
    byCat.get(cat)!.push({ item, flatIdx })
  })

  return (
    <div
      className="vl-overlay-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div role="dialog" aria-modal="true" className="vl-dialog vl-cmd-dialog">
        <div className="vl-cmd-head">
          <VlIcon name="search" size={16} style={{ color: 'var(--text-muted)' }} />
          <input
            autoFocus
            value={query}
            placeholder={placeholder}
            className="vl-input"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault()
                onClose?.()
              } else if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActiveIdx((i) => Math.min(Math.max(0, filtered.length - 1), i + 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActiveIdx((i) => Math.max(0, i - 1))
              } else if (e.key === 'Enter' && filtered[activeIdx]) {
                e.preventDefault()
                onSelect?.(filtered[activeIdx]!)
                onClose?.()
              }
            }}
          />
          <VlKbd>ESC</VlKbd>
        </div>

        <div className="vl-cmd-list">
          {filtered.length === 0 ? (
            <div className="vl-select-empty">{emptyText}</div>
          ) : (
            grouped.map((grp) => (
              <div key={grp.category || '__default'}>
                {grp.category && <div className="vl-cmd-cat">{grp.category}</div>}
                {grp.entries.map(({ item, flatIdx }) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`vl-select-option${flatIdx === activeIdx ? ' is-highlight' : ''}`}
                    onMouseEnter={() => setActiveIdx(flatIdx)}
                    onClick={() => {
                      onSelect?.(item)
                      onClose?.()
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                      {item.icon && <VlIcon name={item.icon} size={14} />}
                      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                        <span style={{ fontWeight: 600 }}>{item.label}</span>
                        {(item.subtitle || item.excerpt) && (
                          <small className="vl-select-desc">{item.subtitle ?? item.excerpt}</small>
                        )}
                      </span>
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      {item.badge && <span className="vl-sidenav-badge">{item.badge}</span>}
                      {item.shortcut && <VlKbd>{item.shortcut}</VlKbd>}
                    </span>
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
