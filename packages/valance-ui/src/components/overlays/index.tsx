import { defineVlComponent, VlProp } from '../../kernel/component'
import { signal } from '../../kernel/signal'
import { cx, domRef, rawEvent, VlPortal, vl } from '../../kernel/vnode'
import { registerBackHandler } from '../../stores/backStackStore'
import { messagesSignal } from '../../stores/localeStore'
import {
  currentToastSignal,
  dismissToast,
  type ToastMessage,
} from '../../stores/toastStore'
import { VlFocusMemory } from '../../styles/motion'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlButton, VlIconButton, VlMotionOverlay } from '../primitives'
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
  type VlPushPageDelayedContentProps,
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
  footer?: any
  children?: any
  className?: string
}

export const VlDialog = defineVlComponent<VlDialogProps>({
  name: 'VlDialog',
  props: {
    open: false,
    title: '',
    description: VlProp.optional<string>(),
    tone: VlProp.def<'primary' | 'secondary' | 'danger' | 'default'>('primary'),
    width: '440px',
    contained: false,
    closeOnBackdrop: true,
    showCloseButton: true,
    sourceRect: VlProp.def<VlSourceRect | null>(null),
    backProgress: 0,
  },
  slots: ['footer'],
  emits: ['update:open', 'close'],
  setup(ctx) {
    const openModel = ctx.model<boolean>({
      prop: 'open',
      defaultValue: false,
    })

    const focusMem = new VlFocusMemory()

    function close() {
      openModel.set(false)
      ctx.emit('close')
    }

    let unregBack: (() => void) | null = null
    ctx.watch(
      () => Boolean(openModel.value && !ctx.props.contained),
      (active) => {
        if (active && !unregBack) {
          unregBack = registerBackHandler(() => {
            close()
            return true
          }, 300)
        } else if (!active && unregBack) {
          unregBack()
          unregBack = null
        }
      },
      { immediate: true },
    )

    let prevOpen = Boolean(openModel.value)
    ctx.watch(
      () => Boolean(openModel.value),
      (isOpen) => {
        if (isOpen && !prevOpen) focusMem.capture()
        else if (!isOpen && prevOpen) focusMem.restore()
        prevOpen = isOpen
      },
    )

    ctx.onMount(() => {
      const onKeydown = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && openModel.value) close()
      }
      if (typeof window !== 'undefined') {
        window.addEventListener('keydown', onKeydown)
      }
      return () => {
        unregBack?.()
        if (typeof window !== 'undefined') {
          window.removeEventListener('keydown', onKeydown)
        }
      }
    })

    return () => {
      if (!openModel.value) return null

      const {
        title,
        description,
        tone = 'primary',
        width = '440px',
        contained,
        closeOnBackdrop = true,
        showCloseButton = true,
        sourceRect,
        backProgress = 0,
      } = ctx.props
      const messages = messagesSignal.value
      const resolvedTone = tone === 'default' ? 'primary' : tone

      const cardStyle: Record<string, string | number | undefined> = {
        width: `min(100%, ${width})`,
      }
      if (backProgress > 0.001) {
        const p = Math.max(0, Math.min(1, backProgress))
        cardStyle.transform = `scale(${(1 - 0.08 * p).toFixed(4)})`
        cardStyle.opacity = Number((1 - 0.25 * p).toFixed(3))
      }

      return (
        <VlPortal target="body" disabled={Boolean(contained)}>
          <div
            class={cx('vl-dialog-overlay shape-rect', contained && 'contained')}
            onClick={(e) => {
              if (e.target === e.currentTarget && closeOnBackdrop) close()
            }}
          >
            <section
              class={cx(
                'vl-dialog-card shape-rect',
                `t-${resolvedTone}`,
                Boolean(sourceRect) && 'from-source',
              )}
              style={cardStyle}
              role="dialog"
              aria-modal="true"
              aria-label={title}
            >
              <VlMotionOverlay className="vl-dialog-inner">
                <div class="vl-dialog-top-bar shape-rect" />

                <header class="vl-dialog-head">
                  <div class="vl-dialog-titles">
                    <h3 class="vl-dialog-title">{title}</h3>
                    {description && <p class="vl-dialog-desc">{description}</p>}
                  </div>
                  {showCloseButton && (
                    <VlIconButton
                      icon="close"
                      size="sm"
                      morphOnHover
                      title={messages.common.close}
                      ariaLabel={messages.common.close}
                      className="vl-dialog-close"
                      onClick={close}
                    />
                  )}
                </header>

                {ctx.hasSlot('default') && <div class="vl-dialog-body">{ctx.slot('default')}</div>}

                {ctx.hasSlot('footer') && <footer class="vl-dialog-foot">{ctx.slot('footer')}</footer>}
              </VlMotionOverlay>
            </section>
          </div>
        </VlPortal>
      )
    }
  },
})

