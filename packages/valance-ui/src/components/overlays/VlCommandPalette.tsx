import { defineVlComponent, VlProp } from '../../kernel/component'
import { computed, signal } from '../../kernel/signal'
import { cx, domRef, VlPortal, vl } from '../../kernel/vnode'
import { registerBackHandler } from '../../stores/backStackStore'
import { messagesSignal, resolvedLocaleSignal } from '../../stores/localeStore'
import { VlFocusMemory } from '../../styles/motion'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { VlScrollArea } from '../layout/VlScrollArea'

export interface CommandPaletteItem {
  id: string
  label: string
  subtitle?: string
  excerpt?: string
  group?: string
  category?: string
  icon?: IconName
  shortcut?: string
  badge?: string
  keywords?: string[]
}

export interface VlCommandPaletteProps {
  open: boolean
  onClose?: () => void
  onOpenChange?: (open: boolean) => void
  items: CommandPaletteItem[]
  onSelect?: (item: CommandPaletteItem) => void
  placeholder?: string
  emptyText?: string
  allowRegex?: boolean
  enableHotkey?: boolean
  teleport?: boolean
  contained?: boolean
}

interface MatchedSegment {
  text: string
  hit: boolean
}

function splitMatch(source: string, needle: string, regexObj: RegExp | null): MatchedSegment[] {
  if (!source || (!needle && !regexObj)) return [{ text: source, hit: false }]
  const segs: MatchedSegment[] = []
  if (regexObj) {
    const r = new RegExp(
      regexObj.source,
      regexObj.flags.includes('g') ? regexObj.flags : `${regexObj.flags}g`,
    )
    let lastIdx = 0
    let guard = 0
    for (const m of source.matchAll(r)) {
      if (guard++ > 20 || !m[0]) break
      const start = m.index ?? 0
      if (start > lastIdx) segs.push({ text: source.slice(lastIdx, start), hit: false })
      segs.push({ text: m[0], hit: true })
      lastIdx = start + m[0].length
    }
    if (lastIdx < source.length) segs.push({ text: source.slice(lastIdx), hit: false })
    return segs.length ? segs : [{ text: source, hit: false }]
  }

  const lowerSrc = source.toLowerCase()
  const lowerQ = needle.toLowerCase()
  const idx = lowerSrc.indexOf(lowerQ)
  if (idx < 0) return [{ text: source, hit: false }]
  if (idx > 0) segs.push({ text: source.slice(0, idx), hit: false })
  segs.push({ text: source.slice(idx, idx + needle.length), hit: true })
  if (idx + needle.length < source.length) {
    segs.push({ text: source.slice(idx + needle.length), hit: false })
  }
  return segs
}

