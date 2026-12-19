import { useState } from 'react'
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
  VlTabBar,
  VlTabs,
  VlTitleBar,
  VlWindowControls,
  type ActivityBarGroup,
  type BottomDockItem,
  type NavRailItem,
  type SideNavGroup,
  type TabBarItem,
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from '../i18n'

export function NavigationView() {
  const { t } = useDemoI18n()

  const [actId, setActId] = useState('explorer')
  const [sideId, setSideId] = useState('s1')
  const [railId, setRailId] = useState('curve')
  const [dockId, setDockId] = useState('curve')
  const [flushId, setFlushId] = useState('home')
  const [tabs, setTabs] = useState<TabBarItem[]>([
    { id: 'curve', title: t.navigation.initialTabs.curve, icon: 'activity', pinned: true },
    { id: 'plan', title: t.navigation.initialTabs.plan, icon: 'calendar', closable: true },
  ])
  const [activeTab, setActiveTab] = useState('curve')
  const [subTab, setSubTab] = useState<'cal' | 'insp' | 'log'>('cal')
  const [page, setPage] = useState(2)
  const [step, setStep] = useState(1)

  const actGroups: ActivityBarGroup[] = [
    {
      id: 'top',
      align: 'top',
      items: [
        { id: 'explorer', label: t.navigation.actTop.explorer, icon: 'files' },
        { id: 'search', label: t.navigation.actTop.search, icon: 'search' },
        { id: 'plans', label: t.navigation.actTop.plans, icon: 'calendar', badge: 2 },
      ],
    },
    {
      id: 'center',
      align: 'center',
      items: [
        { id: 'lab', label: t.navigation.actCenter.lab, icon: 'flask' },
        { id: 'clock', label: t.navigation.actCenter.clock, icon: 'clock' },
      ],
    },
    {
      id: 'bottom',
      align: 'bottom',
      items: [
        { id: 'comment', label: t.navigation.actBottom.comment, icon: 'message' },
        { id: 'settings', label: t.navigation.actBottom.settings, icon: 'settings' },
      ],
    },
  ]

  const sideGroups: SideNavGroup[] = [
    {
      id: 'ch0',
      label: t.navigation.sideGroups.ch0.label,
      items: [
        { id: 's1', label: t.navigation.sideGroups.ch0.s1, icon: 'file-text', openDot: true },
        { id: 'full', label: t.navigation.sideGroups.ch0.full, icon: 'book', badge: '2.4k' },
      ],
    },
    {
      id: 'ch1',
      label: t.navigation.sideGroups.ch1.label,
      items: [
        { id: 'c1', label: t.navigation.sideGroups.ch1.s1, icon: 'activity', tone: 'secondary' },
        { id: 'c2', label: t.navigation.sideGroups.ch1.s2, icon: 'sliders' },
      ],
    },
  ]

  const dockItems: BottomDockItem[] = [
    { id: 'curve', label: t.navigation.dockItems.curve, icon: 'activity' },
    { id: 'records', label: t.navigation.dockItems.records, icon: 'clock' },
    { id: 'calibration', label: t.navigation.dockItems.calibration, icon: 'sliders' },
  ]

  const flushItems: BottomDockItem[] = [
    { id: 'home', label: t.navigation.barItems.home, icon: 'compass' },
    { id: 'explore', label: t.navigation.barItems.explore, icon: 'search' },
    { id: 'archive', label: t.navigation.barItems.archive, icon: 'layers', badge: 3 },
    { id: 'user', label: t.navigation.barItems.user, icon: 'user' },
  ]

  const railItems: NavRailItem[] = dockItems

  return (
    <div className="demo-view">
      <div className="demo-grid-2">
        <VlCard>
          <div className="demo-section-title">
            <span>{t.navigation.actCardTitle}</span>
            <VlBadge tone="primary">{t.navigation.actCurrentSection(actId)}</VlBadge>
          </div>
          <div style={{ display: 'flex', height: 260, border: '1px solid var(--divider-hairline)' }}>
            <VlActivityBar activeId={actId} groups={actGroups} onSelect={setActId} />
            <div style={{ padding: 14, flex: 1 }}>
              <p className="demo-muted" style={{ marginTop: 0 }}>{t.navigation.actCardBody}</p>
            </div>
          </div>
        </VlCard>

        <VlCard>
          <div className="demo-section-title">
            <span>{t.navigation.sideCardTitle}</span>
            <VlBadge tone="secondary">{sideId}</VlBadge>
          </div>
          <div style={{ border: '1px solid var(--divider-hairline)', background: 'var(--bg-sidebar)' }}>
            <VlSideNav groups={sideGroups} activeId={sideId} onSelect={setSideId} />
          </div>
        </VlCard>
      </div>

      <VlCard>
        <div className="demo-section-title">
          <span>{t.navigation.railCardTitle}</span>
          <VlBadge tone="primary">{t.navigation.selectedBadge(railId)}</VlBadge>
        </div>
        <div className="demo-row" style={{ alignItems: 'stretch', gap: 16 }}>
          <div style={{ border: '1px solid var(--divider-hairline)' }}>
            <VlNavRail items={railItems} activeId={railId} onSelect={setRailId} showLabels />
          </div>
          <div className="demo-col" style={{ flex: 1 }}>
            <strong>{t.navigation.railCapsuleTitle}</strong>
            <span className="demo-muted">{t.navigation.railCapsuleDesc}</span>
            <strong style={{ marginTop: 8 }}>{t.navigation.railBarTitle}</strong>
            <span className="demo-muted">{t.navigation.railBarDesc}</span>
          </div>
        </div>
      </VlCard>

      <VlCard className="demo-col" style={{ gap: 14 }}>
        <div className="demo-section-title" style={{ marginBottom: 0 }}>
          <span>{t.navigation.dockCardTitle}</span>
          <VlBadge tone="secondary">Scrubbable</VlBadge>
        </div>
        <div className="demo-grid-2">
          <div className="demo-col">
            <strong>{t.navigation.dockCapsuleTitle}</strong>
            <span className="demo-muted">{t.navigation.dockCapsuleDesc}</span>
            <VlBottomDock items={dockItems} activeId={dockId} dockStyle="floating" onSelect={setDockId} />
          </div>
          <div className="demo-col">
            <strong>{t.navigation.dockBarTitle}</strong>
            <span className="demo-muted">{t.navigation.dockBarDesc}</span>
            <div style={{ border: '1px solid var(--divider-hairline)' }}>
              <VlBottomDock items={flushItems} activeId={flushId} dockStyle="flush" onSelect={setFlushId} />
            </div>
          </div>
        </div>
      </VlCard>

      <VlCard className="demo-col" style={{ gap: 12 }}>
        <div className="demo-section-title" style={{ marginBottom: 0 }}>
          <span>{t.navigation.tabsCardTitle}</span>
          <VlButton
            size="xs"
            variant="primary-soft"
            icon="plus"
            onClick={() => {
              const id = `tab-${tabs.length + 1}`
              setTabs((prev) => [...prev, { id, title: t.navigation.newTabTitle(prev.length + 1), closable: true }])
              setActiveTab(id)
            }}
          >
            {t.navigation.addTabBtn}
          </VlButton>
        </div>

        <VlTabBar
          tabs={tabs}
          activeId={activeTab}
          onSelect={setActiveTab}
          onClose={(id) => {
            setTabs((prev) => prev.filter((x) => x.id !== id))
            if (activeTab === id) setActiveTab('curve')
          }}
        />

        <VlTabs
          value={subTab}
          options={[
            { value: 'cal', label: t.navigation.subTabs.calibration, badge: 4 },
            { value: 'insp', label: t.navigation.subTabs.inspector },
            { value: 'log', label: t.navigation.subTabs.logs },
          ]}
          onChange={setSubTab}
        />

        <div className="demo-row" style={{ justifyContent: 'space-between' }}>
          <VlBreadcrumb
            items={[
              { label: t.navigation.breadcrumbRoot },
              { label: activeTab },
              { label: t.navigation.breadcrumbLeaf },
            ]}
          />
          <VlPagination page={page} totalPages={8} onChange={setPage} />
        </div>
      </VlCard>

      <VlCard className="demo-col" style={{ gap: 12 }}>
        <div className="demo-section-title" style={{ marginBottom: 0 }}>
          {t.navigation.titleStatusCardTitle}
        </div>
        <div style={{ border: '1px solid var(--divider-hairline)' }}>
          <VlTitleBar
            title="VALENCE WORKBENCH"
            center={<span className="demo-muted">{t.navigation.titleBarCenter}</span>}
            trailing={<VlWindowControls />}
          />
          <VlStatusBar
            left={<VlBadge tone="primary" size="sm">{t.navigation.progressBadge}</VlBadge>}
            right={<span className="demo-mono">UTF-8 · React 19</span>}
          />
        </div>
      </VlCard>

      <VlCard className="demo-col" style={{ gap: 12 }}>
        <div className="demo-section-title" style={{ marginBottom: 0 }}>
          <span>{t.navigation.stepsCardTitle}</span>
          <div className="demo-row">
            <VlButton size="xs" variant="outline" disabled={step <= 0} onClick={() => setStep((s) => s - 1)}>
              {t.navigation.prevStep}
            </VlButton>
            <VlButton size="xs" variant="primary" disabled={step >= 2} onClick={() => setStep((s) => s + 1)}>
              {t.navigation.nextStep}
            </VlButton>
          </div>
        </div>
        <VlSteps
          current={step}
          onStepClick={setStep}
          steps={[
            { id: '1', title: t.navigation.steps.step1Title, description: t.navigation.steps.step1Desc },
            { id: '2', title: t.navigation.steps.step2Title, description: t.navigation.steps.step2Desc },
            { id: '3', title: t.navigation.steps.step3Title, description: t.navigation.steps.step3Desc },
          ]}
        />
      </VlCard>
    </div>
  )
}