// ─── VlToast ─────────────────────────────────────────────────────────
export interface VlToastProps {
  toast?: ToastMessage | null
  position?: 'bottom' | 'top'
  contained?: boolean
  bottomOffset?: string
  className?: string
}

export const VlToast = defineVlComponent<VlToastProps>({
  name: 'VlToast',
  props: {
    toast: VlProp.optional<ToastMessage | null>(),
    position: VlProp.def<'bottom' | 'top'>('bottom'),
    contained: false,
    bottomOffset: VlProp.optional<string>(),
  },
  setup(ctx) {
    return () => {
      const hasCustomProp = 'toast' in ctx.rawProps && ctx.rawProps.toast !== undefined
      const activeToast = hasCustomProp ? ctx.props.toast : currentToastSignal.value
      if (!activeToast) return null

      const { position = 'bottom', contained, bottomOffset } = ctx.props
      const resolvedBottom = activeToast.bottomOffset ?? bottomOffset

      function handleDismiss() {
        if (!hasCustomProp) dismissToast()
      }

      return (
        <div
          class={cx(
            'vl-toast shape-pill',
            `t-${activeToast.tone}`,
            `pos-${position}`,
            contained && 'contained',
          )}
          style={position === 'bottom' && resolvedBottom ? { bottom: resolvedBottom } : undefined}
          role="status"
          onClick={handleDismiss}
        >
          <span class="vl-toast-dot shape-circle" aria-hidden="true" />
          <span class="vl-toast-text">{activeToast.text}</span>
          {activeToast.actionLabel && (
            <button
              type="button"
              class="vl-toast-action shape-pill"
              onClick={(e) => {
                e.stopPropagation()
                const cb = activeToast.onAction
                handleDismiss()
                cb?.()
              }}
            >
              {activeToast.actionLabel}
            </button>
          )}
        </div>
      )
    }
  },
})

// ─── VlTooltip ───────────────────────────────────────────────────────
export interface VlTooltipProps {
  text?: string
  content?: string
  placement?: 'top' | 'bottom' | 'left' | 'right'
  shape?: 'pill' | 'rect'
  children?: any
  className?: string
}

export const VlTooltip = defineVlComponent<VlTooltipProps>({
  name: 'VlTooltip',
  props: {
    text: VlProp.optional<string>(),
    content: VlProp.optional<string>(),
    placement: VlProp.def<'top' | 'bottom' | 'left' | 'right'>('top'),
    shape: VlProp.def<'pill' | 'rect'>('pill'),
  },
  setup(ctx) {
    const visible = signal(false)

    return () => {
      const { text, content, placement = 'top', shape = 'pill' } = ctx.props
      const resolvedText = text ?? content ?? ''
      return (
        <span
          class="vl-tooltip-host"
          onMouseEnter={() => {
            visible.value = true
          }}
          onMouseLeave={() => {
            visible.value = false
          }}
          onFocus={() => {
            visible.value = true
          }}
          onBlur={() => {
            visible.value = false
          }}
        >
          {ctx.slot('default')}
          {visible.value && resolvedText && (
            <span
              role="tooltip"
              class={cx(
                'vl-tooltip-bubble',
                `place-${placement}`,
                shape === 'pill' ? 'shape-pill' : 'shape-rect',
              )}
            >
              {resolvedText}
            </span>
          )}
        </span>
      )
    }
  },
})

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

export interface VlDropdownProps {
  trigger?: any
  items: DropdownItem[]
  align?: 'left' | 'right'
  onSelect?: ((id: string, item: DropdownItem) => void) | ((item: DropdownItem) => void)
  className?: string
}

