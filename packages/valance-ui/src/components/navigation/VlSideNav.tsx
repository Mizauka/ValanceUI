import { createNavScrubController } from '../../controllers/navScrubController'
import { defineVlComponent, VlProp } from '../../kernel/component'
import { computed, signal } from '../../kernel/signal'
import { cx, domRef, vl } from '../../kernel/vnode'
import { messagesSignal } from '../../stores/localeStore'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'

export interface SideNavItem {
  id: string
  label: string
  icon?: IconName
  badge?: string
  meta?: string
  tone?: 'primary' | 'secondary'
  openDot?: boolean
  disabled?: boolean
}

export interface SideNavGroup {
  id: string
  label: string
  badge?: string
  meta?: string
  defaultOpen?: boolean
  items: SideNavItem[]
}

export interface VlSideNavProps {
  groups: SideNavGroup[]
  activeId?: string
  modelValue?: string
  expandedIds?: string[]
  onExpandedIdsChange?: (ids: string[]) => void
  onSelect?: (id: string, item: SideNavItem) => void
  ariaLabel?: string
  className?: string
  style?: Record<string, string | number | undefined>
}

export const VlSideNav = defineVlComponent<VlSideNavProps>({
  name: 'VlSideNav',
  props: {
    groups: VlProp.def<SideNavGroup[]>(() => []),
    activeId: VlProp.optional<string>(),
    modelValue: VlProp.optional<string>(),
    expandedIds: VlProp.optional<string[]>(),
    ariaLabel: VlProp.optional<string>(),
  },
  emits: ['select', 'update:expandedIds', 'update:activeId', 'update:modelValue'],
  setup(ctx) {
    const expandedModel = ctx.model<string[]>({
      prop: 'expandedIds',
      defaultValue: (ctx.props.groups ?? [])
        .filter((g) => g.defaultOpen !== false)
        .map((g) => g.id),
    })

    const navRef = domRef<HTMLDivElement>()
    const itemElMap = new Map<string, HTMLButtonElement>()

    function resolveActiveId(): string | undefined {
      return ctx.props.activeId ?? ctx.props.modelValue
    }

    function isGroupOpen(id: string): boolean {
      return (expandedModel.value ?? []).includes(id)
    }

    function toggleGroup(id: string) {
      const cur = expandedModel.value ?? []
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]
      expandedModel.set(next)
    }

    const visibleEntries = computed(() =>
      (ctx.props.groups ?? []).flatMap((g) =>
        isGroupOpen(g.id) ? g.items.map((item) => ({ item, groupId: g.id })) : [],
      ),
    )

    const visibleItems = computed(() => visibleEntries.value.map((e) => e.item))

    const glideY = signal(0)
    const glideH = signal(0)
    const glideReady = signal(false)
    const animated = signal(false)

    function measureGlide(enableAnim: boolean) {
      const nav = navRef.current
      const curId = resolveActiveId()
      const vis = visibleItems.peek()
      if (!nav || !curId || !vis.some((i) => i.id === curId)) {
        glideH.value = 0
        return
      }
      const el = itemElMap.get(curId)
      if (!el) {
        glideH.value = 0
        return
      }
      const navRect = nav.getBoundingClientRect()
      const elRect = el.getBoundingClientRect()
      if (elRect.height <= 0 && el.offsetHeight <= 0) return
      if (enableAnim && glideReady.peek()) animated.value = true
      const scaleY =
        nav.offsetHeight > 0 && navRect.height > 0 ? navRect.height / nav.offsetHeight : 1
      glideY.value =
        elRect.height > 0 && navRect.height > 0
          ? (elRect.top - navRect.top) / scaleY
          : el.offsetTop
      glideH.value = elRect.height > 0 ? elRect.height / scaleY : el.offsetHeight
      if (!glideReady.peek()) glideReady.value = true
    }

    function emitItemSelect(item: SideNavItem) {
      ctx.emitCompat('select', {
        vue: [item],
        react: [item.id, item],
      })
      if (ctx.framework === 'vue') {
        ctx.emit('update:activeId', item.id)
        ctx.emit('update:modelValue', item.id)
      }
    }

    const scrub = createNavScrubController({
      axis: 'y',
      scrollSafeTouch: true,
      getContainer: () => navRef.current,
      getItems: () => visibleItems.peek().map((i) => itemElMap.get(i.id) ?? null),
      isDisabled: (idx) => Boolean(visibleItems.peek()[idx]?.disabled),
      getActiveIndex: () => visibleItems.peek().findIndex((i) => i.id === resolveActiveId()),
      getGroupIndices: (startIdx) => {
        const entries = visibleEntries.peek()
        const startGroup = entries[startIdx]?.groupId
        if (!startGroup) return null
        const indices: number[] = []
        entries.forEach((e, idx) => {
          if (e.groupId === startGroup) indices.push(idx)
        })
        return indices
      },
      onCommit: (idx) => {
        const item = visibleItems.peek()[idx]
        if (!item || item.disabled) return
        animated.value = true
        emitItemSelect(item)
      },
    })
    ctx.onCleanup(() => scrub.dispose())

    ctx.watch(
      () => `${resolveActiveId() ?? ''}|${visibleItems.value.map((i) => i.id).join(',')}`,
      () => {
        Promise.resolve().then(() => measureGlide(true))
      },
    )

    ctx.onMount(() => {
      let raf = 0
      measureGlide(false)
      if (typeof requestAnimationFrame !== 'undefined') {
        raf = requestAnimationFrame(() => measureGlide(false))
      }
      let ro: ResizeObserver | null = null
      if (typeof ResizeObserver !== 'undefined' && navRef.current) {
        ro = new ResizeObserver(() => measureGlide(false))
        ro.observe(navRef.current)
      }
      return () => {
        if (raf) cancelAnimationFrame(raf)
        ro?.disconnect()
      }
    })

    return () => {
      const { groups = [], ariaLabel } = ctx.props
      const messages = messagesSignal.value
      const activeId = resolveActiveId()
      const vis = visibleItems.value

      const isDragging = scrub.dragging.value
      const isPressed = scrub.pressed.value
      const dragPos = scrub.dragStartPos.value
      const dragSz = scrub.dragSize.value
      const covered = scrub.coveredIndex.value
      const gReady = glideReady.value
      const gY = glideY.value
      const gH = glideH.value
      const isAnim = animated.value

      const displayActiveId = isDragging
        ? covered !== null
          ? vis[covered]?.id
          : undefined
        : activeId

      const toneId = displayActiveId ?? activeId
      const displayTone: 'primary' | 'secondary' =
        vis.find((i) => i.id === toneId)?.tone === 'secondary' ? 'secondary' : 'primary'

      const glideVisible =
        ((gReady && gH > 0) || (isDragging && dragSz !== null && dragSz > 0)) &&
        (isDragging || vis.some((i) => i.id === activeId))

      const glideStyle: Record<string, string | undefined> = {
        height: `${isDragging && dragSz !== null ? dragSz : gH}px`,
        transform: `translateY(${isDragging && dragPos !== null ? dragPos : gY}px)`,
        display: glideVisible ? undefined : 'none',
      }

      return (
        <div
          ref={navRef}
          class={cx('vl-side-nav', isPressed && 'pressed', isDragging && 'dragging')}
          role="tree"
          aria-label={ariaLabel ?? messages.nav.sideNavAria}
          onTransitionEnd={() => measureGlide(false)}
        >
          <span
            class={cx(
              'vl-sidenav-glide-block shape-rect',
              displayTone === 'secondary' ? 'tone-secondary' : 'tone-primary',
              isAnim && !isDragging && 'animated',
              isPressed && 'pressed',
              isDragging && 'dragging',
            )}
            style={glideStyle}
            aria-hidden="true"
          >
            <span class="vl-sidenav-glide-bar shape-rect" />
          </span>

          {groups.map((group) => {
            const open = isGroupOpen(group.id)
            return (
              <div key={group.id} class="vl-nav-group" role="treeitem" aria-expanded={open}>
                <button
                  type="button"
                  class="vl-nav-row vl-nav-folder shape-rect"
                  aria-expanded={open}
                  onClick={() => toggleGroup(group.id)}
                >
                  <span class={cx('vl-nav-chevron', open && 'rotated')}>
                    <VlIcon name="chevron-right" size={13} />
                  </span>
                  <span class="vl-nav-folder-icon">
                    <VlIcon name={open ? 'folder-open' : 'folder'} size={15} />
                  </span>
                  <span class="vl-nav-label vl-nav-folder-label">{group.label}</span>
                  {group.badge && <span class="vl-nav-badge shape-pill">{group.badge}</span>}
                  {group.meta && <span class="vl-nav-meta">{group.meta}</span>}
                </button>

                <div class={cx('vl-nav-collapse', open && 'open')} role="group">
                  <div class="vl-nav-collapse-inner">
                    <div class="vl-nav-children">
                      {group.items.map((item) => (
                        <button
                          key={item.id}
                          ref={(el: HTMLButtonElement | null) => {
                            if (el) itemElMap.set(item.id, el)
                            else itemElMap.delete(item.id)
                          }}
                          type="button"
                          class={cx(
                            'vl-nav-row vl-nav-item shape-rect',
                            item.tone === 'secondary' ? 'tone-secondary' : 'tone-primary',
                            displayActiveId === item.id && 'active',
                            item.disabled && 'disabled',
                            !glideVisible && 'no-glide-fallback',
                          )}
                          disabled={item.disabled}
                          tabIndex={open ? 0 : -1}
                          onPointerDown={(e) => {
                            if (item.disabled) return
                            const idx = vis.findIndex((i) => i.id === item.id)
                            if (idx !== -1) scrub.onPointerDown(e, idx)
                          }}
                          onClick={() => {
                            if (scrub.consumeSuppressedClick()) return
                            animated.value = true
                            emitItemSelect(item)
                          }}
                        >
                          {!glideVisible && <span class="vl-nav-active-bar shape-rect" />}
                          {item.icon && (
                            <span class="vl-nav-item-icon">
                              <VlIcon name={item.icon} size={14} />
                            </span>
                          )}
                          <span class="vl-nav-label">{item.label}</span>
                          {item.openDot && <span class="vl-nav-open-dot shape-circle" />}
                          {item.badge && (
                            <span class="vl-nav-item-badge shape-pill">{item.badge}</span>
                          )}
                          {item.meta && <span class="vl-nav-meta">{item.meta}</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )
    }
  },
})
