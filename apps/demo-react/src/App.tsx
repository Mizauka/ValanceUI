import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  VlActivityBar,
  VlBadge,
  VlBreadcrumb,
  VlButton,
  VlCard,
  VlCommandPalette,
  VlDockSheet,
  VlIconButton,
  VlInput,
  VlPalettePicker,
  VlPanel,
  VlPushDrawer,
  VlScrollArea,
  VlSegmentedControl,
  VlSideNav,
  VlSnapPager,
  VlSplitPane,
  VlStatusBar,
  VlTabBar,
  VlTitleBar,
  VlToast,
  getLocalizedPaletteName,
  useThemeMode,
  useViewportTier,
  type AccentScheme,
  type ActivityBarItem,
  type BottomDockItem,
  type CommandPaletteItem,
  type DockSheetDetent,
  type LocalePreference,
  type SegmentOption,
  type SideNavItem,
  type TabBarItem,
  type ThemePreference,
} from '@mizauka/valance-ui/react'
import { useDemoI18n } from './i18n'
import OverviewView from './views/OverviewView'
import ColorsView from './views/ColorsView'
import ShapesView from './views/ShapesView'
import TypographyMotionView from './views/TypographyMotionView'
import IconsView from './views/IconsView'
import ButtonsView from './views/ButtonsView'
import FormsView from './views/FormsView'
import NavigationView from './views/NavigationView'
import LayoutGesturesView from './views/LayoutGesturesView'
import OverlaysFeedbackView from './views/OverlaysFeedbackView'
import DataDisplayView from './views/DataDisplayView'