export const VlDropdown = defineVlComponent<VlDropdownProps>({
  name: 'VlDropdown',
  props: {
    items: VlProp.def<DropdownItem[]>(() => []),
    align: VlProp.def<'left' | 'right'>('left'),
  },
  slots: ['trigger'],
  emits: ['select'],
  setup(ctx) {
    const open = signal(false)
    const hostRef = domRef<HTMLDivElement>()
    const itemEls: Array<HTMLButtonElement | null> = []
    const hoverPillStyle = signal<Record<string, string> | null>(null)
    const focusMem = new VlFocusMemory()

    function closeMenu() {
      open.value = false
      hoverPillStyle.value = null
      focusMem.restore()
    }

    let unregBack: (() => void) | null = null
    ctx.watch(
      () => open.value,
      (isOpen) => {
        if (isOpen && !unregBack) {
          unregBack = registerBackHandler(() => {
            closeMenu()
            return true
          }, 55)
        } else if (!isOpen && unregBack) {
          unregBack()
          unregBack = null
        }
      },
    )

    ctx.onMount(() => {
      const onDocClick = (e: MouseEvent) => {
        if (!open.peek()) return
        if (hostRef.current && !hostRef.current.contains(e.target as Node)) closeMenu()
      }
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && open.peek()) closeMenu()
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('click', onDocClick)
        document.addEventListener('keydown', onKey)
      }
      return () => {
        unregBack?.()
        if (typeof document !== 'undefined') {
          document.removeEventListener('click', onDocClick)
          document.removeEventListener('keydown', onKey)
        }
      }
    })

    function onItemHover(idx: number) {
      const el = itemEls[idx]
      if (!el) {
        hoverPillStyle.value = null
        return
      }
      hoverPillStyle.value = {
        transform: `translate3d(0, ${el.offsetTop}px, 0)`,
        height: `${el.offsetHeight}px`,
      }
    }

    return () => {
      const { items = [], align = 'left' } = ctx.props
      const isOpen = open.value
      const hp = hoverPillStyle.value
      itemEls.length = items.length

      return (
        <div ref={hostRef} class="vl-dropdown-host">
          <div
            class="vl-dropdown-trigger"
            onClick={() => {
              if (open.peek()) {
                closeMenu()
              } else {
                focusMem.capture()
                hoverPillStyle.value = null
                open.value = true
              }
            }}
          >
            {ctx.slot('trigger', { open: isOpen })}
          </div>

          {isOpen && (
            <div class={cx('vl-dropdown-menu shape-rect', `align-${align}`)} role="menu">
              {hp && (
                <span class="vl-dropdown-hover-pill shape-pill" style={hp} aria-hidden="true" />
              )}
              {items.map((item, idx) =>
                item.divider ? (
                  <div key={item.id} class="vl-dropdown-divider" role="separator" />
                ) : (
                  <button
                    key={item.id}
                    ref={(el: HTMLButtonElement | null) => {
                      itemEls[idx] = el
                    }}
                    type="button"
                    role="menuitem"
                    class={cx(
                      'vl-dropdown-item shape-pill',
                      item.danger && 'danger',
                      item.disabled && 'disabled',
                    )}
                    style={idx < 8 ? { '--vl-dd-delay': `${idx * 18}ms` } : undefined}
                    disabled={item.disabled}
                    onMouseEnter={() => !item.disabled && onItemHover(idx)}
                    onClick={() => {
                      if (item.disabled) return
                      ctx.emitCompat('select', {
                        vue: [item],
                        react: [item.id, item],
                      })
                      closeMenu()
                    }}
                  >
                    {item.icon && <VlIcon name={item.icon} size={13} />}
                    <span class="vl-dropdown-label">{item.label}</span>
                    {item.shortcut && <span class="vl-dropdown-shortcut">{item.shortcut}</span>}
                  </button>
                ),
              )}
            </div>
          )}
        </div>
      )
    }
  },
})

// ─── VlPopover ───────────────────────────────────────────────────────
export interface VlPopoverProps {
  title?: string
  placement?: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end'
  triggerMode?: 'click' | 'hover'
  width?: string
  closable?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  trigger?: any
  content?: any
  children?: any
  className?: string
}

