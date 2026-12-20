import './LayoutGesturesView.css'
import { useMemo, useRef, useState } from 'react'
import {
  VlActivityBar,
  VlBadge,
  VlBottomDock,
  VlButton,
  VlCard,
  VlDockSheet,
  VlEmptyState,
  VlPullRefresh,
  VlPushDrawer,
  VlScrollArea,
  VlSegmentedControl,
  VlSideNav,
  VlSlider,
  VlSplitPane,
  VlTitleBar,
  useToast,
  type ActivityBarItem,
  type BottomDockItem,
  type DockSheetDetent,
  type DockSheetMorphState,
  type SegmentOption,
  type SideNavGroup,
} from '@mizauka/valance-ui/react'
import { useDemoI18n } from '../i18n'

const NUMBERS_14 = Array.from({ length: 14 }, (_, i) => i + 1)
const NUMBERS_5 = [1, 2, 3, 4, 5]
const NUMBERS_4 = [1, 2, 3, 4]

export default function LayoutGesturesView() {
  const { t } = useDemoI18n()
  const toast = useToast()

  const [isRefreshing, setIsRefreshing] = useState(false)
  const [refreshCount, setRefreshCount] = useState(0)
  const refreshCountRef = useRef(0)

  const handlePullRefresh = () => {
    if (isRefreshing) return
    setIsRefreshing(true)
    window.setTimeout(() => {
      refreshCountRef.current += 1
      const next = refreshCountRef.current
      setRefreshCount(next)
      setIsRefreshing(false)
      toast.success(t.gestures.pullToast(next))
    }, 1100)
  }

  // Lab 1: Bidirectional Push Drawer State
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false)
  const [drawerWidth, setDrawerWidth] = useState(236)
  const [drawerDragState, setDrawerDragState] = useState({
    progress: 0,
    rightProgress: 0,
    isDragging: false,
    velocity: 0,
  })
  const [drawerAct, setDrawerAct] = useState('files')
  const [drawerDoc, setDrawerDoc] = useState('s1')
  const [rightInspectorMode, setRightInspectorMode] = useState<'layout' | 'tokens'>('layout')

  const rightInspectorOpts = useMemo<SegmentOption<'layout' | 'tokens'>[]>(
    () => [
      { value: 'layout', label: t.gestures.rightInspectorOpts.layout },
      { value: 'tokens', label: t.gestures.rightInspectorOpts.tokens },
    ],
    [t],
  )

  const drawerActItems = useMemo<ActivityBarItem[]>(
    () => [
      { id: 'files', icon: 'files', label: t.gestures.drawerActItems.files },
      { id: 'search', icon: 'search', label: t.gestures.drawerActItems.search },
    ],
    [t],
  )
  const drawerActBottom = useMemo<ActivityBarItem[]>(
    () => [{ id: 'settings', icon: 'settings', label: t.gestures.drawerActBottom.settings }],
    [t],
  )
  const drawerGroups = useMemo<SideNavGroup[]>(
    () => [
      {
        id: 'ch0',
        label: t.gestures.drawerGroup.label,
        badge: 'v2.0',
        defaultOpen: true,
        items: [
          { id: 's1', label: t.gestures.drawerGroup.s1, icon: 'doc', openDot: true },
          { id: 's2', label: t.gestures.drawerGroup.s2, icon: 'doc' },
          { id: 'full', label: t.gestures.drawerGroup.full, icon: 'book', tone: 'secondary' },
        ],
      },
    ],
    [t],
  )

  // Lab 2: Dock-to-Sheet + Unified Floating Nav State
  const [dockMode, setDockMode] = useState<'unified' | 'unified-flush' | 'floating-only'>('unified')
  const dockModeOpts = useMemo<SegmentOption<'unified' | 'unified-flush' | 'floating-only'>[]>(
    () => [
      { value: 'unified', label: t.gestures.dockModeOpts.unified },
      { value: 'unified-flush', label: t.gestures.dockModeOpts.unifiedFlush },
      { value: 'floating-only', label: t.gestures.dockModeOpts.floatingOnly },
    ],
    [t],
  )
  const dockNavItems = useMemo<BottomDockItem[]>(
    () => [
      { id: 'read', label: t.gestures.dockNavItems.read, icon: 'home' },
      { id: 'archive', label: t.gestures.dockNavItems.archive, icon: 'archive' },
      { id: 'about', label: t.gestures.dockNavItems.about, icon: 'user' },
    ],
    [t],
  )
  const [dockNavTab, setDockNavTab] = useState('read')
  const [dockNavDir, setDockNavDir] = useState<'left' | 'right'>('left')
  const dockSlideName = dockNavDir === 'left' ? 'dock-slide-left' : 'dock-slide-right'

  const switchDockNav = (next: string) => {
    const fromIdx = dockNavItems.findIndex((i) => i.id === dockNavTab)
    const toIdx = dockNavItems.findIndex((i) => i.id === next)
    setDockNavDir(toIdx >= fromIdx ? 'left' : 'right')
    setDockNavTab(next)
  }

  const [dockDetent, setDockDetent] = useState<DockSheetDetent>('docked')
  const [morphTelemetry, setMorphTelemetry] = useState<DockSheetMorphState>({
    detent: 'docked',
    height: 113,
    expandRatio: 0,
    morphFactor: 0,
    inset: 14,
    radius: 37,
    isDragging: false,
  })

  const detentOpts = useMemo<SegmentOption<DockSheetDetent>[]>(
    () => [
      { value: 'docked', label: t.gestures.detentOpts.docked },
      { value: 'half', label: t.gestures.detentOpts.half },
      { value: 'full', label: t.gestures.detentOpts.full },
    ],
    [t],
  )

  // Lab 3: Standalone Bottom Dock Sheet (Floating vs Edge-Flush, no bottom nav)
  const [soloSheetStyle, setSoloSheetStyle] = useState<'floating' | 'flush'>('floating')
  const soloSheetStyleOpts = useMemo<SegmentOption<'floating' | 'flush'>[]>(
    () => [
      { value: 'floating', label: t.gestures.soloStyleOpts.floating },
      { value: 'flush', label: t.gestures.soloStyleOpts.flush },
    ],
    [t],
  )
  const [soloSheetDetent, setSoloSheetDetent] = useState<DockSheetDetent>('docked')
  const [soloTelemetry, setSoloTelemetry] = useState<DockSheetMorphState>({
    detent: 'docked',
    height: 58,
    expandRatio: 0,
    morphFactor: 0,
    inset: 12,
    radius: 29,
    isDragging: false,
  })

  // Lab 4: SplitPane State
  const [splitLeftOpen, setSplitLeftOpen] = useState(true)
  const [splitRightOpen, setSplitRightOpen] = useState(true)
  const [splitLeftW, setSplitLeftW] = useState(200)
  const [splitRightW, setSplitRightW] = useState(190)

  return (
    <div className="v-gestures">
      <div className="labs-grid">
        {/* LAB 1: Bidirectional Squeeze / Push Drawer + 1:1 Gesture */}
        <VlCard
          title={t.gestures.lab1.title}
          subtitle={t.gestures.lab1.subtitle}
          accentSide="left"
          accentTone="primary"
          extra={
            <div style={{ display: 'flex', gap: 6 }}>
              <VlButton
                size="sm"
                variant={drawerOpen ? 'primary' : 'outline'}
                icon="panel-left"
                onClick={() => {
                  setRightDrawerOpen(false)
                  setDrawerOpen((v) => !v)
                }}
              >
                {t.gestures.lab1.leftBtn}
              </VlButton>
              <VlButton
                size="sm"
                variant={rightDrawerOpen ? 'secondary' : 'outline'}
                icon="panel-right"
                onClick={() => {
                  setDrawerOpen(false)
                  setRightDrawerOpen((v) => !v)
                }}
              >
                {t.gestures.lab1.rightBtn}
              </VlButton>
            </div>
          }
        >
          <div className="telemetry-bar shape-rect">
            <span>
              {t.gestures.lab1.activeLabel}:{' '}
              <strong>{rightDrawerOpen ? 'RIGHT' : drawerOpen ? 'LEFT' : 'CENTER'}</strong>
            </span>
            <span>
              {t.gestures.lab1.leftProgress}:{' '}
              <strong>{(drawerDragState.progress * 100).toFixed(0)}%</strong>
            </span>
            <span>
              {t.gestures.lab1.rightProgress}:{' '}
              <strong>{(drawerDragState.rightProgress * 100).toFixed(0)}%</strong>
            </span>
            <span>
              {t.gestures.lab1.velocityLabel}:{' '}
              <strong>{drawerDragState.velocity.toFixed(2)}</strong>
            </span>
          </div>

          <div className="slider-ctrl">
            <VlSlider
              value={drawerWidth}
              onChange={setDrawerWidth}
              min={200}
              max={276}
              label={t.gestures.lab1.drawerWidthLabel}
              unit="px"
            />
          </div>

          <div className="phone-stage shape-rect">
            <VlPushDrawer
              open={drawerOpen}
              onOpenChange={setDrawerOpen}
              rightOpen={rightDrawerOpen}
              onRightOpenChange={setRightDrawerOpen}
              drawerWidth={drawerWidth}
              contained
              onDragState={setDrawerDragState}
              drawer={
                <>
                  <VlActivityBar
                    value={drawerAct}
                    onChange={setDrawerAct}
                    items={drawerActItems}
                    bottomItems={drawerActBottom}
                    mobile
                  />
                  <div className="drawer-inner">
                    <div className="drawer-head">{t.gestures.lab1.leftDrawerHead}</div>
                    <VlSideNav
                      groups={drawerGroups}
                      activeId={drawerDoc}
                      onSelect={(id) => {
                        setDrawerDoc(id)
                        setDrawerOpen(false)
                      }}
                    />
                  </div>
                </>
              }
              rightDrawer={
                <div className="drawer-inner">
                  <div className="drawer-head">{t.gestures.lab1.rightDrawerHead}</div>
                  <VlSegmentedControl
                    value={rightInspectorMode}
                    onChange={setRightInspectorMode}
                    options={rightInspectorOpts}
                    size="sm"
                    surface="activity"
                  />
                  <div className="right-drawer-stack">
                    {rightInspectorMode === 'layout' ? (
                      <>
                        <div className="right-kv shape-rect">
                          <span>{t.gestures.lab1.rightWidthKey}</span>
                          <code>{drawerWidth}px</code>
                        </div>
                        <div className="right-kv shape-rect">
                          <span>{t.gestures.lab1.openGestureKey}</span>
                          <strong>{t.gestures.lab1.openGestureVal}</strong>
                        </div>
                        <div className="right-kv shape-rect">
                          <span>{t.gestures.lab1.closeGestureKey}</span>
                          <strong>{t.gestures.lab1.closeGestureVal}</strong>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="right-kv shape-rect">
                          <span>{t.gestures.lab1.pointerDriverKey}</span>
                          <code>pointer gesture</code>
                        </div>
                        <div className="right-kv shape-rect">
                          <span>{t.gestures.lab1.easingKey}</span>
                          <code>cubic-bezier</code>
                        </div>
                      </>
                    )}
                    <VlButton
                      size="sm"
                      variant="secondary"
                      block
                      onClick={() => setRightDrawerOpen(false)}
                    >
                      {t.gestures.lab1.collapseRightBtn}
                    </VlButton>
                  </div>
                </div>
              }
            >
              <VlTitleBar
                mode="mobile"
                centerText={t.gestures.lab1.phoneTitle}
                centerActive
                leftActive={drawerOpen}
                rightActive={rightDrawerOpen}
                rightIcon="panel-right"
                rightTitle={t.gestures.lab1.rightToggleTitle}
                onToggleLeft={() => {
                  setRightDrawerOpen(false)
                  setDrawerOpen((v) => !v)
                }}
                onToggleRight={() => {
                  setDrawerOpen(false)
                  setRightDrawerOpen((v) => !v)
                }}
              />

              <div className="phone-canvas" data-drawer-drag-zone="">
                <div className="gesture-banner shape-rect">
                  <strong>{t.gestures.lab1.bannerTitle}</strong>
                  <p>{t.gestures.lab1.bannerDesc}</p>
                </div>
                <p className="sample-p">{t.gestures.lab1.sampleText}</p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <VlButton
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      setRightDrawerOpen(false)
                      setDrawerOpen((v) => !v)
                    }}
                  >
                    {t.gestures.lab1.toggleLeftBtn}
                  </VlButton>
                  <VlButton
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setDrawerOpen(false)
                      setRightDrawerOpen((v) => !v)
                    }}
                  >
                    {t.gestures.lab1.toggleRightBtn}
                  </VlButton>
                </div>
              </div>
            </VlPushDrawer>
          </div>
        </VlCard>

        {/* LAB 2: Dock to Sheet + Unified Nav (Floating vs Flush) */}
        <VlCard
          title={t.gestures.lab2.title}
          subtitle={t.gestures.lab2.subtitle}
          accentSide="left"
          accentTone="secondary"
        >
          <div className="lab2-controls">
            <VlSegmentedControl
              value={dockMode}
              onChange={setDockMode}
              options={dockModeOpts}
              size="sm"
              surface="activity"
            />
            <VlSegmentedControl
              value={dockDetent}
              onChange={setDockDetent}
              options={detentOpts}
              size="sm"
              surface="activity"
            />
          </div>

          <div className="telemetry-bar shape-rect">
            <span>
              {t.gestures.lab2.heightLabel}: <strong>{morphTelemetry.height}px</strong>
            </span>
            <span>
              {t.gestures.lab2.morphRateLabel}:{' '}
              <strong>{(morphTelemetry.morphFactor * 100).toFixed(0)}%</strong>
            </span>
            <span>
              {t.gestures.lab2.insetLabel}: <strong>{morphTelemetry.inset}px</strong>
            </span>
            <span>
              {t.gestures.lab2.radiusLabel}: <strong>{morphTelemetry.radius}px</strong>
            </span>
          </div>

          <div className="phone-stage shape-rect" style={{ marginTop: 10 }}>
            <VlTitleBar
              mode="mobile"
              centerText={
                dockMode === 'unified'
                  ? t.gestures.lab2.centerTitleUnified(dockNavTab)
                  : dockMode === 'unified-flush'
                    ? t.gestures.lab2.centerTitleFlush(dockNavTab)
                    : t.gestures.lab2.centerTitleFloating
              }
              centerActive
              showLeftToggle={false}
              rightActive={dockDetent !== 'docked'}
              onToggleRight={() => setDockDetent((d) => (d === 'docked' ? 'half' : 'docked'))}
            />

            <div className="phone-canvas" style={{ flex: 1, position: 'relative' }}>
              <div key={dockNavTab} className={`gesture-banner shape-rect ${dockSlideName}`}>
                <strong>
                  {dockNavTab === 'read'
                    ? t.gestures.lab2.bannerRead
                    : dockNavTab === 'archive'
                      ? t.gestures.lab2.bannerArchive
                      : t.gestures.lab2.bannerAbout}
                </strong>
                <p>{t.gestures.lab2.bannerDesc}</p>
              </div>

              {dockMode !== 'floating-only' ? (
                <VlDockSheet
                  detent={dockDetent}
                  onDetentChange={setDockDetent}
                  navItems={dockNavItems}
                  activeNav={dockNavTab}
                  onActiveNavChange={switchDockNav}
                  floating={dockMode !== 'unified-flush'}
                  contained
                  title={t.gestures.lab2.sheetTitle}
                  badge={t.gestures.lab2.sheetBadge}
                  icon="sparkles"
                  onMorphState={setMorphTelemetry}
                  dockRight={
                    <VlBadge tone="primary" size="xs">
                      {(morphTelemetry.expandRatio * 100).toFixed(0)}%
                    </VlBadge>
                  }
                >
                  <div className="dock-sheet-demo-body">
                    <p>
                      {t.gestures.lab2.currentModeLabel}:{' '}
                      <strong>
                        {dockMode === 'unified-flush'
                          ? t.gestures.lab2.modeFlush
                          : t.gestures.lab2.modeFloating}
                      </strong>{' '}
                      · {dockDetent.toUpperCase()}
                    </p>
                    {NUMBERS_5.map((i) => (
                      <div key={i} className="comment-stub shape-rect">
                        <strong>{t.gestures.lab2.itemTitle(i)}</strong>
                        <span>{t.gestures.lab2.itemDesc}</span>
                      </div>
                    ))}
                  </div>
                </VlDockSheet>
              ) : (
                <VlBottomDock
                  value={dockNavTab}
                  onChange={switchDockNav}
                  items={dockNavItems}
                  contained
                  variant="capsule"
                />
              )}
            </div>
          </div>
        </VlCard>

        {/* LAB 3: Standalone Bottom Dock Sheet (Floating vs Edge Flush) */}
        <VlCard
          title={t.gestures.lab3.title}
          subtitle={t.gestures.lab3.subtitle}
          accentSide="left"
          accentTone="primary"
        >
          <div className="lab2-controls">
            <VlSegmentedControl
              value={soloSheetStyle}
              onChange={setSoloSheetStyle}
              options={soloSheetStyleOpts}
              size="sm"
              surface="activity"
            />
            <VlSegmentedControl
              value={soloSheetDetent}
              onChange={setSoloSheetDetent}
              options={detentOpts}
              size="sm"
              surface="activity"
            />
          </div>

          <div className="telemetry-bar shape-rect">
            <span>
              {t.gestures.lab3.styleLabel}:{' '}
              <strong>{soloSheetStyle === 'floating' ? 'FLOATING' : 'FLUSH'}</strong>
            </span>
            <span>
              {t.gestures.lab3.heightLabel}: <strong>{soloTelemetry.height}px</strong>
            </span>
            <span>
              {t.gestures.lab3.insetLabel}: <strong>{soloTelemetry.inset}px</strong>
            </span>
            <span>
              {t.gestures.lab3.radiusLabel}: <strong>{soloTelemetry.radius}px</strong>
            </span>
          </div>

          <div className="phone-stage shape-rect" style={{ marginTop: 10 }}>
            <VlTitleBar
              mode="mobile"
              centerText={
                soloSheetStyle === 'floating'
                  ? t.gestures.lab3.centerFloating
                  : t.gestures.lab3.centerFlush
              }
              centerActive
              showLeftToggle={false}
              rightActive={soloSheetDetent !== 'docked'}
              onToggleRight={() => setSoloSheetDetent((d) => (d === 'docked' ? 'half' : 'docked'))}
            />

            <div className="phone-canvas" style={{ flex: 1, position: 'relative' }}>
              <div className="gesture-banner shape-rect">
                <strong>
                  {soloSheetStyle === 'floating'
                    ? t.gestures.lab3.bannerFloatingTitle
                    : t.gestures.lab3.bannerFlushTitle}
                </strong>
                <p>
                  {soloSheetStyle === 'floating'
                    ? t.gestures.lab3.bannerFloatingDesc
                    : t.gestures.lab3.bannerFlushDesc}
                </p>
              </div>
              <p className="sample-p">{t.gestures.lab3.sampleText}</p>

              <VlDockSheet
                detent={soloSheetDetent}
                onDetentChange={setSoloSheetDetent}
                floating={soloSheetStyle === 'floating'}
                contained
                title={t.gestures.lab3.sheetTitle}
                badge={t.gestures.lab3.sheetBadge}
                icon="comment"
                onMorphState={setSoloTelemetry}
                dockRight={
                  <VlBadge tone="primary" size="xs">
                    42%
                  </VlBadge>
                }
              >
                <div className="dock-sheet-demo-body">
                  <VlEmptyState
                    compact
                    title={t.gestures.lab3.emptyTitle}
                    description={t.gestures.lab3.emptyDesc}
                  />
                  {NUMBERS_4.map((i) => (
                    <div key={i} className="comment-stub shape-rect">
                      <strong>{t.gestures.lab3.commentTitle(i)}</strong>
                      <span>{t.gestures.lab3.commentDesc}</span>
                    </div>
                  ))}
                </div>
              </VlDockSheet>
            </div>
          </div>
        </VlCard>
      </div>

      {/* LAB 4: SplitPane + WinUI ScrollArea */}
      <VlCard
        title={t.gestures.splitLab.title}
        subtitle={t.gestures.splitLab.subtitle}
        accentSide="top"
        accentTone="primary"
        extra={
          <div style={{ display: 'flex', gap: 6 }}>
            <VlButton
              size="xs"
              variant={splitLeftOpen ? 'primary' : 'neutral'}
              onClick={() => setSplitLeftOpen((v) => !v)}
            >
              {t.gestures.splitLab.leftBtn}
            </VlButton>
            <VlButton
              size="xs"
              variant={splitRightOpen ? 'secondary' : 'neutral'}
              onClick={() => setSplitRightOpen((v) => !v)}
            >
              {t.gestures.splitLab.rightBtn}
            </VlButton>
          </div>
        }
      >
        <div className="split-lab-stage shape-rect">
          <VlSplitPane
            leftWidth={splitLeftW}
            onLeftWidthChange={setSplitLeftW}
            rightWidth={splitRightW}
            onRightWidthChange={setSplitRightW}
            leftVisible={splitLeftOpen}
            rightVisible={splitRightOpen}
            minLeftWidth={140}
            minRightWidth={140}
            minCenterWidth={180}
            activityBarWidth={0}
            left={
              <div className="split-col-demo">
                <strong>{t.gestures.splitLab.leftPanel(splitLeftW)}</strong>
                <p>{t.gestures.splitLab.leftDesc}</p>
              </div>
            }
            center={
              <VlScrollArea className="split-scroll-demo">
                <div className="split-scroll-inner">
                  <strong>{t.gestures.splitLab.centerTitle}</strong>
                  {NUMBERS_14.map((n) => (
                    <p key={n} className="scroll-line">
                      {t.gestures.splitLab.scrollLine(n)}
                    </p>
                  ))}
                </div>
              </VlScrollArea>
            }
            right={
              <div className="split-col-demo">
                <strong>{t.gestures.splitLab.rightPanel(splitRightW)}</strong>
                <p>{t.gestures.splitLab.rightDesc}</p>
              </div>
            }
          />
        </div>
      </VlCard>

      {/* LAB 5: M3E Pull-to-Refresh */}
      <VlCard
        title={t.gestures.pullLab.title}
        subtitle={t.gestures.pullLab.subtitle}
        accentSide="left"
        accentTone="secondary"
        extra={
          <VlButton
            size="xs"
            variant="secondary"
            shape="pill"
            icon="refresh"
            loading={isRefreshing}
            onClick={handlePullRefresh}
          >
            {t.gestures.pullLab.triggerBtn(refreshCount)}
          </VlButton>
        }
      >
        <div className="pull-lab-box shape-rect">
          <VlPullRefresh refreshing={isRefreshing} tone="primary" onRefresh={handlePullRefresh}>
            <div className="pull-lab-list">
              {NUMBERS_4.map((idx) => (
                <div key={idx} className="comment-stub shape-rect">
                  <strong>{t.gestures.pullLab.itemTitle(refreshCount * 4 + idx)}</strong>
                  <span>{t.gestures.pullLab.itemDesc}</span>
                </div>
              ))}
            </div>
          </VlPullRefresh>
        </div>
      </VlCard>
    </div>
  )
}