type ActivitySection = 'catalog' | 'search' | 'settings'
const ACTIVITY_ORDER: ActivitySection[] = ['catalog', 'search', 'settings']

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

  const localeSegOpts = useMemo<SegmentOption<LocalePreference>[]>(
    () => localeOptions.map((opt) => ({ value: opt.value, label: opt.label })),
    [localeOptions],
  )

  const activeLocaleDisplayLabel = useMemo(
    () => localeOptions.find((opt) => opt.value === localePreference)?.label ?? locale,
    [localeOptions, localePreference, locale],
  )

  const {
    themePreference,
    resolvedTheme,
    accentScheme,
    activePalette,
    activeLightBgHex,
    activeDarkBgHex,
    setThemePreference,
    setAccentScheme,
    toggleTheme,
    toggleAccent,
  } = useThemeMode()

  const { isPhone, isDual } = useViewportTier({
    phoneMaxWidth: 720,
    dualMaxWidth: 1080,
  })

  const [activitySection, setActivitySection] = useState<ActivitySection>('catalog')
  const [activityDir, setActivityDir] = useState<'next' | 'prev'>('next')
  const [leftVisible, setLeftVisible] = useState(true)
  const [rightVisible, setRightVisible] = useState(true)
  const [leftWidth, setLeftWidth] = useState(278)
  const [rightWidth, setRightWidth] = useState(276)
  const [dualSide, setDualSide] = useState<'left' | 'right' | 'none'>('left')
  const [dualSideRatio, setDualSideRatio] = useState(0.36)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [mobileDockDetent, setMobileDockDetent] = useState<DockSheetDetent>('docked')
  const [mobileDockDir, setMobileDockDir] = useState<'left' | 'right'>('left')
  const [desktopViewDir, setDesktopViewDir] = useState<'next' | 'prev'>('next')

  const [openIds, setOpenIds] = useState<string[]>(['overview', 'gestures', 'buttons'])
  const [activeSectionId, setActiveSectionId] = useState('overview')
  const [searchQuery, setSearchQuery] = useState('')
  const [cmdPaletteOpen, setCmdPaletteOpen] = useState(false)

  const leftShown = isDual ? dualSide === 'left' : leftVisible
  const rightShown = isDual ? dualSide === 'right' : rightVisible

  const mobileSlideDirection: 'next' | 'prev' = mobileDockDir === 'left' ? 'next' : 'prev'
  const sidebarAnimClass = activityDir === 'next' ? 'demo-enter-v-next' : 'demo-enter-v-prev'
  const desktopViewAnimClass = desktopViewDir === 'next' ? 'demo-enter-v-next' : 'demo-enter-v-prev'

  const mobileDockItems = useMemo<BottomDockItem[]>(
    () => [
      { id: 'overview', label: t.app.mobileDock.overview, icon: 'compass' },
      { id: 'gestures', label: t.app.mobileDock.gestures, icon: 'gesture' },
      { id: 'buttons', label: t.app.mobileDock.buttons, icon: 'plus' },
    ],
    [t],
  )

  const activeMobileDockId = useMemo(
    () => (mobileDockItems.some((item) => item.id === activeSectionId) ? activeSectionId : 'overview'),
    [mobileDockItems, activeSectionId],
  )

  const commandItems = useMemo<CommandPaletteItem[]>(
    () =>
      localizedSections.map((s) => ({
        id: s.id,
        label: s.title,
        subtitle: s.subtitle,
        excerpt: s.summary,
        group: s.group,
        icon: s.icon,
        badge: s.badge,
      })),
    [localizedSections],
  )

  const activeSection = useMemo(
    () => localizedSections.find((s) => s.id === activeSectionId) ?? localizedSections[0]!,
    [localizedSections, activeSectionId],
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
        })),
    [openIds, localizedSections],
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
  }, [searchQuery, localizedSections])

  const topActivityItems = useMemo<ActivityBarItem[]>(
    () => [
      { id: 'catalog', icon: 'files', label: t.app.activity.catalog },
      { id: 'search', icon: 'search', label: t.app.activity.search },
    ],
    [t],
  )

  const bottomActivityItems = useMemo<ActivityBarItem[]>(
    () => [
      ...(!isPhone
        ? [
            {
              id: 'inspector',
              icon: 'sliders' as const,
              label: t.app.activity.inspector,
              tone: 'secondary' as const,
              active: rightShown,
            },
          ]
        : []),
      { id: 'settings', icon: 'settings', label: t.app.activity.settings },
    ],
    [isPhone, rightShown, t],
  )

  const themeOpts = useMemo<SegmentOption<ThemePreference>[]>(
    () => [
      { value: 'system', label: t.app.themeOptions.system },
      { value: 'light', label: t.app.themeOptions.light },
      { value: 'dark', label: t.app.themeOptions.dark },
    ],
    [t],
  )

  const accentOpts = useMemo<SegmentOption<AccentScheme>[]>(
    () => [
      { value: 'default', label: t.app.accentOptions.default },
      { value: 'swapped', label: t.app.accentOptions.swapped },
    ],
    [t],
  )

  const openSection = useCallback(
    (id: string) => {
      const fromSecIdx = localizedSections.findIndex((s) => s.id === activeSectionId)
      const toSecIdx = localizedSections.findIndex((s) => s.id === id)
      if (fromSecIdx !== -1 && toSecIdx !== -1 && fromSecIdx !== toSecIdx) {
        setDesktopViewDir(toSecIdx > fromSecIdx ? 'next' : 'prev')
      }
      const fromDockIdx = mobileDockItems.findIndex((d) => d.id === activeSectionId)
      const toDockIdx = mobileDockItems.findIndex((d) => d.id === id)
      if (fromDockIdx !== -1 && toDockIdx !== -1 && fromDockIdx !== toDockIdx) {
        setMobileDockDir(toDockIdx > fromDockIdx ? 'left' : 'right')
      } else if (fromSecIdx !== -1 && toSecIdx !== -1 && fromSecIdx !== toSecIdx) {
        setMobileDockDir(toSecIdx > fromSecIdx ? 'left' : 'right')
      }
      setOpenIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
      setActiveSectionId(id)
      if (isPhone) {
        setMobileDrawerOpen(false)
        setMobileDockDetent('docked')
      }
    },
    [localizedSections, activeSectionId, mobileDockItems, isPhone],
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

  const closeOtherTabs = useCallback(() => {
    setOpenIds(activeSectionId === 'overview' ? ['overview'] : ['overview', activeSectionId])
  }, [activeSectionId])

  const onSelectNav = useCallback(
    (_id: string, item: SideNavItem) => {
      openSection(item.id)
    },
    [openSection],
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
  }, [isPhone, isDual])

  const toggleRightPanel = useCallback(() => {
    if (isDual) {
      setDualSide((s) => (s === 'right' ? 'none' : 'right'))
      return
    }
    setRightVisible((v) => !v)
  }, [isDual])

  const onActivitySelect = useCallback(
    (item: ActivityBarItem) => {
      if (item.id === 'inspector') {
        toggleRightPanel()
        return
      }
      const next = item.id as ActivitySection
      const fromIdx = ACTIVITY_ORDER.indexOf(activitySection)
      const toIdx = ACTIVITY_ORDER.indexOf(next)
      if (fromIdx !== -1 && toIdx !== -1 && fromIdx !== toIdx) {
        setActivityDir(toIdx > fromIdx ? 'next' : 'prev')
      }
      if (isPhone) {
        setActivitySection(next)
        setMobileDrawerOpen(true)
        return
      }
      if (isDual) {
        if (activitySection === next && dualSide === 'left') {
          setDualSide('none')
        } else {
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
    const onKeydown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        if (e.shiftKey) toggleRightPanel()
        else toggleLeftPanel()
      }
    }
    window.addEventListener('keydown', onKeydown)
    return () => window.removeEventListener('keydown', onKeydown)
  }, [toggleLeftPanel, toggleRightPanel])

  const renderView = useCallback(
    (pageId: string) => {
      switch (pageId) {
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
        default:
          return <DataDisplayView />
      }
    },
    [openSection],
  )

  const renderSettingsStack = () => (
    <div className="setting-stack">
      <div className="set-lbl">{t.app.panels.languageSectionTitle}</div>
      <VlSegmentedControl
        value={localePreference}
        options={localeSegOpts}
        variant="morph-grid"
        columns={2}
        onChange={(v) => setLocale(v)}
      />

      <div className="set-lbl" style={{ marginTop: 8 }}>
        {t.app.panels.appearanceModeTitle}
      </div>
      <VlSegmentedControl
        value={themePreference}
        options={themeOpts}
        variant="morph-grid"
        columns={3}
        onChange={(v, e) => setThemePreference(v, e?.nativeEvent)}
      />

      <div className="set-lbl" style={{ marginTop: 8 }}>
        {t.app.panels.accentSwapTitle}
      </div>
      <VlSegmentedControl
        value={accentScheme}
        options={accentOpts}
        variant="morph-grid"
        columns={2}
        onChange={(v, e) => setAccentScheme(v, e?.nativeEvent)}
      />

      <div className="set-lbl" style={{ marginTop: 8 }}>
        {t.app.panels.paletteSectionTitle}
      </div>
      <VlPalettePicker compact />
    </div>
  )

  const renderSearchPanelContent = (placeholder: string) => (
    <>
      <VlInput
        value={searchQuery}
        onChange={setSearchQuery}
        shape="pill"
        prefixIcon="search"
        clearable
        placeholder={placeholder}
      />
      <div className="search-list">
        {filteredSearch.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`search-row shape-rect${item.id === activeSectionId ? ' active' : ''}`}
            onClick={() => openSection(item.id)}
          >
            <strong>{item.title}</strong>
            <small>{item.summary}</small>
          </button>
        ))}
      </div>
    </>
  )

  return (
    <>
      {isPhone ? (
        /* MOBILE WORKBENCH DEMO SHELL */
        <VlPushDrawer
          open={mobileDrawerOpen}
          onOpenChange={setMobileDrawerOpen}
          drawer={
            <>
              <VlActivityBar
                items={topActivityItems}
                bottomItems={bottomActivityItems}
                value={activitySection}
                mobile
                onSelect={onActivitySelect}
              />
              <div className="drawer-body">
                <div key={`mobile-${activitySection}`} className={`demo-panel-anim ${sidebarAnimClass}`}>
                  {activitySection === 'catalog' ? (
                    <VlPanel title={t.app.panels.mobileCatalogTitle} badge="DEMO" padded>
                      <VlSideNav groups={navGroups} activeId={activeSectionId} onSelect={onSelectNav} />
                    </VlPanel>
                  ) : activitySection === 'search' ? (
                    <VlPanel title={t.app.panels.mobileSearchTitle} badge="SEARCH" padded>
                      {renderSearchPanelContent(t.app.panels.mobileSearchPlaceholder)}
                    </VlPanel>
                  ) : (
                    <VlPanel title={t.app.panels.mobileSettingsTitle} badge="THEME" padded>
                      {renderSettingsStack()}
                    </VlPanel>
                  )}
                </div>
              </div>
            </>
          }
        >
          <VlTitleBar
            mode="mobile"
            brandName="VALENCE UI"
            centerText={activeSection.title}
            centerActive
            leftActive={mobileDrawerOpen}
            rightActive={mobileDockDetent !== 'docked'}
            rightTitle={t.app.actions.expandQuickSettings}
            onToggleLeft={toggleLeftPanel}
            onToggleRight={() =>
              setMobileDockDetent((d) => (d === 'docked' ? 'half' : 'docked'))
            }
            right={
              <>
                <VlIconButton
                  icon="globe"
                  morphOnHover
                  title={`${t.app.actions.cycleLocale} (${locale})`}
                  onClick={() => cycleLocale(false)}
                />
                <VlIconButton
                  icon={resolvedTheme === 'dark' ? 'sun' : 'moon'}
                  morphOnHover
                  title={t.app.actions.toggleTheme}
                  onClick={(e) => toggleTheme(e.nativeEvent)}
                />
              </>
            }
          />

          <div className="mobile-stage">
            <VlSnapPager
              className="center-scroll"
              value={activeSectionId}
              pages={['overview', 'gestures', 'buttons']}
              direction={mobileSlideDirection}
              transition="fade"
              ariaLabel={t.app.panels.mobilePagerAria}
            >
              {({ pageId }) => (
                <VlScrollArea className="center-scroll">
                  <div className="center-pad mobile">{renderView(pageId)}</div>
                </VlScrollArea>
              )}
            </VlSnapPager>

            <VlDockSheet
              detent={mobileDockDetent}
              onDetentChange={setMobileDockDetent}
              navItems={mobileDockItems}
              activeNav={activeMobileDockId}
              onActiveNavChange={openSection}
              title={activeSection.title}
              badge={getLocalizedPaletteName(activePalette.id, activePalette.name)}
              icon="compass"
            >
              <div className="setting-stack" style={{ padding: 12 }}>
                <VlSegmentedControl
                  value={localePreference}
                  options={localeSegOpts}
                  variant="morph-grid"
                  columns={2}
                  onChange={(v) => setLocale(v)}
                />
                <VlPalettePicker compact />
              </div>
            </VlDockSheet>
          </div>
        </VlPushDrawer>
      ) : (
        /* DESKTOP / DUAL-PANE WORKBENCH DEMO SHELL */
        <div className="demo-shell shape-rect">
          <VlTitleBar
            mode={isDual ? 'tablet' : 'desktop'}
            brandName="VALENCE UI"
            brandTag="COMPONENT SHOWCASE"
            centerText={`${activeSection.subtitle} / ${activeSection.title}`}
            centerActive
            leftActive={leftShown}
            rightActive={rightShown}
            onToggleLeft={toggleLeftPanel}
            onToggleRight={toggleRightPanel}
            right={
              <>
                <VlIconButton
                  icon="globe"
                  size="sm"
                  morphOnHover
                  title={`${t.app.actions.cycleLocale} (${locale})`}
                  onClick={() => cycleLocale(false)}
                />
                <VlIconButton
                  icon={resolvedTheme === 'dark' ? 'sun' : 'moon'}
                  size="sm"
                  morphOnHover
                  title={t.app.actions.toggleTheme}
                  onClick={(e) => toggleTheme(e.nativeEvent)}
                />
                <VlIconButton
                  icon="palette"
                  size="sm"
                  tone={accentScheme === 'swapped' ? 'secondary' : 'primary'}
                  active={accentScheme === 'swapped'}
                  title={t.app.actions.swapAccent}
                  onClick={(e) => toggleAccent(e.nativeEvent)}
                />
                <VlIconButton
                  icon="panel-left"
                  size="sm"
                  tone="primary"
                  active={leftShown}
                  title={t.app.actions.toggleLeftSidebar}
                  onClick={toggleLeftPanel}
                />
                <VlIconButton
                  icon="panel-right"
                  size="sm"
                  tone="secondary"
                  active={rightShown}
                  title={t.app.actions.toggleRightInspector}
                  onClick={toggleRightPanel}
                />
              </>
            }
          />

          <VlSplitPane
            leftWidth={leftWidth}
            onLeftWidthChange={setLeftWidth}
            rightWidth={rightWidth}
            onRightWidthChange={setRightWidth}
            dualSideRatio={dualSideRatio}
            onDualSideRatioChange={setDualSideRatio}
            leftVisible={leftShown}
            rightVisible={rightShown}
            dualMode={isDual}
            activity={
              <VlActivityBar
                items={topActivityItems}
                bottomItems={bottomActivityItems}
                value={activitySection}
                activeVisible={leftShown}
                onSelect={onActivitySelect}
              />
            }
            left={
              <div key={`left-${activitySection}`} className={`demo-panel-anim ${sidebarAnimClass}`}>
                {activitySection === 'catalog' ? (
                  <VlPanel
                    title={t.app.panels.leftCatalogTitle}
                    badge={t.app.panels.leftCatalogBadge}
                    padded
                  >
                    <VlSideNav groups={navGroups} activeId={activeSectionId} onSelect={onSelectNav} />
                  </VlPanel>
                ) : activitySection === 'search' ? (
                  <VlPanel title={t.app.panels.leftSearchTitle} badge="SEARCH" padded>
                    {renderSearchPanelContent(t.app.panels.leftSearchPlaceholder)}
                  </VlPanel>
                ) : (
                  <VlPanel title={t.app.panels.leftSettingsTitle} badge="TOKENS" padded>
                    {renderSettingsStack()}
                  </VlPanel>
                )}
              </div>
            }
            center={
              <>
                <VlTabBar
                  tabs={openTabs}
                  activeId={activeSectionId}
                  onSelect={openSection}
                  onClose={closeTab}
                  actions={
                    openTabs.length > 1 ? (
                      <VlButton size="xs" shape="pill" onClick={closeOtherTabs}>
                        {t.app.actions.cleanTabs}
                      </VlButton>
                    ) : undefined
                  }
                />

                <VlBreadcrumb
                  items={[
                    { label: 'ValanceUI', to: 'overview' },
                    { label: activeSection.group },
                    { label: activeSection.title, active: true },
                  ]}
                  onNavigate={(item) => {
                    if (item.to) openSection(item.to)
                  }}
                  trailing={
                    <VlBadge tone="secondary" size="xs">
                      {activeSection.subtitle}
                    </VlBadge>
                  }
                />

                <VlScrollArea className="center-scroll">
                  <div className="center-pad">
                    <div key={activeSectionId} className={desktopViewAnimClass}>
                      {renderView(activeSectionId)}
                    </div>
                  </div>
                </VlScrollArea>
              </>
            }
            right={
              <VlPanel title={t.app.inspector.panelTitle} badge="LIVE SPEC" headerBorder padded>
                <div className="insp-stack">
                  <VlCard
                    title={t.app.inspector.currentModuleCard}
                    accentSide="left"
                    accentTone="primary"
                    surface="elevated"
                    padding="sm"
                  >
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

                  <VlCard
                    title={t.app.inspector.themeStateCard}
                    accentSide="left"
                    accentTone="secondary"
                    surface="elevated"
                    padding="sm"
                  >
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
                      <code>
                        {activeLocaleDisplayLabel} ({locale})
                      </code>
                    </div>
                    <div className="insp-kv">
                      <span>{t.app.inspector.openTabs}</span>
                      <strong>{t.app.inspector.tabCountUnit(openTabs.length)}</strong>
                    </div>
                  </VlCard>

                  <VlButton
                    variant="primary"
                    icon="gesture"
                    block
                    onClick={() => openSection('gestures')}
                  >
                    {t.app.actions.goGesturesLab}
                  </VlButton>
                </div>
              </VlPanel>
            }
          />

          <VlStatusBar
            brand="VALENCE UI"
            left={
              <>
                <VlBadge tone="secondary" size="xs">
                  v1.0.0
                </VlBadge>
                <span>@mizauka/valance-ui/react</span>
                <span className="st-muted">{t.app.statusBar.tabsCount(openTabs.length)}</span>
              </>
            }
            right={
              <>
                <VlBadge tone="primary" size="xs">
                  {activeSection.subtitle}
                </VlBadge>
                <span>
                  {t.app.statusBar.themeLabel(
                    resolvedTheme,
                    resolvedTheme === 'light' ? activeLightBgHex : activeDarkBgHex,
                  )}
                </span>
              </>
            }
          />
        </div>
      )}

      <VlCommandPalette
        open={cmdPaletteOpen}
        onOpenChange={setCmdPaletteOpen}
        items={commandItems}
        enableHotkey
        onSelect={(item) => openSection(item.id)}
      />
      <VlToast />
    </>
  )
}