export const VlPopover = defineVlComponent<VlPopoverProps>({
  name: 'VlPopover',
  props: {
    title: VlProp.optional<string>(),
    placement: VlProp.def<'bottom-start' | 'bottom-end' | 'top-start' | 'top-end'>('bottom-start'),
    triggerMode: VlProp.def<'click' | 'hover'>('click'),
    width: '260px',
    closable: false,
    open: VlProp.bool(),
  },
  slots: ['trigger', 'content'],
  emits: ['update:open'],
  setup(ctx) {
    const openModel = ctx.model<boolean>({
      prop: 'open',
      defaultValue: false,
    })

    const focusMem = new VlFocusMemory()
    const hostRef = domRef<HTMLDivElement>()
    let hoverTimer: ReturnType<typeof setTimeout> | null = null

    let prevOpen = Boolean(openModel.value)
    ctx.watch(
      () => Boolean(openModel.value),
      (isOpen) => {
        if ((ctx.props.triggerMode ?? 'click') === 'click') {
          if (isOpen && !prevOpen) focusMem.capture()
          else if (!isOpen && prevOpen) focusMem.restore()
        }
        prevOpen = isOpen
      },
    )

    ctx.onMount(() => {
      const onDocDown = (e: MouseEvent) => {
        if (!openModel.value) return
        if (hostRef.current && !hostRef.current.contains(e.target as Node)) {
          openModel.set(false)
        }
      }
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && openModel.value) openModel.set(false)
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('mousedown', onDocDown)
        document.addEventListener('keydown', onKey)
      }
      return () => {
        if (hoverTimer !== null) clearTimeout(hoverTimer)
        if (typeof document !== 'undefined') {
          document.removeEventListener('mousedown', onDocDown)
          document.removeEventListener('keydown', onKey)
        }
      }
    })

    const closeFn = () => openModel.set(false)

    return () => {
      const {
        title,
        placement = 'bottom-start',
        triggerMode = 'click',
        width = '260px',
        closable,
      } = ctx.props
      const messages = messagesSignal.value
      const isOpen = Boolean(openModel.value)

      return (
        <div
          ref={hostRef}
          class="vl-popover-host"
          onMouseEnter={() => {
            if (triggerMode !== 'hover') return
            if (hoverTimer !== null) clearTimeout(hoverTimer)
            openModel.set(true)
          }}
          onMouseLeave={() => {
            if (triggerMode !== 'hover') return
            if (hoverTimer !== null) clearTimeout(hoverTimer)
            hoverTimer = setTimeout(() => openModel.set(false), 140)
          }}
        >
          <div
            class="vl-popover-trigger"
            onClick={() => {
              if (triggerMode === 'click') openModel.set(!openModel.value)
            }}
          >
            {ctx.slot('trigger', { open: isOpen })}
          </div>

          {isOpen && (
            <div
              class={cx('vl-popover-panel shape-rect', `pos-${placement}`)}
              style={{ width }}
              role="dialog"
            >
              {(title || closable) && (
                <div class="vl-popover-head">
                  <span class="vl-popover-title">{title}</span>
                  {closable && (
                    <button
                      type="button"
                      class="vl-popover-close shape-circle"
                      aria-label={messages.common.close}
                      onClick={closeFn}
                    >
                      <VlIcon name="close" size={10} />
                    </button>
                  )}
                </div>
              )}
              <div class="vl-popover-body">
                {ctx.hasSlot('content')
                  ? ctx.slot('content', { close: closeFn })
                  : ctx.slot('default', { close: closeFn })}
              </div>
            </div>
          )}
        </div>
      )
    }
  },
})

// ─── VlPopconfirm ────────────────────────────────────────────────────
export interface VlPopconfirmProps {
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
  children?: any
  className?: string
}

