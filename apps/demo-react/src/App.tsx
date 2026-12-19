import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  VlActivityBar,
  VlBadge,
  VlBottomDock,
  VlBreadcrumb,
  VlButton,
  VlCard,
  VlCollapsibleMobileBar,
  VlCommandPalette,
  VlDockSheet,
  VlIconButton,
  VlInput,
  VlKbd,
  VlPalettePicker,
  VlPanelHeader,
  VlPushDrawer,
  VlScrollArea,
  VlSegmentedControl,
  VlSideNav,
  VlStatusBar,
  VlTabBar,
  VlTitleBar,
  VlTitleToggleButton,
  VlToast,
  VlTransitionSwitcher,
  useLocale,
  useThemeMode,
  useViewportTier,
  type AccentScheme,
  type ActivityBarGroup,
  type BottomDockItem,
  type CommandPaletteItem,
  type DockSheetDetent,
  type LocalePreference,
  type SegmentOption,
  type TabBarItem,
  type ThemePreference,
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from './i18n'
import { OverviewView } from './views/OverviewView'
import { ColorsView } from './views/ColorsView'
import { ShapesView } from './views/ShapesView'
import { TypographyMotionView } from './views/TypographyMotionView'
import { IconsView } from './views/IconsView'
import { ButtonsView } from './views/ButtonsView'
import { FormsView } from './views/FormsView'
import { NavigationView } from './views/NavigationView'
import { LayoutGesturesView } from './views/LayoutGesturesView'
import { OverlaysFeedbackView } from './views/OverlaysFeedbackView'
import { DataDisplayView } from './views/DataDisplayView'

type ActivitySection = 'catalog' | 'search' | 'settings'

