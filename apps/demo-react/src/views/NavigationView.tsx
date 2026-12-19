import './NavigationView.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  VlActivityBar,
  VlBadge,
  VlBottomDock,
  VlBreadcrumb,
  VlButton,
  VlCard,
  VlNavRail,
  VlPagination,
  VlSideNav,
  VlStatusBar,
  VlSteps,
  VlSwitch,
  VlTabBar,
  VlTabs,
  VlTitleBar,
  type ActivityBarItem,
  type BottomDockItem,
  type NavRailItem,
  type SideNavGroup,
  type StepItem,
  type TabBarItem,
  type TabOption,
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from '../i18n'

export default function NavigationView() {
  const { t } = useDemoI18n()

  const [actActive, setActActive] = useState('explorer')
  const [actExpanded, setActExpanded] = useState(false)
  const actTopItems = useMemo<ActivityBarItem[]>(
    () => [
      { id: 'explorer', icon: 'files', label: t.navigation.actTop.explorer },
      { id: 'search', icon: 'search', label: t.navigation.actTop.search, badge: 3 },
      { id: 'plans', icon: 'calendar', label: t.navigation.actTop.plans },
    ],
    [t],
  )
  const actCenterItems = useMemo<ActivityBarItem[]>(
    () => [
      { id: 'lab', icon: 'flask', label: t.navigation.actCenter.lab },
      { id: 'clock', icon: 'clock', label: t.navigation.actCenter.clock },
    ],
    [t],
  )
  const actBottomItems = useMemo<ActivityBarItem[]>(
    () => [
      {
        id: 'comment',
        icon: 'comment',
        label: t.navigation.actBottom.comment,
        tone: 'secondary',
        active: true,
      },
      { id: 'settings', icon: 'settings', label: t.navigation.actBottom.settings },
    ],
    [t],
  )

  const [sideActive, setSideActive] = useState('ch1-s2')
  const sideGroups = useMemo<SideNavGroup[]>(
    () => [
      {
        id: 'ch0',
        label: t.navigation.sideGroups.ch0.label,
        badge: 'v2.1',
        meta: t.navigation.sideGroups.ch0.meta,
        defaultOpen: true,
        items: [
          {
            id: 'ch0-s1',
            label: t.navigation.sideGroups.ch0.s1,
            icon: 'doc',
            openDot: true,
            meta: '3.2k',
          },
          {
            id: 'ch0-full',
            label: t.navigation.sideGroups.ch0.full,
            icon: 'book',
            tone: 'secondary',
            meta: '12k',
          },
        ],
      },
      {
        id: 'ch1',
        label: t.navigation.sideGroups.ch1.label,
        badge: 'v1.4',
        meta: t.navigation.sideGroups.ch1.meta,
        defaultOpen: true,
        items: [
          { id: 'ch1-s1', label: t.navigation.sideGroups.ch1.s1, icon: 'doc', meta: '4.1k' },
          {
            id: 'ch1-s2',
            label: t.navigation.sideGroups.ch1.s2,
            icon: 'doc',
            openDot: true,
            meta: '5.6k',
          },
        ],
      },
    ],
    [t],
  )

  const [dockCapsuleTab, setDockCapsuleTab] = useState('curve')
  const [dockBarTab, setDockBarTab] = useState('home')
  const [railCapsuleTab, setRailCapsuleTab] = useState('curve')
  const [railBarTab, setRailBarTab] = useState('home')

  const capsuleItems = useMemo<BottomDockItem[]>(
    () => [
      { id: 'curve', label: t.navigation.dockItems.curve, icon: 'curve' },
      { id: 'records', label: t.navigation.dockItems.records, icon: 'clock', badge: 4 },
      { id: 'calibration', label: t.navigation.dockItems.calibration, icon: 'biotech' },
    ],
    [t],
  )
  const railCapsuleItems: NavRailItem[] = capsuleItems

  const barItems = useMemo<BottomDockItem[]>(
    () => [
      { id: 'home', label: t.navigation.barItems.home, icon: 'home' },
      { id: 'explore', label: t.navigation.barItems.explore, icon: 'compass' },
      { id: 'archive', label: t.navigation.barItems.archive, icon: 'archive' },
      { id: 'user', label: t.navigation.barItems.user, icon: 'user' },
    ],
    [t],
  )
  const railBarItems: NavRailItem[] = barItems

  const [demoTabs, setDemoTabs] = useState<TabBarItem[]>(() => [
    { id: 'curve', title: t.navigation.initialTabs.curve, subtitle: 'PK', icon: 'curve', pinned: true },
    { id: 'ev', title: 'Estradiol Valerate', subtitle: 'HRT', icon: 'flask', tone: 'secondary' },
    { id: 'plan', title: t.navigation.initialTabs.plan, subtitle: 'PLAN', icon: 'calendar', tone: 'secondary' },
  ])
  const [activeTabId, setActiveTabId] = useState('curve')
  const tabSeqRef = useRef(1)

  useEffect(() => {
    setDemoTabs((prev) =>
      prev.map((tab) => {
        if (tab.id === 'curve') return { ...tab, title: t.navigation.initialTabs.curve }
        if (tab.id === 'plan') return { ...tab, title: t.navigation.initialTabs.plan }
        return tab
      }),
    )
  }, [t.navigation.initialTabs.curve, t.navigation.initialTabs.plan])

  const addDemoTab = () => {
    const num = tabSeqRef.current++
    const id = `doc-${num}`
    setDemoTabs((prev) => [
      ...prev,
      {
        id,
        title: t.navigation.newTabTitle(num),
        subtitle: 'DOC',
        icon: 'doc',
      },
    ])
    setActiveTabId(id)
  }

  const closeDemoTab = (id: string) => {
    setDemoTabs((prev) => {
      const next = prev.filter((item) => item.id !== id)
      if (activeTabId === id) {
        setActiveTabId(next[0]?.id ?? '')
      }
      return next
    })
  }

  const [subTab, setSubTab] = useState<'calibration' | 'inspector' | 'logs'>('calibration')
  const subTabItems = useMemo<TabOption<'calibration' | 'inspector' | 'logs'>[]>(
    () => [
      { value: 'calibration', label: t.navigation.subTabs.calibration, icon: 'biotech', badge: 2 },
      { value: 'inspector', label: t.navigation.subTabs.inspector, icon: 'sliders' },
      { value: 'logs', label: t.navigation.subTabs.logs, icon: 'terminal' },
    ],
    [t],
  )

  const [currentPage, setCurrentPage] = useState(3)
  const [currentStep, setCurrentStep] = useState(1)
  const demoSteps = useMemo<StepItem[]>(
    () => [
      { id: 1, title: t.navigation.steps.step1Title, description: t.navigation.steps.step1Desc },
      { id: 2, title: t.navigation.steps.step2Title, description: t.navigation.steps.step2Desc },
      { id: 3, title: t.navigation.steps.step3Title, description: t.navigation.steps.step3Desc },
    ],
    [t],
  )

  return (
    <div className="v-nav">
      {/* 1. Two Distinct Side Navigation Paradigms */}
      <div className="two-col">
        <VlCard
          title={t.navigation.actCardTitle}
          subtitle={t.navigation.actCardSubtitle}
          accentSide="left"
          accentTone="primary"
          extra={
            <VlSwitch
              checked={actExpanded}
              onChange={setActExpanded}
              size="sm"
              label={t.navigation.actExpandSwitch}
            />
          }
        >
          <div className="rail-stage shape-rect">
            <VlActivityBar
              value={actActive}
              onChange={setActActive}
              items={actTopItems}
              centerItems={actCenterItems}
              bottomItems={actBottomItems}
              expanded={actExpanded}
            />
            <div className="rail-preview">
              <strong>{t.navigation.actCurrentSection(actActive)}</strong>
              <p>{t.navigation.actCardBody}</p>
            </div>
          </div>
        </VlCard>

        <VlCard
          title={t.navigation.sideCardTitle}
          subtitle={t.navigation.sideCardSubtitle}
          accentSide="left"
          accentTone="secondary"
        >
          <div className="sidenav-stage shape-rect">
            <VlSideNav
              groups={sideGroups}
              activeId={sideActive}
              onSelect={(id) => setSideActive(id)}
            />
          </div>
        </VlCard>
      </div>

      {/* 1b. Vertical Gesture Navigation Rail */}
      <VlCard
        title={t.navigation.railCardTitle}
        subtitle={t.navigation.railCardSubtitle}
        accentSide="left"
        accentTone="secondary"
      >
        <div className="two-col">
          <div className="vrail-frame shape-rect">
            <VlNavRail
              value={railCapsuleTab}
              onChange={setRailCapsuleTab}
              items={railCapsuleItems}
              variant="capsule"
              contained
            />
            <div className="rail-preview">
              <strong>{t.navigation.railCapsuleTitle}</strong>
              <p>{t.navigation.railCapsuleDesc}</p>
              <VlBadge tone="primary">{t.navigation.selectedBadge(railCapsuleTab)}</VlBadge>
            </div>
          </div>

          <div className="vrail-frame shape-rect">
            <VlNavRail
              value={railBarTab}
              onChange={setRailBarTab}
              items={railBarItems}
              variant="bar"
              contained
            />
            <div className="rail-preview">
              <strong>{t.navigation.railBarTitle}</strong>
              <p>{t.navigation.railBarDesc}</p>
              <VlBadge tone="secondary">{t.navigation.selectedBadge(railBarTab)}</VlBadge>
            </div>
          </div>
        </div>
      </VlCard>

      {/* 2. Bottom Navigation Bars */}
      <VlCard title={t.navigation.dockCardTitle} accentSide="top" accentTone="primary">
        <div className="two-col">
          <div className="dock-frame shape-rect">
            <div className="dock-frame-body">
              <strong>{t.navigation.dockCapsuleTitle}</strong>
              <p>{t.navigation.dockCapsuleDesc}</p>
              <VlBadge tone="primary">{t.navigation.selectedBadge(dockCapsuleTab)}</VlBadge>
            </div>
            <VlBottomDock
              value={dockCapsuleTab}
              onChange={setDockCapsuleTab}
              items={capsuleItems}
              variant="capsule"
              contained
            />
          </div>

          <div className="dock-frame shape-rect">
            <div className="dock-frame-body">
              <strong>{t.navigation.dockBarTitle}</strong>
              <p>{t.navigation.dockBarDesc}</p>
              <VlBadge tone="secondary">{t.navigation.selectedBadge(dockBarTab)}</VlBadge>
            </div>
            <VlBottomDock
              value={dockBarTab}
              onChange={setDockBarTab}
              items={barItems}
              variant="bar"
              contained
            />
          </div>
        </div>
      </VlCard>

      {/* 3. TabBar, Tabs, Breadcrumb, Pagination */}
      <VlCard title={t.navigation.tabsCardTitle} accentSide="left" accentTone="secondary">
        <div className="nav-stack">
          <div className="demo-box shape-rect">
            <VlTabBar
              tabs={demoTabs}
              activeId={activeTabId}
              onSelect={setActiveTabId}
              onClose={closeDemoTab}
              actions={
                <VlButton size="xs" variant="primary" icon="plus" onClick={addDemoTab}>
                  {t.navigation.addTabBtn}
                </VlButton>
              }
            />
          </div>

          <div className="demo-box shape-rect">
            <VlTabs
              value={subTab}
              onChange={setSubTab}
              items={subTabItems}
              tone="secondary"
              extra={
                <VlBadge tone="secondary" size="xs">
                  TAB: {subTab}
                </VlBadge>
              }
            />
          </div>

          <div className="demo-box shape-rect">
            <VlBreadcrumb
              items={[
                { label: 'ValanceUI', to: '/' },
                { label: t.navigation.breadcrumbRoot, to: '/nav' },
                { label: t.navigation.breadcrumbLeaf, active: true },
              ]}
              trailing={
                <VlBadge tone="primary" size="xs">
                  v1.0.0
                </VlBadge>
              }
            />
          </div>

          <div className="pager-row">
            <VlPagination page={currentPage} onChange={setCurrentPage} totalPages={12} />
          </div>
        </div>
      </VlCard>

      {/* 4. TitleBar & StatusBar */}
      <VlCard title={t.navigation.titleStatusCardTitle} surface="surface">
        <div className="demo-box shape-rect">
          <VlTitleBar
            brandName="VALENCE"
            brandTag="DEMO"
            centerText={t.navigation.titleBarCenter}
            centerActive
            leftActive
          />
          <div className="mini-gap" />
          <VlStatusBar
            brand="VALENCE"
            left={
              <>
                <VlBadge tone="secondary" size="xs">
                  v1.0
                </VlBadge>
                <span>/components/navigation</span>
              </>
            }
            right={
              <>
                <VlBadge tone="primary" size="xs">
                  {t.navigation.progressBadge}
                </VlBadge>
                <span>100% Flat</span>
              </>
            }
          />
        </div>
      </VlCard>

      {/* 5. Steps Workflow Progress */}
      <VlCard
        title={t.navigation.stepsCardTitle}
        accentSide="left"
        accentTone="primary"
        extra={
          <div style={{ display: 'flex', gap: 6 }}>
            <VlButton
              size="xs"
              variant="outline"
              disabled={currentStep <= 0}
              onClick={() => setCurrentStep((s) => Math.max(0, s - 1))}
            >
              {t.navigation.prevStep}
            </VlButton>
            <VlButton
              size="xs"
              variant="primary"
              disabled={currentStep >= demoSteps.length - 1}
              onClick={() => setCurrentStep((s) => Math.min(demoSteps.length - 1, s + 1))}
            >
              {t.navigation.nextStep}
            </VlButton>
          </div>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <VlSteps current={currentStep} onChange={setCurrentStep} items={demoSteps} clickable />
          <VlSteps
            current={currentStep}
            onChange={setCurrentStep}
            items={demoSteps}
            direction="vertical"
            tone="secondary"
            clickable
          />
        </div>
      </VlCard>
    </div>
  )
}