export const VlCommandPalette = defineVlComponent<VlCommandPaletteProps>({
  name: 'VlCommandPalette',
  props: {
    open: false,
    items: VlProp.def<CommandPaletteItem[]>(() => []),
    placeholder: VlProp.optional<string>(),
    emptyText: VlProp.optional<string>(),
    allowRegex: true,
    enableHotkey: false,
    teleport: true,
    contained: false,
  },
  emits: ['update:open', 'close', 'select'],
  setup(ctx) {
    const openModel = ctx.model<boolean>({
      prop: 'open',
      defaultValue: false,
    })

    const focusMem = new VlFocusMemory()
    const query = signal('')
    const useRegex = signal(false)
    const activeIndex = signal(0)
    const inputRef = domRef<HTMLInputElement>()

    const regexCompile = computed<{ regex: RegExp | null; error: string | null }>(() => {
      const q = query.value.trim()
      if (!useRegex.value || !q) return { regex: null, error: null }
      try {
        return { regex: new RegExp(q, 'i'), error: null }
      } catch (err) {
        return {
          regex: null,
          error:
            err instanceof Error ? err.message : messagesSignal.value.commandPalette.regexSyntaxError,
        }
      }
    })

    const filteredItems = computed(() => {
      const items = ctx.props.items ?? []
      const q = query.value.trim()
      if (!q) return items
      if (useRegex.value) {
        const rx = regexCompile.value.regex
        if (!rx) return []
        return items.filter((item) => {
          const hay = `${item.label} ${item.subtitle ?? ''} ${item.excerpt ?? ''} ${item.group ?? item.category ?? ''} ${(item.keywords ?? []).join(' ')}`
          return rx.test(hay)
        })
      }
      const lower = q.toLowerCase()
      return items.filter((item) => {
        const hay =
          `${item.label} ${item.subtitle ?? ''} ${item.excerpt ?? ''} ${item.group ?? item.category ?? ''} ${(item.keywords ?? []).join(' ')}`.toLowerCase()
        return hay.includes(lower)
      })
    })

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
          }, 290)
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
        if (isOpen) {
          if (!prevOpen) focusMem.capture()
          query.value = ''
          activeIndex.value = 0
          if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(() => inputRef.current?.focus())
          }
        } else if (prevOpen) {
          focusMem.restore()
        }
        prevOpen = isOpen
      },
    )

    ctx.watch(
      () => `${query.value}|${filteredItems.value.length}`,
      () => {
        activeIndex.value = 0
      },
    )

    ctx.onMount(() => {
      const onGlobalKey = (e: KeyboardEvent) => {
        if (!ctx.props.enableHotkey) return
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault()
          if (openModel.value) close()
          else openModel.set(true)
        }
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('keydown', onGlobalKey)
      }
      return () => {
        unregBack?.()
        if (typeof document !== 'undefined') {
          document.removeEventListener('keydown', onGlobalKey)
        }
      }
    })

    function choose(item: CommandPaletteItem) {
      ctx.emit('select', item)
      close()
    }

    return () => {
      if (!openModel.value) return null

      const { placeholder, emptyText, allowRegex = true, teleport = true, contained } = ctx.props
      const messages = messagesSignal.value
      const locale = resolvedLocaleSignal.value
      const q = query.value
      const trimmed = q.trim()
      const rxState = regexCompile.value
      const list = filteredItems.value
      const curIdx = activeIndex.value

      const defaultPlaceholder =
        locale === 'en' ? 'Search commands...' : messages.commandPalette.placeholder

      return (
        <VlPortal target="body" disabled={Boolean(!teleport || contained)}>
          <div
            class={cx('vl-cmd-backdrop', contained && 'contained')}
            role="presentation"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) close()
            }}
          >
            <div
              class="vl-cmd-box shape-rect"
              role="dialog"
              aria-label={messages.commandPalette.ariaLabel}
            >
              <div class="vl-cmd-search-bar">
                <VlIcon name="search" size={15} className="vl-cmd-lead" />
                <input
                  ref={inputRef}
                  value={q}
                  type="text"
                  class="vl-cmd-input"
                  placeholder={placeholder ?? defaultPlaceholder}
                  onInput={(e) => {
                    query.value = (e.target as HTMLInputElement).value
                  }}
                  onKeyDown={(e) => {
                    const fList = filteredItems.peek()
                    if (e.key === 'ArrowDown') {
                      e.preventDefault()
                      if (fList.length) {
                        activeIndex.value = (activeIndex.peek() + 1) % fList.length
                      }
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault()
                      if (fList.length) {
                        activeIndex.value =
                          (activeIndex.peek() - 1 + fList.length) % fList.length
                      }
                    } else if (e.key === 'Enter') {
                      e.preventDefault()
                      const target = fList[activeIndex.peek()]
                      if (target) choose(target)
                    } else if (e.key === 'Escape') {
                      e.preventDefault()
                      close()
                    }
                  }}
                />
                {allowRegex && (
                  <button
                    type="button"
                    class={cx('vl-cmd-mode shape-pill', useRegex.value && 'active')}
                    title={messages.commandPalette.toggleRegexTitle}
                    onClick={() => {
                      useRegex.value = !useRegex.peek()
                    }}
                  >
                    .*
                  </button>
                )}
                {q && (
                  <button
                    type="button"
                    class="vl-cmd-clear shape-circle"
                    aria-label={messages.common.clear}
                    onClick={() => {
                      query.value = ''
                    }}
                  >
                    <VlIcon name="close" size={10} />
                  </button>
                )}
              </div>

              {rxState.error && (
                <div class="vl-cmd-error">
                  {messages.commandPalette.regexErrorPrefix}
                  {rxState.error}
                </div>
              )}

              <VlScrollArea maxHeight="340px" className="vl-cmd-results">
                {list.length === 0 ? (
                  <div class="vl-cmd-empty">{emptyText ?? messages.commandPalette.emptyText}</div>
                ) : (
                  list.map((item, idx) => {
                    const groupName = item.group ?? item.category
                    const secondaryText = item.excerpt || item.subtitle
                    return (
                      <button
                        key={item.id}
                        type="button"
                        class={cx('vl-cmd-row shape-rect', idx === curIdx && 'active')}
                        onMouseEnter={() => {
                          activeIndex.value = idx
                        }}
                        onClick={() => choose(item)}
                      >
                        <span class="vl-cmd-bar shape-rect" />
                        {item.icon && <VlIcon name={item.icon} size={15} className="vl-cmd-icon" />}
                        <div class="vl-cmd-body">
                          <div class="vl-cmd-top">
                            <strong class="vl-cmd-label">
                              {splitMatch(item.label, trimmed, rxState.regex).map((seg, sIdx) =>
                                seg.hit ? (
                                  <mark key={sIdx} class="vl-cmd-mark shape-rect">
                                    {seg.text}
                                  </mark>
                                ) : (
                                  <span key={sIdx}>{seg.text}</span>
                                ),
                              )}
                            </strong>
                            {groupName && <span class="vl-cmd-group">{groupName}</span>}
                          </div>
                          {secondaryText && (
                            <p class="vl-cmd-excerpt">
                              {splitMatch(secondaryText, trimmed, rxState.regex).map((seg, sIdx) =>
                                seg.hit ? (
                                  <mark key={sIdx} class="vl-cmd-mark shape-rect">
                                    {seg.text}
                                  </mark>
                                ) : (
                                  <span key={sIdx}>{seg.text}</span>
                                ),
                              )}
                            </p>
                          )}
                        </div>
                        {item.badge && <span class="vl-cmd-badge shape-pill">{item.badge}</span>}
                        {item.shortcut && (
                          <span class="vl-cmd-shortcut shape-rect">{item.shortcut}</span>
                        )}
                      </button>
                    )
                  })
                )}
              </VlScrollArea>

              <div class="vl-cmd-foot">
                <span>{messages.commandPalette.navHint}</span>
                <span>{messages.commandPalette.selectHint}</span>
                <span>{messages.commandPalette.closeHint}</span>
              </div>
            </div>
          </div>
        </VlPortal>
      )
    }
  },
})