export default function App() {
  const {
    t,
    locale,
    localePreference,
    localeOptions,
    setLocale,
    cycleLocale,
    localizedSections,
    getLocalizedNavGroups,
  } = useDemoI18n()
  const { getLocalizedPaletteName } = useLocale()
  const {
    themePreference,
    resolvedTheme,
    accentScheme,
    activePalette,
    setThemePreference,
    setAccentScheme,
    toggleTheme,
    toggleAccent,
  } = useThemeMode()
  const { isPhone, isDual } = useViewportTier({ phoneMaxWidth: 720, dualMaxWidth: 1080 })

  const [activeSectionId, setActiveSectionId] = useState('overview')
  const [openIds, setOpenIds] = useState<string[]>(['overview'])
  const [activitySection, setActivitySection] = useState<ActivitySection>('catalog')
  const [leftVisible, setLeftVisible] = useState(true)
  const [rightVisible, setRightVisible] = useState(true)
  const [dualSide, setDualSide] = useState<'left' | 'right' | 'none'>('left')
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [mobileDockDetent, setMobileDockDetent] = useState<DockSheetDetent>('docked')
  const [searchQuery, setSearchQuery] = useState('')
  const [cmdOpen, setCmdOpen] = useState(false)

  const leftShown = isDual ? dualSide === 'left' : leftVisible
  const rightShown = isDual ? dualSide === 'right' : rightVisible

  const activeSection = useMemo(
    () => localizedSections.find((s) => s.id === activeSectionId) ?? localizedSections[0]!,
    [activeSectionId, localizedSections],
  )

  const openTabs = useMemo<TabBarItem[]>(
    () =>
      openIds
        .map((id) => localizedSections.find((s) => s.id === id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s))
        .map((s) => ({
          id: s.id,
          title: s.title,
          subtitle: s.subtitle,
          icon: s.icon,
          tone: s.tone,
          pinned: s.id === 'overview',
          closable: s.id !== 'overview',
        })),
    [localizedSections, openIds],
  )

  const navGroups = useMemo(
    () => getLocalizedNavGroups(new Set(openIds)),
    [getLocalizedNavGroups, openIds],
  )

  const filteredSearch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return localizedSections
    return localizedSections.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.subtitle.toLowerCase().includes(q),
    )
  }, [localizedSections, searchQuery])

  const commandItems = useMemo<CommandPaletteItem[]>(
    () =>
      localizedSections.map((s) => ({
        id: s.id,
        label: s.title,
        subtitle: s.summary,
        category: s.group,
        badge: s.subtitle,
        icon: s.icon,
        keywords: [s.id, s.subtitle, s.group],
      })),
    [localizedSections],
  )

  const openSection = useCallback(
    (id: string) => {
      setOpenIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
      setActiveSectionId(id)
      if (isPhone) {
        setMobileDrawerOpen(false)
        setMobileDockDetent('docked')
      }
    },
    [isPhone],
  )

  const closeTab = useCallback(
    (id: string) => {
      if (id === 'overview') return
      setOpenIds((prev) => {
        const idx = prev.indexOf(id)
        if (idx === -1) return prev
        const next = prev.filter((x) => x !== id)
        if (activeSectionId === id) {
          setActiveSectionId(next[Math.min(idx, next.length - 1)] ?? 'overview')
        }
        return next
      })
    },
    [activeSectionId],
  )

  const toggleLeftPanel = useCallback(() => {
    if (isPhone) {
      setMobileDrawerOpen((v) => !v)
      return
    }
    if (isDual) {
      setDualSide((s) => (s === 'left' ? 'none' : 'left'))
      return
    }
    setLeftVisible((v) => !v)
  }, [isDual, isPhone])

  const toggleRightPanel = useCallback(() => {
    if (isDual) {
      setDualSide((s) => (s === 'right' ? 'none' : 'right'))
      return
    }
    setRightVisible((v) => !v)
  }, [isDual])

  const onActivitySelect = useCallback(
    (id: string) => {
      if (id === 'inspector') {
        toggleRightPanel()
        return
      }
      const next = id as ActivitySection
      if (isPhone) {
        setActivitySection(next)
        setMobileDrawerOpen(true)
        return
      }
      if (isDual) {
        if (activitySection === next && dualSide === 'left') setDualSide('none')
        else {
          setActivitySection(next)
          setDualSide('left')
        }
        return
      }
      if (activitySection === next && leftVisible) {
        setLeftVisible(false)
      } else {
        setActivitySection(next)
        setLeftVisible(true)
      }
    },
    [activitySection, dualSide, isDual, isPhone, leftVisible, toggleRightPanel],
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdOpen((v) => !v)
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        if (e.shiftKey) toggleRightPanel()
        else toggleLeftPanel()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleLeftPanel, toggleRightPanel])

  const activityGroups = useMemo<ActivityBarGroup[]>(
    () => [
      {
        id: 'top',
        align: 'top',
        items: [
          { id: 'catalog', icon: 'files', label: t.app.activity.catalog },
          { id: 'search', icon: 'search', label: t.app.activity.search },
        ],
      },
      {
        id: 'bottom',
        align: 'bottom',
        items: [
          ...(!isPhone
            ? [{ id: 'inspector', icon: 'sliders' as const, label: t.app.activity.inspector }]
            : []),
          { id: 'settings', icon: 'settings', label: t.app.activity.settings },
        ],
      },
    ],
    [isPhone, t.app.activity],
  )

  const mobileDockItems = useMemo<BottomDockItem[]>(
    () => [
      { id: 'overview', label: t.app.mobileDock.overview, icon: 'compass' },
      { id: 'gestures', label: t.app.mobileDock.gestures, icon: 'gesture' },
      { id: 'buttons', label: t.app.mobileDock.buttons, icon: 'plus' },
    ],
    [t.app.mobileDock],
  )

  const themeOpts: SegmentOption<ThemePreference>[] = [
    { value: 'system', label: t.app.themeOptions.system },
    { value: 'light', label: t.app.themeOptions.light },
    { value: 'dark', label: t.app.themeOptions.dark },
  ]

  const accentOpts: SegmentOption<AccentScheme>[] = [
    { value: 'default', label: t.app.accentOptions.default },
    { value: 'swapped', label: t.app.accentOptions.swapped },
  ]

  const localeSegOpts: SegmentOption<LocalePreference>[] = localeOptions.map((o) => ({
    value: o.value,
    label: o.label,
  }))

  const activeBgHex =
    resolvedTheme === 'light'
      ? activePalette.light.surfaces.base
      : activePalette.dark.surfaces.base

  const renderActiveView = () => {
    switch (activeSectionId) {
      case 'overview':
        return <OverviewView onNavigate={openSection} />
      case 'colors':
        return <ColorsView />
      case 'shapes':
        return <ShapesView />
      case 'motion':
        return <TypographyMotionView />
      case 'icons':
        return <IconsView />
      case 'buttons':
        return <ButtonsView />
      case 'forms':
        return <FormsView />
      case 'navigation':
        return <NavigationView />
      case 'gestures':
        return <LayoutGesturesView />
      case 'overlays':
        return <OverlaysFeedbackView />
      case 'data':
      default:
        return <DataDisplayView />
    }
  }

  const sidebarContent = (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      {activitySection === 'catalog' && (
        <>
          <VlPanelHeader
            title={isPhone ? t.app.panels.mobileCatalogTitle : t.app.panels.leftCatalogTitle}
            trailing={
              <div className="demo-row" style={{ gap: 6 }}>
                <VlBadge tone="primary" size="sm">
                  {t.app.panels.leftCatalogBadge}
                </VlBadge>
                {isPhone && (
                  <VlIconButton
                    icon="close"
                    size="sm"
                    variant="neutral"
                    onClick={() => setMobileDrawerOpen(false)}
                  />
                )}
              </div>
            }
          />
          <VlScrollArea>
            <VlSideNav groups={navGroups} activeId={activeSectionId} onSelect={openSection} />
          </VlScrollArea>
        </>
      )}

      {activitySection === 'search' && (
        <>
          <VlPanelHeader
            title={isPhone ? t.app.panels.mobileSearchTitle : t.app.panels.leftSearchTitle}
            trailing={
              isPhone ? (
                <VlIconButton
                  icon="close"
                  size="sm"
                  variant="neutral"
                  onClick={() => setMobileDrawerOpen(false)}
                />
              ) : undefined
            }
          />
          <div style={{ padding: 10 }}>
            <VlInput
              value={searchQuery}
              onChange={setSearchQuery}
              shape="pill"
              prefixIcon="search"
              clearable
              placeholder={
                isPhone
                  ? t.app.panels.mobileSearchPlaceholder
                  : t.app.panels.leftSearchPlaceholder
              }
            />
          </div>
          <VlScrollArea style={{ padding: '0 10px 12px' }}>
            <div className="search-list">
              {filteredSearch.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  className={`search-row${sec.id === activeSectionId ? ' active' : ''}`}
                  onClick={() => openSection(sec.id)}
                >
                  <strong>{sec.title}</strong>
                  <small>{sec.summary}</small>
                </button>
              ))}
            </div>
          </VlScrollArea>
        </>
      )}

      {activitySection === 'settings' && (
        <>
          <VlPanelHeader
            title={isPhone ? t.app.panels.mobileSettingsTitle : t.app.panels.leftSettingsTitle}
            trailing={
              isPhone ? (
                <VlIconButton
                  icon="close"
                  size="sm"
                  variant="neutral"
                  onClick={() => setMobileDrawerOpen(false)}
                />
              ) : undefined
            }
          />
          <VlScrollArea>
            <div className="setting-stack">
              <span className="set-lbl">{t.app.panels.appearanceModeTitle}</span>
              <VlSegmentedControl
                value={themePreference}
                options={themeOpts}
                size="sm"
                fullWidth
                onChange={(v, ev) => setThemePreference(v, ev?.nativeEvent)}
              />

              <span className="set-lbl" style={{ marginTop: 6 }}>
                {t.app.panels.accentSwapTitle}
              </span>
              <VlSegmentedControl
                value={accentScheme}
                options={accentOpts}
                size="sm"
                fullWidth
                onChange={(v, ev) => setAccentScheme(v, ev?.nativeEvent)}
              />

              <span className="set-lbl" style={{ marginTop: 6 }}>
                {t.app.panels.languageSectionTitle}
              </span>
              <VlSegmentedControl
                variant="morph-grid"
                columns={2}
                size="sm"
                value={localePreference}
                options={localeSegOpts}
                onChange={(v) => setLocale(v)}
              />

              <span className="set-lbl" style={{ marginTop: 6 }}>
                {t.app.panels.paletteSectionTitle}
              </span>
              <VlPalettePicker compact />
            </div>
          </VlScrollArea>
        </>
      )}
    </div>
  )

  if (isPhone) {
    return (
      <div className="demo-shell">
        <VlPushDrawer
          open={mobileDrawerOpen}
          onOpenChange={setMobileDrawerOpen}
          fullScreen
          drawer={
            <div className="drawer-shell">
              <VlActivityBar
                activeId={activitySection}
                groups={activityGroups}
                onSelect={onActivitySelect}
              />
              <div className="drawer-body">{sidebarContent}</div>
            </div>
          }
        >
          <div className="mobile-stage">
            <VlCollapsibleMobileBar
              title={activeSection.title}
              leading={
                <VlIconButton
                  icon="menu"
                  variant="neutral"
                  onClick={() => setMobileDrawerOpen(true)}
                  aria-label="Open menu"
                />
              }
              trailing={
                <>
                  <VlIconButton
                    icon="search"
                    variant="ghost"
                    onClick={() => setCmdOpen(true)}
                    aria-label="Search"
                  />
                  <VlIconButton
                    icon={resolvedTheme === 'dark' ? 'sun' : 'moon'}
                    variant="neutral"
                    onClick={(e) => toggleTheme(e.nativeEvent)}
                    aria-label={t.app.actions.toggleTheme}
                  />
                </>
              }
            />
            <VlScrollArea>
              <div className="center-pad mobile">
                <VlTransitionSwitcher activeKey={activeSectionId} variant="fade">
                  {renderActiveView()}
                </VlTransitionSwitcher>
              </div>
            </VlScrollArea>

            <VlDockSheet
              detent={mobileDockDetent}
              onDetentChange={setMobileDockDetent}
              header={
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <strong style={{ fontSize: 13 }}>{t.app.actions.expandQuickSettings}</strong>
                  <VlBadge tone="primary" size="sm">
                    {locale}
                  </VlBadge>
                </div>
              }
              dock={
                <VlBottomDock
                  items={mobileDockItems}
                  activeId={activeSectionId}
                  onSelect={openSection}
                />
              }
            >
              <div className="setting-stack" style={{ padding: 0 }}>
                <VlSegmentedControl
                  value={themePreference}
                  options={themeOpts}
                  size="sm"
                  fullWidth
                  onChange={(v, ev) => setThemePreference(v, ev?.nativeEvent)}
                />
                <VlPalettePicker compact showPride={false} />
              </div>
            </VlDockSheet>
          </div>
        </VlPushDrawer>

        <VlCommandPalette
          open={cmdOpen}
          onClose={() => setCmdOpen(false)}
          items={commandItems}
          onSelect={(item) => openSection(item.id)}
        />
        <VlToast />
      </div>
    )
  }

  return (
    <div className="demo-shell">
      <VlTitleBar
        title="VALANCE UI"
        leading={
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: 'var(--accent-primary)',
              flexShrink: 0,
            }}
          />
        }
        center={
          <div className="demo-row" style={{ gap: 8 }}>
            <VlBadge tone="primary" size="sm">
              React
            </VlBadge>
            <button
              type="button"
              className="vl-btn v-outline s-xs sh-pill"
              onClick={() => setCmdOpen(true)}
            >
              <span>{t.app.panels.leftSearchPlaceholder}</span>
              <VlKbd>Ctrl K</VlKbd>
            </button>
          </div>
        }
        trailing={
          <>
            <VlButton
              size="xs"
              variant="ghost"
              icon="globe"
              title={t.app.actions.cycleLocale}
              onClick={() => cycleLocale()}
            >
              {locale}
            </VlButton>
            <VlIconButton
              icon="palette"
              size="sm"
              title={t.app.actions.swapAccent}
              onClick={(e) => toggleAccent(e.nativeEvent)}
            />
            <VlIconButton
              icon={resolvedTheme === 'dark' ? 'sun' : 'moon'}
              size="sm"
              title={t.app.actions.toggleTheme}
              onClick={(e) => toggleTheme(e.nativeEvent)}
            />
            <VlTitleToggleButton
              icon="panel-left"
              active={leftShown}
              label={t.app.actions.toggleLeftSidebar}
              onClick={toggleLeftPanel}
            />
            <VlTitleToggleButton
              icon="panel-right"
              active={rightShown}
              label={t.app.actions.toggleRightInspector}
              onClick={toggleRightPanel}
            />
          </>
        }
      />

      <div className="demo-body">
        <VlActivityBar
          activeId={leftShown ? activitySection : undefined}
          groups={activityGroups}
          onSelect={onActivitySelect}
        />

        {leftShown && <aside className="demo-sidebar-pane">{sidebarContent}</aside>}

        <main className="demo-center">
          <VlTabBar
            tabs={openTabs}
            activeId={activeSectionId}
            onSelect={openSection}
            onClose={closeTab}
            trailing={
              openTabs.length > 2 ? (
                <VlButton
                  size="xs"
                  variant="ghost"
                  onClick={() =>
                    setOpenIds(activeSectionId === 'overview' ? ['overview'] : ['overview', activeSectionId])
                  }
                >
                  {t.app.actions.cleanTabs}
                </VlButton>
              ) : undefined
            }
          />

          <div className="demo-breadcrumb-bar">
            <VlBreadcrumb
              items={[
                { label: 'Valance UI React', onClick: () => openSection('overview') },
                { label: activeSection.group },
                { label: activeSection.title },
              ]}
            />
            <VlBadge tone="secondary" size="sm">
              {activeSection.subtitle}
            </VlBadge>
          </div>

          <VlScrollArea>
            <div className="center-pad">
              <VlTransitionSwitcher activeKey={activeSectionId} variant="fade">
                {renderActiveView()}
              </VlTransitionSwitcher>
            </div>
          </VlScrollArea>
        </main>

        {rightShown && (
          <aside className="demo-inspector-pane">
            <VlPanelHeader
              title={t.app.inspector.panelTitle}
              trailing={<VlBadge tone="secondary" size="sm">LIVE SPEC</VlBadge>}
            />
            <VlScrollArea>
              <div className="insp-stack">
                <VlCard style={{ borderLeft: '3px solid var(--accent-primary)', padding: 12 }}>
                  <strong style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>
                    {t.app.inspector.currentModuleCard}
                  </strong>
                  <div className="insp-kv">
                    <span>{t.app.inspector.moduleId}</span>
                    <code>{activeSection.id}</code>
                  </div>
                  <div className="insp-kv">
                    <span>{t.app.inspector.moduleGroup}</span>
                    <strong>{activeSection.group}</strong>
                  </div>
                  <p className="insp-desc">{activeSection.summary}</p>
                </VlCard>

                <VlCard style={{ borderLeft: '3px solid var(--accent-secondary)', padding: 12 }}>
                  <strong style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>
                    {t.app.inspector.themeStateCard}
                  </strong>
                  <div className="insp-kv">
                    <span>{t.app.inspector.themeMode}</span>
                    <code>{resolvedTheme}</code>
                  </div>
                  <div className="insp-kv">
                    <span>{t.app.inspector.palette}</span>
                    <code>{getLocalizedPaletteName(activePalette.id, activePalette.name)}</code>
                  </div>
                  <div className="insp-kv">
                    <span>{t.app.inspector.accentScheme}</span>
                    <code>{accentScheme}</code>
                  </div>
                  <div className="insp-kv">
                    <span>{t.app.inspector.language}</span>
                    <code>{locale}</code>
                  </div>
                  <div className="insp-kv">
                    <span>{t.app.inspector.openTabs}</span>
                    <strong>{t.app.inspector.tabCountUnit(openTabs.length)}</strong>
                  </div>
                </VlCard>

                <VlButton variant="primary" icon="gesture" block onClick={() => openSection('gestures')}>
                  {t.app.actions.goGesturesLab}
                </VlButton>
              </div>
            </VlScrollArea>
          </aside>
        )}
      </div>

      <VlStatusBar
        left={
          <>
            <VlBadge tone="primary" size="sm">
              v0.5.0-alpha.1
            </VlBadge>
            <span>@mizauka/valance-ui-react</span>
            <span style={{ color: 'var(--text-muted)' }}>
              {t.app.statusBar.tabsCount(openTabs.length)}
            </span>
          </>
        }
        right={
          <>
            <VlBadge tone="secondary" size="sm">
              {activeSection.subtitle}
            </VlBadge>
            <span>{t.app.statusBar.themeLabel(resolvedTheme, activeBgHex)}</span>
          </>
        }
      />

      <VlCommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        items={commandItems}
        onSelect={(item) => openSection(item.id)}
      />
      <VlToast />
    </div>
  )
}
