import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlButton, VlIconButton, VlKbd } from '../primitives'
import { useBackHandler } from '../../hooks/useBackNavigation'
import { useToast } from '../../hooks/useToast'
import { useDockStyle, vlConcentricFloatingTopRadius, type VlDockStyle } from './vlDockSheetMetrics'

// ─── VlDialog ────────────────────────────────────────────────────────
export interface VlDialogProps {
  open: boolean
  onClose?: () => void
  title?: string
  footer?: ReactNode
  children: ReactNode
  className?: string
}

export function VlDialog({ open, onClose, title, footer, children, className = '' }: VlDialogProps) {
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
      <div role="dialog" aria-modal="true" aria-label={title} className={`vl-dialog ${className}`.trim()}>
        {title && (
          <div className="vl-panel-header">
            <strong style={{ fontSize: 15 }}>{title}</strong>
            {onClose && <VlIconButton icon="close" size="sm" onClick={onClose} aria-label="Close" />}
          </div>
        )}
        <div style={{ padding: 16, flex: 1 }}>{children}</div>
        {footer && (
          <div style={{ padding: '12px 16px', borderTop: '1px solid var(--divider-hairline)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── VlSheet ─────────────────────────────────────────────────────────
export interface VlSheetProps {
  open: boolean
  onClose?: () => void
  title?: string
  children: ReactNode
  className?: string
}

export function VlSheet({ open, onClose, title, children, className = '' }: VlSheetProps) {
  useBackHandler(open, () => {
    onClose?.()
    return true
  }, 40)

  if (!open) return null
  return (
    <div
      className="vl-sheet-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div role="dialog" aria-modal="true" aria-label={title} className={`vl-sheet ${className}`.trim()}>
        <div style={{ width: 36, height: 4, borderRadius: 2, background: 'var(--accent-primary)', margin: '0 auto 12px' }} />
        {title && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <strong style={{ fontSize: 15 }}>{title}</strong>
            {onClose && <VlIconButton icon="close" size="sm" onClick={onClose} aria-label="Close" />}
          </div>
        )}
        {children}
      </div>
    </div>
  )
}

// ─── VlDockSheet ─────────────────────────────────────────────────────
export type DockSheetDetent = 'docked' | 'half' | 'full'

export interface DockSheetMorphState {
  detent: DockSheetDetent
  progress: number
}

export interface VlDockSheetProps {
  detent?: DockSheetDetent
  onDetentChange?: (detent: DockSheetDetent) => void
  dockStyle?: VlDockStyle
  header?: ReactNode
  dock?: ReactNode
  children?: ReactNode
  className?: string
}

export function VlDockSheet({
  detent = 'docked',
  onDetentChange,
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

  useBackHandler(expanded, () => {
    onDetentChange?.('docked')
    return true
  }, 35)

  return (
    <div
      className={className}
      data-detent={detent}
      style={{
        position: 'fixed',
        left: mode === 'floating' ? 12 : 0,
        right: mode === 'floating' ? 12 : 0,
        bottom: mode === 'floating' ? 'calc(12px + var(--vl-safe-bottom, 0px))' : 0,
        zIndex: 120,
        background: 'var(--bg-elevated)',
        border: '1px solid var(--divider-hairline)',
        borderTopLeftRadius: expanded ? topRadius : mode === 'floating' ? 28 : 0,
        borderTopRightRadius: expanded ? topRadius : mode === 'floating' ? 28 : 0,
        borderBottomLeftRadius: mode === 'floating' ? 28 : 0,
        borderBottomRightRadius: mode === 'floating' ? 28 : 0,
        overflow: 'hidden',
      }}
    >
      <div
        onClick={() => onDetentChange?.(expanded ? 'docked' : 'half')}
        style={{ padding: '8px 16px 6px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 6 }}
      >
        <div style={{ width: 34, height: 3.5, borderRadius: 2, background: 'var(--accent-primary)', margin: '0 auto' }} />
        {header}
      </div>
      {expanded && children && (
        <div style={{ padding: '0 16px 16px', maxHeight: detent === 'full' ? '72dvh' : '44dvh', overflowY: 'auto' }}>
          {children}
        </div>
      )}
      {!expanded && dock}
    </div>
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
  onClose?: () => void
  trailing?: ReactNode
  sourceRect?: VlSourceRect | null
  children: ReactNode
  className?: string
}

export function VlPushPage({
  open,
  title,
  onClose,
  trailing,
  children,
  className = '',
}: VlPushPageProps) {
  useBackHandler(open, () => {
    onClose?.()
    return true
  }, 45)

  if (!open) return null
  return (
    <div
      className={className}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 850,
        background: 'var(--bg-base)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <header className="vl-panel-header" style={{ minHeight: 52 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {onClose && <VlIconButton icon="chevron-left" variant="neutral" size="md" onClick={onClose} aria-label="Back" />}
          {title && <strong style={{ fontSize: 16 }}>{title}</strong>}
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
  danger?: boolean
  disabled?: boolean
}

export function VlDropdown({
  trigger,
  items,
  onSelect,
  className = '',
}: {
  trigger: ReactNode
  items: DropdownItem[]
  onSelect?: (id: string) => void
  className?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className={className} style={{ position: 'relative', display: 'inline-block' }}>
      <span onClick={() => setOpen((v) => !v)}>{trigger}</span>
      {open && (
        <div role="menu" className="vl-select-menu" style={{ minWidth: 160 }}>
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
  open: controlledOpen,
  onOpenChange,
  className = '',
}: {
  trigger: ReactNode
  content: ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
  className?: string
}) {
  const [innerOpen, setInnerOpen] = useState(false)
  const isOpen = controlledOpen ?? innerOpen
  const setOpen = (next: boolean) => {
    setInnerOpen(next)
    onOpenChange?.(next)
  }
  return (
    <div className={className} style={{ position: 'relative', display: 'inline-block' }}>
      <span onClick={() => setOpen(!isOpen)}>{trigger}</span>
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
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
  return (
    <div
      onContextMenu={(e) => {
        e.preventDefault()
        setPos({ x: e.clientX, y: e.clientY })
      }}
      onClick={() => pos && setPos(null)}
    >
      {children}
      {pos && (
        <div
          role="menu"
          className="vl-select-menu"
          style={{ position: 'fixed', top: pos.y, left: pos.x, right: 'auto', minWidth: 160, zIndex: 920 } as CSSProperties}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              className="vl-select-option"
              onClick={() => {
                onSelect?.(item.id)
                setPos(null)
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── VlCommandPalette ────────────────────────────────────────────────
export interface CommandPaletteItem {
  id: string
  label: string
  category?: string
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
}

export function VlCommandPalette({
  open,
  onClose,
  items,
  onSelect,
  placeholder = 'Search commands...',
}: VlCommandPaletteProps) {
  const [query, setQuery] = useState('')
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.category?.toLowerCase().includes(q) ||
        i.keywords?.some((k) => k.toLowerCase().includes(q)),
    )
  }, [items, query])

  useBackHandler(open, () => {
    onClose?.()
    return true
  }, 60)

  if (!open) return null
  return (
    <div
      className="vl-overlay-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div role="dialog" aria-modal="true" className="vl-dialog">
        <div style={{ padding: 10, borderBottom: '1px solid var(--divider-hairline)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <VlIcon name="search" size={16} style={{ color: 'var(--text-muted)' }} />
          <input
            autoFocus
            value={query}
            placeholder={placeholder}
            className="vl-input"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose?.()
              if (e.key === 'Enter' && filtered[0]) {
                onSelect?.(filtered[0])
                onClose?.()
              }
            }}
          />
          <VlKbd>ESC</VlKbd>
        </div>
        <div style={{ maxHeight: 320, overflowY: 'auto' }}>
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              className="vl-select-option"
              onClick={() => {
                onSelect?.(item)
                onClose?.()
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
      </div>
    </div>
  )
}
