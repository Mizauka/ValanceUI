import '../../styles/overlays.css'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlButton, VlIconButton, VlMotionOverlay } from '../primitives'
import { useBackHandler } from '../../hooks/useBackNavigation'
import { useLocale } from '../../hooks/useLocale'
import { useToast, type ToastMessage } from '../../hooks/useToast'
import { useFocusMemory } from '../../styles/motion'
import type { VlSourceRect } from './VlPushPage'

export {
  VlDockSheet,
  type DockSheetDetent,
  type DockSheetMorphState,
  type VlDockSheetProps,
} from './VlDockSheet'
export { VlSheet, type VlSheetProps } from './VlSheet'
export {
  VlCommandPalette,
  type CommandPaletteItem,
  type VlCommandPaletteProps,
} from './VlCommandPalette'
export {
  VlPushPage,
  VlPushPageDelayedContent,
  type VlSourceRect,
  type VlPushPageProps,
} from './VlPushPage'

// ─── VlDialog ────────────────────────────────────────────────────────
export interface VlDialogProps {
  open: boolean
  onClose?: () => void
  onOpenChange?: (open: boolean) => void
  title: string
  description?: string
  tone?: 'primary' | 'secondary' | 'danger' | 'default'
  width?: string
  contained?: boolean
  closeOnBackdrop?: boolean
  showCloseButton?: boolean
  sourceRect?: VlSourceRect | null
  backProgress?: number
  footer?: ReactNode
  children?: ReactNode
  className?: string
}

