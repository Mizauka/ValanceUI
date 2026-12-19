import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { VlIcon } from '../icons/VlIcon'
import type { IconName } from '../icons/iconRegistry'
import { useNavScrubGesture } from '../../hooks/useNavScrubGesture'
import { useLocale } from '../../hooks/useLocale'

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
  expandedIds?: string[]
  onExpandedIdsChange?: (ids: string[]) => void
  onSelect?: (id: string, item: SideNavItem) => void
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function VlSideNav({
  groups,
  activeId,
  expandedIds,
  onExpandedIdsChange,
  onSelect,
  ariaLabel,
  className = '',
  style,
}: VlSideNavProps) {
  const { messages } = useLocale()
  const navRef = useRef<HTMLDivElement | null>(null)
  const itemElMapRef = useRef(new Map<string, HTMLButtonElement>())

  const [internalExpanded, setInternalExpanded] = useState<string[]>(
    () => expandedIds ?? groups.filter((g) => g.defaultOpen !== false).map((g) => g.id),
  )

  useEffect(() => {
    if (expandedIds) setInternalExpanded(expandedIds)
  }, [expandedIds])

  const activeExpanded = expandedIds ?? internalExpanded
  const isOpen = useCallback((id: string) => activeExpanded.includes(id), [activeExpanded])

  const toggleGroup = (id: string) => {
    const next = activeExpanded.includes(id)
      ? activeExpanded.filter((x) => x !== id)
      : [...activeExpanded, id]
    setInternalExpanded(next)
    onExpandedIdsChange?.(next)
  }

  const visibleEntries = useMemo(
    () =>
      groups.flatMap((g) =>
        isOpen(g.id) ? g.items.map((item) => ({ item, groupId: g.id })) : [],
      ),
    [groups, isOpen],
  )

  const visibleItems = useMemo(() => visibleEntries.map((e) => e.item), [visibleEntries])

  const [glideY, setGlideY] = useState(0)
  const [glideH, setGlideH] = useState(0)
  const [glideReady, setGlideReady] = useState(false)
  const [animated, setAnimated] = useState(false)
  const glideReadyRef = useRef(false)

  const measureGlide = useCallback(
    (enableAnim: boolean) => {
      const nav = navRef.current
      if (!nav || !activeId || !visibleItems.some((i) => i.id === activeId)) {
        setGlideH(0)
        return
      }
      const el = itemElMapRef.current.get(activeId)
      if (!el) {
        setGlideH(0)
        return
      }
      const navRect = nav.getBoundingClientRect()
      const elRect = el.getBoundingClientRect()
      if (elRect.height <= 0 && el.offsetHeight <= 0) return
      if (enableAnim && glideReadyRef.current) setAnimated(true)
      setGlideY(elRect.height > 0 && navRect.height > 0 ? elRect.top - navRect.top : el.offsetTop)
      setGlideH(elRect.height > 0 ? elRect.height : el.offsetHeight)
      if (!glideReadyRef.current) {
        glideReadyRef.current = true
        setGlideReady(true)
      }
    },
    [activeId, visibleItems],
  )

  const scrub = useNavScrubGesture({
    axis: 'y',
    scrollSafeTouch: true,
    getContainer: () => navRef.current,
    getItems: () => visibleItems.map((i) => itemElMapRef.current.get(i.id) ?? null),
    isDisabled: (idx) => Boolean(visibleItems[idx]?.disabled),
    getActiveIndex: () => visibleItems.findIndex((i) => i.id === activeId),
    getGroupIndices: (startIdx) => {
      const startGroup = visibleEntries[startIdx]?.groupId
      if (!startGroup) return null
      const indices: number[] = []
      visibleEntries.forEach((e, idx) => {
        if (e.groupId === startGroup) indices.push(idx)
      })
      return indices
    },
    onCommit: (idx) => {
      const item = visibleItems[idx]
      if (!item || item.disabled) return
      setAnimated(true)
      onSelect?.(item.id, item)
    },
  })

  useLayoutEffect(() => {
    measureGlide(true)
  }, [activeId, groups, activeExpanded, measureGlide])

  useEffect(() => {
    let raf = 0
    measureGlide(false)
    if (typeof requestAnimationFrame !== 'undefined') {
      raf = requestAnimationFrame(() => measureGlide(false))
    }
    const nav = navRef.current
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined' && nav) {
      ro = new ResizeObserver(() => measureGlide(false))
      ro.observe(nav)
    }
    return () => {
      if (raf) cancelAnimationFrame(raf)
      ro?.disconnect()
    }
  }, [measureGlide])

  const displayActiveId = scrub.dragging
    ? scrub.coveredIndex !== null
      ? visibleItems[scrub.coveredIndex]?.id
      : undefined
    : activeId

  const displayTone: 'primary' | 'secondary' = useMemo(() => {
    const id = displayActiveId ?? activeId
    const item = visibleItems.find((i) => i.id === id)
    return item?.tone === 'secondary' ? 'secondary' : 'primary'
  }, [displayActiveId, activeId, visibleItems])

  const glideVisible =
    glideReady && glideH > 0 && (scrub.dragging || visibleItems.some((i) => i.id === activeId))

  const glideStyle: CSSProperties = {
    height: `${scrub.dragging && scrub.dragSize !== null ? scrub.dragSize : glideH}px`,
    transform: `translateY(${scrub.dragging && scrub.dragStartPos !== null ? scrub.dragStartPos : glideY}px)`,
    display: glideVisible ? undefined : 'none',
  }

  const onItemPointerDown = (e: ReactPointerEvent<HTMLButtonElement>, item: SideNavItem) => {
    if (item.disabled) return
    const idx = visibleItems.findIndex((i) => i.id === item.id)
    if (idx !== -1) scrub.onPointerDown(e, idx)
  }

  const onItemClick = (item: SideNavItem) => {
    if (scrub.consumeSuppressedClick()) return
    setAnimated(true)
    onSelect?.(item.id, item)
  }

  return (
    <div
      ref={navRef}
      className={`vl-side-nav${scrub.pressed ? ' pressed' : ''}${scrub.dragging ? ' dragging' : ''} ${className}`.trim()}
      style={style}
      role="tree"
      aria-label={ariaLabel ?? messages.nav.sideNavAria}
      onTransitionEnd={() => measureGlide(false)}
    >
      <span
        className={`vl-sidenav-glide-block shape-rect ${displayTone === 'secondary' ? 'tone-secondary' : 'tone-primary'}${animated && !scrub.dragging ? ' animated' : ''}${scrub.pressed ? ' pressed' : ''}${scrub.dragging ? ' dragging' : ''}`}
        style={glideStyle}
        aria-hidden="true"
      >
        <span className="vl-sidenav-glide-bar shape-rect" />
      </span>

      {groups.map((group) => {
        const open = isOpen(group.id)
        return (
          <div key={group.id} className="vl-nav-group" role="treeitem" aria-expanded={open}>
            <button
              type="button"
              className="vl-nav-row vl-nav-folder shape-rect"
              aria-expanded={open}
              onClick={() => toggleGroup(group.id)}
            >
              <span className={`vl-nav-chevron${open ? ' rotated' : ''}`}>
                <VlIcon name="chevron-right" size={13} />
              </span>
              <span className="vl-nav-folder-icon">
                <VlIcon name={open ? 'folder-open' : 'folder'} size={15} />
              </span>
              <span className="vl-nav-label vl-nav-folder-label">{group.label}</span>
              {group.badge && <span className="vl-nav-badge shape-pill">{group.badge}</span>}
              {group.meta && <span className="vl-nav-meta">{group.meta}</span>}
            </button>

            <div className={`vl-nav-collapse${open ? ' open' : ''}`} role="group">
              <div className="vl-nav-collapse-inner">
                <div className="vl-nav-children">
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      ref={(el) => {
                        if (el) itemElMapRef.current.set(item.id, el)
                        else itemElMapRef.current.delete(item.id)
                      }}
                      type="button"
                      className={`vl-nav-row vl-nav-item shape-rect ${item.tone === 'secondary' ? 'tone-secondary' : 'tone-primary'}${displayActiveId === item.id ? ' active' : ''}${item.disabled ? ' disabled' : ''}${!glideVisible ? ' no-glide-fallback' : ''}`}
                      disabled={item.disabled}
                      tabIndex={open ? 0 : -1}
                      onPointerDown={(e) => onItemPointerDown(e, item)}
                      onClick={() => onItemClick(item)}
                    >
                      {!glideVisible && <span className="vl-nav-active-bar shape-rect" />}
                      {item.icon && (
                        <span className="vl-nav-item-icon">
                          <VlIcon name={item.icon} size={14} />
                        </span>
                      )}
                      <span className="vl-nav-label">{item.label}</span>
                      {item.openDot && <span className="vl-nav-open-dot shape-circle" />}
                      {item.badge && (
                        <span className="vl-nav-item-badge shape-pill">{item.badge}</span>
                      )}
                      {item.meta && <span className="vl-nav-meta">{item.meta}</span>}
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
