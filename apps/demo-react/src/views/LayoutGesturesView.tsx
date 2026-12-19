import { useState } from 'react'
import {
  VlBadge,
  VlBottomDock,
  VlButton,
  VlCard,
  VlDockSheet,
  VlPullRefresh,
  VlPushDrawer,
  VlScrollArea,
  VlSegmentedControl,
  VlSideNav,
  VlSplitPane,
  useToast,
  type DockSheetDetent,
  type SegmentOption,
  type VlDockStyle,
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from '../i18n'

export function LayoutGesturesView() {
  const { t } = useDemoI18n()
  const toast = useToast()

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerFull, setDrawerFull] = useState(false)

  const [dockStyle, setDockStyle] = useState<VlDockStyle>('floating')
  const [detent, setDetent] = useState<DockSheetDetent>('docked')
  const [dockTab, setDockTab] = useState('read')
  const [showSandboxDock, setShowSandboxDock] = useState(false)

  const [refreshing, setRefreshing] = useState(false)
  const [refreshCount, setRefreshCount] = useState(0)

  const styleOpts: SegmentOption<VlDockStyle>[] = [
    { value: 'floating', label: t.gestures.soloStyleOpts.floating },
    { value: 'flush', label: t.gestures.soloStyleOpts.flush },
  ]

  const detentOpts: SegmentOption<DockSheetDetent>[] = [
    { value: 'docked', label: t.gestures.detentOpts.docked },
    { value: 'half', label: t.gestures.detentOpts.half },
    { value: 'full', label: t.gestures.detentOpts.full },
  ]

  const triggerPull = () => {
    if (refreshing) return
    setRefreshing(true)
    window.setTimeout(() => {
      setRefreshing(false)
      setRefreshCount((c) => {
        const next = c + 1
        toast.success(t.gestures.pullToast(next))
        return next
      })
    }, 650)
  }

  return (
    <div className="demo-view">
      {/* Lab 1: Push Drawer */}
      <VlCard className="demo-col" style={{ gap: 12 }}>
        <div className="demo-section-title" style={{ marginBottom: 0 }}>
          <span>{t.gestures.lab1.title}</span>
          <div className="demo-row">
            <VlButton size="xs" variant={drawerOpen ? 'primary' : 'neutral'} onClick={() => setDrawerOpen((v) => !v)}>
              {t.gestures.lab1.toggleLeftBtn}
            </VlButton>
            <VlButton size="xs" variant={drawerFull ? 'secondary' : 'outline'} onClick={() => setDrawerFull((v) => !v)}>
              {drawerFull ? 'Full-Screen' : '260px Side'}
            </VlButton>
          </div>
        </div>
        <p className="demo-muted" style={{ margin: 0 }}>{t.gestures.lab1.subtitle}</p>

        <div className="gesture-sandbox">
          <VlPushDrawer
            open={drawerOpen}
            onOpenChange={setDrawerOpen}
            drawerWidth={240}
            fullScreen={drawerFull}
            drawer={
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div className="vl-panel-header">
                  <strong>{t.gestures.lab1.leftDrawerHead}</strong>
                  <VlButton size="xs" variant="ghost" icon="close" onClick={() => setDrawerOpen(false)} />
                </div>
                <VlSideNav
                  activeId="s1"
                  onSelect={() => setDrawerOpen(false)}
                  groups={[
                    {
                      id: 'g1',
                      label: t.gestures.drawerGroup.label,
                      items: [
                        { id: 's1', label: t.gestures.drawerGroup.s1, icon: 'file-text' },
                        { id: 's2', label: t.gestures.drawerGroup.s2, icon: 'book' },
                        { id: 'full', label: t.gestures.drawerGroup.full, icon: 'layers' },
                      ],
                    },
                  ]}
                />
              </div>
            }
          >
            <div className="vl-panel-header">
              <div className="demo-row">
                <VlButton size="xs" variant="neutral" icon="menu" onClick={() => setDrawerOpen((v) => !v)} />
                <strong>{t.gestures.lab1.phoneTitle}</strong>
              </div>
              <VlBadge tone={drawerOpen ? 'primary' : 'neutral'}>
                {drawerOpen ? 'OPEN' : 'CLOSED'}
              </VlBadge>
            </div>
            <div style={{ padding: 16, flex: 1 }}>
              <div className="vl-card" style={{ borderLeft: '3px solid var(--accent-primary)', marginBottom: 12 }}>
                <strong style={{ display: 'block', marginBottom: 4 }}>{t.gestures.lab1.bannerTitle}</strong>
                <span className="demo-muted">{t.gestures.lab1.bannerDesc}</span>
              </div>
              <p className="demo-muted">{t.gestures.lab1.sampleText}</p>
            </div>
          </VlPushDrawer>
        </div>
      </VlCard>

      {/* Lab 2: Dock-to-Sheet */}
      <VlCard className="demo-col" style={{ gap: 12 }}>
        <div className="demo-section-title" style={{ marginBottom: 0 }}>
          <span>{t.gestures.lab2.title}</span>
          <VlBadge tone="secondary">{detent.toUpperCase()}</VlBadge>
        </div>
        <p className="demo-muted" style={{ margin: 0 }}>{t.gestures.lab2.subtitle}</p>
        <div className="demo-row">
          <VlSegmentedControl value={dockStyle} options={styleOpts} size="sm" onChange={setDockStyle} />
          <VlSegmentedControl value={detent} options={detentOpts} size="sm" onChange={setDetent} />
          <VlButton
            size="sm"
            variant={showSandboxDock ? 'danger-soft' : 'primary'}
            onClick={() => setShowSandboxDock((v) => !v)}
          >
            {showSandboxDock ? 'Hide Live Overlay DockSheet' : 'Preview Live VlDockSheet'}
          </VlButton>
        </div>
      </VlCard>

      {/* Lab 3: Resizable SplitPane */}
      <VlCard className="demo-col" style={{ gap: 12 }}>
        <div className="demo-section-title" style={{ marginBottom: 0 }}>
          <span>{t.gestures.splitLab.title}</span>
          <VlBadge tone="primary">Double-click sash to reset</VlBadge>
        </div>
        <p className="demo-muted" style={{ margin: 0 }}>{t.gestures.splitLab.subtitle}</p>
        <div style={{ height: 220, border: '1px solid var(--divider-hairline)', display: 'flex' }}>
          <VlSplitPane
            initialWidth={210}
            minWidth={140}
            maxWidth={360}
            left={
              <div style={{ padding: 12, background: 'var(--bg-sidebar)', height: '100%' }}>
                <strong style={{ fontSize: 12.5 }}>{t.gestures.splitLab.leftPanel(210)}</strong>
                <p className="demo-muted">{t.gestures.splitLab.leftDesc}</p>
              </div>
            }
            right={
              <VlScrollArea style={{ padding: 12, background: 'var(--bg-editor)' }}>
                <strong style={{ fontSize: 12.5, display: 'block', marginBottom: 8 }}>
                  {t.gestures.splitLab.centerTitle}
                </strong>
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="demo-muted" style={{ padding: '4px 0', borderBottom: '1px solid var(--divider-hairline)' }}>
                    {t.gestures.splitLab.scrollLine(i + 1)}
                  </div>
                ))}
              </VlScrollArea>
            }
          />
        </div>
      </VlCard>

      {/* Lab 4: Pull to Refresh */}
      <VlCard className="demo-col" style={{ gap: 10 }}>
        <div className="demo-section-title" style={{ marginBottom: 0 }}>
          <span>{t.gestures.pullLab.title}</span>
          <VlButton size="xs" variant="primary-soft" icon="refresh" loading={refreshing} onClick={triggerPull}>
            {t.gestures.pullLab.triggerBtn(refreshCount)}
          </VlButton>
        </div>
        <p className="demo-muted" style={{ margin: 0 }}>{t.gestures.pullLab.subtitle}</p>
        <VlPullRefresh refreshing={refreshing} onRefresh={triggerPull}>
          <div className="demo-col" style={{ gap: 6 }}>
            {[1, 2, 3].map((i) => (
              <div key={i} className="vl-card" style={{ padding: '10px 12px' }}>
                <strong style={{ fontSize: 13 }}>{t.gestures.pullLab.itemTitle(i + refreshCount * 3)}</strong>
                <div className="demo-muted">{t.gestures.pullLab.itemDesc}</div>
              </div>
            ))}
          </div>
        </VlPullRefresh>
      </VlCard>

      {showSandboxDock && (
        <VlDockSheet
          detent={detent}
          onDetentChange={setDetent}
          dockStyle={dockStyle}
          header={
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <strong style={{ fontSize: 13.5 }}>{t.gestures.lab2.sheetTitle}</strong>
              <VlBadge tone="primary" size="sm">
                {dockStyle === 'flush' ? t.gestures.lab2.modeFlush : t.gestures.lab2.modeFloating}
              </VlBadge>
            </div>
          }
          dock={
            <VlBottomDock
              activeId={dockTab}
              dockStyle={dockStyle}
              onSelect={setDockTab}
              items={[
                { id: 'read', label: t.gestures.dockNavItems.read, icon: 'book' },
                { id: 'archive', label: t.gestures.dockNavItems.archive, icon: 'layers' },
                { id: 'about', label: t.gestures.dockNavItems.about, icon: 'info' },
              ]}
            />
          }
        >
          <div className="demo-col" style={{ gap: 8 }}>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="vl-card" style={{ padding: 10 }}>
                <strong style={{ fontSize: 13 }}>{t.gestures.lab2.itemTitle(i)}</strong>
                <div className="demo-muted">{t.gestures.lab2.itemDesc}</div>
              </div>
            ))}
          </div>
        </VlDockSheet>
      )}
    </div>
  )
}