export function VlDialog({
  open,
  onClose,
  onOpenChange,
  title,
  description,
  tone = 'primary',
  width = '440px',
  contained = false,
  closeOnBackdrop = true,
  showCloseButton = true,
  sourceRect = null,
  backProgress = 0,
  footer,
  children,
  className = '',
}: VlDialogProps) {
  const { messages } = useLocale()
  const focusMem = useFocusMemory()
  const isClient = typeof window !== 'undefined'
  const resolvedTone = tone === 'default' ? 'primary' : tone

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
    300,
  )

  const prevOpenRef = useRef(open)
  useEffect(() => {
    if (open && !prevOpenRef.current) focusMem.capture()
    else if (!open && prevOpenRef.current) focusMem.restore()
    prevOpenRef.current = open
  }, [open, focusMem])

  useEffect(() => {
    if (!isClient) return
    const onKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) close()
    }
    window.addEventListener('keydown', onKeydown)
    return () => window.removeEventListener('keydown', onKeydown)
  }, [isClient, open, close])

  if (!open) return null

  const cardStyle: CSSProperties = {
    width: `min(100%, ${width})`,
  }
  if (backProgress > 0.001) {
    const p = Math.max(0, Math.min(1, backProgress))
    cardStyle.transform = `scale(${(1 - 0.08 * p).toFixed(4)})`
    cardStyle.opacity = Number((1 - 0.25 * p).toFixed(3))
  }

  const content = (
    <div
      className={`vl-dialog-overlay shape-rect${contained ? ' contained' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget && closeOnBackdrop) close()
      }}
    >
      <section
        className={`vl-dialog-card shape-rect t-${resolvedTone}${sourceRect ? ' from-source' : ''} ${className}`.trim()}
        style={cardStyle}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <VlMotionOverlay className="vl-dialog-inner">
          <div className="vl-dialog-top-bar shape-rect" />

          <header className="vl-dialog-head">
            <div className="vl-dialog-titles">
              <h3 className="vl-dialog-title">{title}</h3>
              {description && <p className="vl-dialog-desc">{description}</p>}
            </div>
            {showCloseButton && (
              <VlIconButton
                icon="close"
                size="sm"
                morphOnHover
                title={messages.common.close}
                aria-label={messages.common.close}
                className="vl-dialog-close"
                onClick={close}
              />
            )}
          </header>

          {children !== undefined && children !== null && (
            <div className="vl-dialog-body">{children}</div>
          )}

          {footer && <footer className="vl-dialog-foot">{footer}</footer>}
        </VlMotionOverlay>
      </section>
    </div>
  )

  if (!contained && isClient && typeof document !== 'undefined') {
    return createPortal(content, document.body)
  }
  return content
}

// ─── VlToast ─────────────────────────────────────────────────────────
export function VlToast({
  toast,
  position = 'bottom',
  contained = false,
  bottomOffset,
}: {
  toast?: ToastMessage | null
  position?: 'bottom' | 'top'
  contained?: boolean
  bottomOffset?: string
} = {}) {
  const store = useToast()
  const activeToast = toast !== undefined ? toast : store.toast
  if (!activeToast) return null

  const resolvedBottom = activeToast.bottomOffset ?? bottomOffset

  const handleDismiss = () => {
    if (toast === undefined) store.dismiss()
  }

  const handleAction = (e: ReactMouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    const cb = activeToast.onAction
    handleDismiss()
    cb?.()
  }

  return (
    <div
      className={`vl-toast shape-pill t-${activeToast.tone} pos-${position}${contained ? ' contained' : ''}`}
      style={position === 'bottom' && resolvedBottom ? { bottom: resolvedBottom } : undefined}
      role="status"
      onClick={handleDismiss}
    >
      <span className="vl-toast-dot shape-circle" aria-hidden="true" />
      <span className="vl-toast-text">{activeToast.text}</span>
      {activeToast.actionLabel && (
        <button type="button" className="vl-toast-action shape-pill" onClick={handleAction}>
          {activeToast.actionLabel}
        </button>
      )}
    </div>
  )
}

// ─── VlTooltip ───────────────────────────────────────────────────────
export function VlTooltip({
  text,
  content,
  placement = 'top',
  shape = 'pill',
  children,
}: {
  text?: string
  /** Alias for `text` */
  content?: string
  placement?: 'top' | 'bottom' | 'left' | 'right'
  shape?: 'pill' | 'rect'
  children: ReactNode
}) {
  const [visible, setVisible] = useState(false)
  const resolvedText = text ?? content ?? ''

  return (
    <span
      className="vl-tooltip-host"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && resolvedText && (
        <span
          role="tooltip"
          className={`vl-tooltip-bubble place-${placement} ${shape === 'pill' ? 'shape-pill' : 'shape-rect'}`}
        >
          {resolvedText}
        </span>
      )}
    </span>
  )
}

// ─── VlDropdown ──────────────────────────────────────────────────────
export interface DropdownItem {
  id: string
  label: string
  icon?: IconName
  shortcut?: string
  danger?: boolean
  divider?: boolean
  disabled?: boolean
}

export function VlDropdown({
  trigger,
  items,
  align = 'left',
  onSelect,
  className = '',
}: {
  trigger: ReactNode | ((open: boolean) => ReactNode)
  items: DropdownItem[]
  align?: 'left' | 'right'
  onSelect?: (id: string, item: DropdownItem) => void
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [hoverPillStyle, setHoverPillStyle] = useState<CSSProperties | null>(null)
  const focusMem = useFocusMemory()

  const closeMenu = useCallback(() => {
    setOpen(false)
    setHoverPillStyle(null)
    focusMem.restore()
  }, [focusMem])

  useBackHandler(
    open,
    () => {
      closeMenu()
      return true
    },
    55,
  )

  useEffect(() => {
    if (!open) return
    const onDocClick = (e: MouseEvent) => {
      if (hostRef.current && !hostRef.current.contains(e.target as Node)) closeMenu()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu()
    }
    document.addEventListener('click', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('click', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, closeMenu])

  const onItemHover = (idx: number) => {
    const el = itemRefs.current[idx]
    if (!el) {
      setHoverPillStyle(null)
      return
    }
    setHoverPillStyle({
      transform: `translate3d(0, ${el.offsetTop}px, 0)`,
      height: `${el.offsetHeight}px`,
    })
  }

  const toggle = () => {
    if (open) {
      closeMenu()
    } else {
      focusMem.capture()
      setHoverPillStyle(null)
      setOpen(true)
    }
  }

  return (
    <div ref={hostRef} className={`vl-dropdown-host ${className}`.trim()}>
      <div className="vl-dropdown-trigger" onClick={toggle}>
        {typeof trigger === 'function' ? trigger(open) : trigger}
      </div>

      {open && (
        <div className={`vl-dropdown-menu shape-rect align-${align}`} role="menu">
          {hoverPillStyle && (
            <span
              className="vl-dropdown-hover-pill shape-pill"
              style={hoverPillStyle}
              aria-hidden="true"
            />
          )}
          {items.map((item, idx) =>
            item.divider ? (
              <div key={item.id} className="vl-dropdown-divider" role="separator" />
            ) : (
              <button
                key={item.id}
                ref={(el) => {
                  itemRefs.current[idx] = el
                }}
                type="button"
                role="menuitem"
                className={`vl-dropdown-item shape-pill${item.danger ? ' danger' : ''}${item.disabled ? ' disabled' : ''}`}
                style={
                  idx < 8 ? ({ ['--vl-dd-delay' as string]: `${idx * 18}ms` } as CSSProperties) : undefined
                }
                disabled={item.disabled}
                onMouseEnter={() => !item.disabled && onItemHover(idx)}
                onClick={() => {
                  if (item.disabled) return
                  onSelect?.(item.id, item)
                  closeMenu()
                }}
              >
                {item.icon && <VlIcon name={item.icon} size={13} />}
                <span className="vl-dropdown-label">{item.label}</span>
                {item.shortcut && <span className="vl-dropdown-shortcut">{item.shortcut}</span>}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  )
}

// ─── VlPopover ───────────────────────────────────────────────────────
export function VlPopover({
  title,
  placement = 'bottom-start',
  triggerMode = 'click',
  width = '260px',
  closable = false,
  open: controlledOpen,
  onOpenChange,
  trigger,
  content,
  children,
  className = '',
}: {
  title?: string
  placement?: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end'
  triggerMode?: 'click' | 'hover'
  width?: string
  closable?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  trigger: ReactNode | ((open: boolean) => ReactNode)
  content?: ReactNode | ((close: () => void) => ReactNode)
  children?: ReactNode | ((close: () => void) => ReactNode)
  className?: string
}) {
  const { messages } = useLocale()
  const focusMem = useFocusMemory()
  const [internalOpen, setInternalOpen] = useState(false)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen

  const setOpen = useCallback(
    (next: boolean) => {
      if (controlledOpen === undefined) setInternalOpen(next)
      onOpenChange?.(next)
    },
    [controlledOpen, onOpenChange],
  )

  const prevOpenRef = useRef(isOpen)
  useEffect(() => {
    if (triggerMode === 'click') {
      if (isOpen && !prevOpenRef.current) focusMem.capture()
      else if (!isOpen && prevOpenRef.current) focusMem.restore()
    }
    prevOpenRef.current = isOpen
  }, [isOpen, triggerMode, focusMem])

  useEffect(() => {
    if (!isOpen) return
    const onDocDown = (e: MouseEvent) => {
      if (hostRef.current && !hostRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDocDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [isOpen, setOpen])

  useEffect(
    () => () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
    },
    [],
  )

  const bodySource = content ?? children
  const closeFn = () => setOpen(false)

  return (
    <div
      ref={hostRef}
      className={`vl-popover-host ${className}`.trim()}
      onMouseEnter={() => {
        if (triggerMode !== 'hover') return
        if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
        setOpen(true)
      }}
      onMouseLeave={() => {
        if (triggerMode !== 'hover') return
        if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
        hoverTimerRef.current = setTimeout(() => setOpen(false), 140)
      }}
    >
      <div
        className="vl-popover-trigger"
        onClick={() => triggerMode === 'click' && setOpen(!isOpen)}
      >
        {typeof trigger === 'function' ? trigger(isOpen) : trigger}
      </div>

      {isOpen && (
        <div
          className={`vl-popover-panel shape-rect pos-${placement}`}
          style={{ width }}
          role="dialog"
        >
          {(title || closable) && (
            <div className="vl-popover-head">
              <span className="vl-popover-title">{title}</span>
              {closable && (
                <button
                  type="button"
                  className="vl-popover-close shape-circle"
                  aria-label={messages.common.close}
                  onClick={closeFn}
                >
                  <VlIcon name="close" size={10} />
                </button>
              )}
            </div>
          )}
          <div className="vl-popover-body">
            {typeof bodySource === 'function' ? bodySource(closeFn) : bodySource}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── VlPopconfirm ────────────────────────────────────────────────────
export function VlPopconfirm({
  title,
  description,
  confirmText,
  confirmLabel,
  cancelText,
  cancelLabel,
  tone = 'danger',
  align = 'left',
  onConfirm,
  onCancel,
  children,
  className = '',
}: {
  title: string
  description?: string
  confirmText?: string
  confirmLabel?: string
  cancelText?: string
  cancelLabel?: string
  tone?: 'danger' | 'warning' | 'primary'
  align?: 'left' | 'right'
  onConfirm?: () => void
  onCancel?: () => void
  children: ReactNode
  className?: string
}) {
  const { messages } = useLocale()
  const focusMem = useFocusMemory()
  const [open, setOpen] = useState(false)
  const hostRef = useRef<HTMLDivElement | null>(null)

  const prevOpenRef = useRef(open)
  useEffect(() => {
    if (open && !prevOpenRef.current) focusMem.capture()
    else if (!open && prevOpenRef.current) focusMem.restore()
    prevOpenRef.current = open
  }, [open, focusMem])

  useEffect(() => {
    if (!open) return
    const onDocClick = (e: MouseEvent) => {
      if (hostRef.current && !hostRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [open])

  return (
    <div ref={hostRef} className={`vl-popconfirm-host ${className}`.trim()}>
      <div className="vl-popconfirm-trigger" onClick={() => setOpen((v) => !v)}>
        {children}
      </div>

      {open && (
        <div className={`vl-popconfirm-box shape-rect t-${tone} align-${align}`} role="alertdialog">
          <div className="vl-popconfirm-top">
            <VlIcon name="warning" size={15} className="vl-popconfirm-icon" />
            <div className="vl-popconfirm-copy">
              <strong className="vl-popconfirm-title">{title}</strong>
              {description && <p className="vl-popconfirm-desc">{description}</p>}
            </div>
          </div>

          <div className="vl-popconfirm-actions">
            <VlButton
              size="xs"
              variant="neutral"
              shape="morph"
              className="vl-pc-btn cancel"
              onClick={() => {
                setOpen(false)
                onCancel?.()
              }}
            >
              {cancelText ?? cancelLabel ?? messages.common.cancel}
            </VlButton>
            <VlButton
              size="xs"
              variant={tone === 'primary' ? 'primary' : 'danger'}
              shape="morph"
              className="vl-pc-btn confirm"
              onClick={() => {
                setOpen(false)
                onConfirm?.()
              }}
            >
              {confirmText ?? confirmLabel ?? messages.common.confirm}
            </VlButton>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── VlContextMenu ───────────────────────────────────────────────────
export function VlContextMenu({
  items,
  disabled = false,
  onSelect,
  children,
  className = '',
}: {
  items: DropdownItem[]
  disabled?: boolean
  onSelect?: (id: string, item: DropdownItem) => void
  children: ReactNode
  className?: string
}) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const isClient = typeof window !== 'undefined'

  useEffect(() => {
    if (!pos) return
    const onDocDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setPos(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPos(null)
    }
    document.addEventListener('mousedown', onDocDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [pos])

  const menu = pos && (
    <div
      ref={menuRef}
      role="menu"
      className="vl-ctx-menu shape-rect"
      style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
    >
      {items.map((item) =>
        item.divider ? (
          <div key={item.id} className="vl-ctx-divider" />
        ) : (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            className={`vl-ctx-item shape-rect${item.danger ? ' danger' : ''}${item.disabled ? ' disabled' : ''}`}
            disabled={item.disabled}
            onClick={() => {
              if (item.disabled) return
              onSelect?.(item.id, item)
              setPos(null)
            }}
          >
            {item.icon && <VlIcon name={item.icon} size={13} />}
            <span className="vl-ctx-label">{item.label}</span>
            {item.shortcut && <span className="vl-ctx-shortcut">{item.shortcut}</span>}
          </button>
        ),
      )}
    </div>
  )

  return (
    <div
      className={`vl-ctx-trigger ${className}`.trim()}
      onContextMenu={(e) => {
        if (disabled || !isClient) return
        e.preventDefault()
        const vw = window.innerWidth || 1024
        const vh = window.innerHeight || 768
        setPos({
          x: Math.max(8, Math.min(e.clientX, vw - 208)),
          y: Math.max(8, Math.min(e.clientY, vh - 220)),
        })
      }}
    >
      {children}
      {menu && (isClient && typeof document !== 'undefined' ? createPortal(menu, document.body) : menu)}
    </div>
  )
}