export const VlPopconfirm = defineVlComponent<VlPopconfirmProps>({
  name: 'VlPopconfirm',
  props: {
    title: '',
    description: VlProp.optional<string>(),
    confirmText: VlProp.optional<string>(),
    confirmLabel: VlProp.optional<string>(),
    cancelText: VlProp.optional<string>(),
    cancelLabel: VlProp.optional<string>(),
    tone: VlProp.def<'danger' | 'warning' | 'primary'>('danger'),
    align: VlProp.def<'left' | 'right'>('left'),
  },
  emits: ['confirm', 'cancel'],
  setup(ctx) {
    const focusMem = new VlFocusMemory()
    const open = signal(false)
    const hostRef = domRef<HTMLDivElement>()

    let prevOpen = false
    ctx.watch(
      () => open.value,
      (isOpen) => {
        if (isOpen && !prevOpen) focusMem.capture()
        else if (!isOpen && prevOpen) focusMem.restore()
        prevOpen = isOpen
      },
    )

    ctx.onMount(() => {
      const onDocClick = (e: MouseEvent) => {
        if (!open.peek()) return
        if (hostRef.current && !hostRef.current.contains(e.target as Node)) open.value = false
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('mousedown', onDocClick)
      }
      return () => {
        if (typeof document !== 'undefined') {
          document.removeEventListener('mousedown', onDocClick)
        }
      }
    })

    return () => {
      const {
        title,
        description,
        confirmText,
        confirmLabel,
        cancelText,
        cancelLabel,
        tone = 'danger',
        align = 'left',
      } = ctx.props
      const messages = messagesSignal.value

      return (
        <div ref={hostRef} class="vl-popconfirm-host">
          <div
            class="vl-popconfirm-trigger"
            onClick={() => {
              open.value = !open.peek()
            }}
          >
            {ctx.slot('default')}
          </div>

          {open.value && (
            <div
              class={cx('vl-popconfirm-box shape-rect', `t-${tone}`, `align-${align}`)}
              role="alertdialog"
            >
              <div class="vl-popconfirm-top">
                <VlIcon name="warning" size={15} className="vl-popconfirm-icon" />
                <div class="vl-popconfirm-copy">
                  <strong class="vl-popconfirm-title">{title}</strong>
                  {description && <p class="vl-popconfirm-desc">{description}</p>}
                </div>
              </div>

              <div class="vl-popconfirm-actions">
                <VlButton
                  size="xs"
                  variant="neutral"
                  shape="morph"
                  className="vl-pc-btn cancel"
                  onClick={() => {
                    open.value = false
                    ctx.emit('cancel')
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
                    open.value = false
                    ctx.emit('confirm')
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
  },
})

// ─── VlContextMenu ───────────────────────────────────────────────────
export interface VlContextMenuProps {
  items: DropdownItem[]
  disabled?: boolean
  onSelect?: ((id: string, item: DropdownItem) => void) | ((item: DropdownItem) => void)
  children?: any
  className?: string
}

export const VlContextMenu = defineVlComponent<VlContextMenuProps>({
  name: 'VlContextMenu',
  props: {
    items: VlProp.def<DropdownItem[]>(() => []),
    disabled: false,
  },
  emits: ['select'],
  setup(ctx) {
    const pos = signal<{ x: number; y: number } | null>(null)
    const menuRef = domRef<HTMLDivElement>()

    ctx.onMount(() => {
      const onDocDown = (e: MouseEvent) => {
        if (!pos.peek()) return
        if (menuRef.current && !menuRef.current.contains(e.target as Node)) pos.value = null
      }
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && pos.peek()) pos.value = null
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('mousedown', onDocDown)
        document.addEventListener('keydown', onKey)
      }
      return () => {
        if (typeof document !== 'undefined') {
          document.removeEventListener('mousedown', onDocDown)
          document.removeEventListener('keydown', onKey)
        }
      }
    })

    return () => {
      const { items = [], disabled } = ctx.props
      const curPos = pos.value

      return (
        <div
          class="vl-ctx-trigger"
          onContextMenu={(ev) => {
            const e = rawEvent<MouseEvent>(ev)
            if (disabled || typeof window === 'undefined') return
            e.preventDefault()
            const vw = window.innerWidth || 1024
            const vh = window.innerHeight || 768
            pos.value = {
              x: Math.max(8, Math.min(e.clientX, vw - 208)),
              y: Math.max(8, Math.min(e.clientY, vh - 220)),
            }
          }}
        >
          {ctx.slot('default')}
          {curPos && (
            <VlPortal target="body">
              <div
                ref={menuRef}
                role="menu"
                class="vl-ctx-menu shape-rect"
                style={{ left: `${curPos.x}px`, top: `${curPos.y}px` }}
              >
                {items.map((item) =>
                  item.divider ? (
                    <div key={item.id} class="vl-ctx-divider" />
                  ) : (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      class={cx(
                        'vl-ctx-item shape-rect',
                        item.danger && 'danger',
                        item.disabled && 'disabled',
                      )}
                      disabled={item.disabled}
                      onClick={() => {
                        if (item.disabled) return
                        ctx.emitCompat('select', {
                          vue: [item],
                          react: [item.id, item],
                        })
                        pos.value = null
                      }}
                    >
                      {item.icon && <VlIcon name={item.icon} size={13} />}
                      <span class="vl-ctx-label">{item.label}</span>
                      {item.shortcut && <span class="vl-ctx-shortcut">{item.shortcut}</span>}
                    </button>
                  ),
                )}
              </div>
            </VlPortal>
          )}
        </div>
      )
    }
  },
})
