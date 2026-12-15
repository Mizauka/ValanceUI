import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import {
  VL_MOTION,
  VL_SPRINGS,
  VlSpring,
  resolveSpringSpec,
  vlRubberBand,
  vlOvershootOf,
  vlSaturate,
  scaledDuration,
  VlFocusMemory,
  resolveSurfaceModeOverrides,
  resolvePaletteTokens,
  vlPressBrighten,
  withSecondaryStrategy,
  getPaletteById,
  useThemeMode,
  createThemeInitScript,
  getAllIconNames,
  getVlMessages,
  VlIcon,
  VlMotionOverlay,
  VlElasticPress,
  VlFocusable,
  VlButton,
  VlIconButton,
  VlTag,
  VlAvatar,
  VlSwitch,
  VlWindowControls,
  useExpandableHeader,
  VlCollapsibleMobileBar,
  VlBottomDock,
  provideDockStyle,
  vlConcentricFloatingTopRadius,
  VL_DOCK_METRICS,
  VlCollapse,
  VlTransitionSwitcher,
  VlFlipListScope,
  VlFlipListTile,
  VlMasonryGrid,
  VlMasonryItem,
  VlDashboardEditBar,
  VlEditableDashboardTile,
  VlPushDrawer,
  VlPanelHeader,
  VlSectionHeader,
  VlWorkspaceHeader,
  VlPillBadge,
  VlSeverityDots,
  VlTimelineDateRow,
  VlTimelineEntryRow,
  VlFolderSection,
  VlTreeFileRow,
  VlPushPage,
  VlDockSheet,
  VlDialog,
  useToast,
  VlAlert,
  VlStatTile,
  VlProgress,
  VlColorSwatch,
  VlTimeline,
  VlDayTimelineGroup,
  VlMetricGrid,
  VlStripeMetricTile,
  VlCalloutBanner,
  vlBuildTimeAxisTicks,
  vlDecimateVisibleIndices,
  vlNiceCeil,
  vlFormatChartValue,
  vlComputeWheelZoomRange,
  classifyVlQuadrantZone,
  resampleQuadrantStroke,
  computeVlQuadrantMetrics,
  vlQuadrantColor,
  VlChartCompactHeader,
  VlChartToolbarBar,
  VlChartOverviewScrubber,
  VlChartTooltipShell,
  VlChartTooltipDot,
  VlQuadrantCanvas,
  ValanceUI,
} from '../index'

describe('Flutter v0.5 parity — Motion, Springs & Color Engine', () => {
  it('computes monotonic bounded vlRubberBand and accurate vlOvershootOf inverse', () => {
    expect(vlRubberBand(0, 40)).toBe(0)
    const s1 = vlRubberBand(20, 40)
    const s2 = vlRubberBand(80, 40)
    const s3 = vlRubberBand(400, 40)
    expect(s1).toBeGreaterThan(0)
    expect(s2).toBeGreaterThan(s1)
    expect(s3).toBeGreaterThan(s2)
    expect(s3).toBeLessThan(40)
    expect(vlRubberBand(-20, 40)).toBeCloseTo(-s1, 6)

    // Inverse round-trip
    expect(vlOvershootOf(s1, 40)).toBeCloseTo(20, 4)
    expect(vlOvershootOf(-s2, 40)).toBeCloseTo(-80, 4)
    expect(vlSaturate(0)).toBe(0)
    expect(vlSaturate(10)).toBeGreaterThan(0.99)
  })

  it('resolves duration/bounce and stiffness/ratio spring specs and snaps deterministically', () => {
    const res1 = resolveSpringSpec({ duration: 280, bounce: 0.22 })
    expect(res1.mass).toBe(1)
    expect(res1.stiffness).toBeGreaterThan(400)
    expect(res1.damping).toBeGreaterThan(0)

    const res2 = resolveSpringSpec(VL_SPRINGS.sheet)
    expect(res2.mass).toBe(3)
    expect(res2.stiffness).toBe(1000)

    const spring = new VlSpring(0)
    const seen: number[] = []
    const unsub = spring.subscribe((v) => seen.push(v))
    spring.jumpTo(42)
    expect(spring.value).toBe(42)
    expect(seen).toContain(42)
    unsub()
    spring.dispose()
  })

  it('never starves active rAF frames when VlSpring.springTo is retargeted rapidly during drag', () => {
    const queued: FrameRequestCallback[] = []
    let nextRafId = 1
    let cancelled = 0
    const origRaf = globalThis.requestAnimationFrame
    const origCancel = globalThis.cancelAnimationFrame
    globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      queued.push(cb)
      return nextRafId++
    }) as typeof requestAnimationFrame
    globalThis.cancelAnimationFrame = (() => {
      cancelled++
    }) as typeof cancelAnimationFrame

    try {
      const s = new VlSpring(0, { rest: 1e-3 })
      s.springTo(10, { duration: 90, bounce: 0 })
      const initialRafCount = queued.length
      // Simulate high-polling-rate 1000Hz pointermove retargeting before the next VSync
      s.springTo(20, { duration: 90, bounce: 0 })
      s.springTo(30, { duration: 90, bounce: 0 })
      s.springTo(40, { duration: 90, bounce: 0 })
      expect(cancelled).toBe(0)
      expect(queued.length).toBe(initialRafCount)

      // First VSync tick must advance immediately (no 0ms stall!)
      const frame1 = queued.shift()!
      frame1(16.667)
      expect(s.value).toBeGreaterThan(0)
      const vAfterFrame1 = s.value

      // Retarget again mid-flight, then step frame 2 -> must continue advancing cleanly
      s.springTo(60, { duration: 90, bounce: 0 })
      const frame2 = queued.shift()!
      frame2(33.334)
      expect(s.value).toBeGreaterThan(vAfterFrame1)
      s.dispose()
    } finally {
      globalThis.requestAnimationFrame = origRaf
      globalThis.cancelAnimationFrame = origCancel
    }
  })

  it('reproduces Flutter VlSwitch geometry, dynamic border, thumb growth, and drag toggle', async () => {
    const sw = mount(VlSwitch, {
      props: { modelValue: false, size: 'sm', label: 'Physics Switch' },
    })
    const track = sw.find('.vl-switch-track')
    const trackBg = sw.find('.vl-switch-track-bg')
    const thumb = sw.find('.vl-switch-thumb')

    expect(track.classes()).toContain('sz-sm')
    expect(trackBg.exists()).toBe(true)
    // OFF state: 1px border & 12px resting diameter rendered natively as SVG r=6.00
    expect(trackBg.attributes('style')).toMatch(/border-width:\s*1(?:\.00)?px/)
    expect(thumb.attributes('r')).toBe('6.00')

    await sw.setProps({ modelValue: true })
    await sw.vm.$nextTick()
    // ON state (md: 24px resting diameter rendered natively as SVG r=12.00)
    const swOn = mount(VlSwitch, {
      props: { modelValue: true, size: 'md', label: 'Large Switch' },
    })
    expect(swOn.find('.vl-switch-track').classes()).toContain('sz-md')
    expect(swOn.find('.vl-switch-track-bg').attributes('style')).toMatch(/border-width:\s*3(?:\.00)?px/)
    expect(swOn.find('.vl-switch-thumb').attributes('r')).toBe('12.00')

    // Drag across track commits toggle cleanly (OFF -> ON) and Vue re-render never clobbers SVG r/cx
    const swDrag = mount(VlSwitch, { props: { modelValue: false, size: 'sm' } })
    const dragCircle = swDrag.find('.vl-switch-thumb').element as SVGCircleElement
    await swDrag.find('.vl-switch-track').trigger('pointerdown', { clientX: 10, clientY: 12, pointerId: 9, button: 0, pointerType: 'mouse' })
    dragCircle.setAttribute('cx', '18.50')
    dragCircle.setAttribute('r', '14.00')
    await swDrag.setProps({ label: 'Updated while dragging' })
    expect(dragCircle.getAttribute('cx')).toBe('18.50')
    expect(dragCircle.getAttribute('r')).toBe('14.00')
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 35, clientY: 12, pointerId: 9, pointerType: 'mouse' }))
    window.dispatchEvent(new PointerEvent('pointerup', { clientX: 35, clientY: 12, pointerId: 9, pointerType: 'mouse' }))
    expect(swDrag.emitted('update:modelValue')?.[0]).toEqual([true])
  })

  it('scales durations for desktop/keyboard/reduced motion and preserves focus via VlFocusMemory', () => {
    expect(scaledDuration(300, { reduced: true })).toBe(VL_MOTION.reducedFade)
    expect(scaledDuration(300, { isDesktop: false, reduced: false })).toBe(300)
    expect(scaledDuration(300, { isDesktop: true, reduced: false })).toBe(200)
    expect(scaledDuration(300, { isDesktop: true, isKeyboard: true, reduced: false })).toBe(150)

    const btn = document.createElement('button')
    document.body.appendChild(btn)
    btn.focus()
    const mem = new VlFocusMemory()
    mem.capture()
    btn.blur()
    mem.restore()
    expect(document.activeElement).toBe(btn)
    btn.remove()
  })

  it('supports SurfaceMode (monet/simple/oled), vlPressBrighten, and secondary strategies', () => {
    expect(resolveSurfaceModeOverrides('monet', 'light')).toBeNull()
    const simpleLight = resolveSurfaceModeOverrides('simple', 'light')
    expect(simpleLight?.['--bg-base']).toBe('#FFFFFF')
    const oledDark = resolveSurfaceModeOverrides('oled', 'dark')
    expect(oledDark?.['--bg-base']).toBe('#000000')

    const tokens = resolvePaletteTokens('valance', 'dark', 'default', '#F9841A', 'counterpoint', 'oled')
    expect(tokens?.['--bg-base']).toBe('#000000')

    const basePalette = getPaletteById('valance', '#F9841A', 'counterpoint')
    const splitPalette = withSecondaryStrategy(basePalette, 'prism')
    expect(splitPalette.light.secondary.base).not.toBe(basePalette.light.secondary.base)

    expect(vlPressBrighten('#3B82F6', { isDark: false })).not.toBe('#3B82F6')
    expect(vlPressBrighten('#3B82F6', { isDark: true })).not.toBe('#3B82F6')
  })

  it('updates surfaceMode, secondaryStrategy, and monetFollowSystem via useThemeMode', () => {
    const theme = useThemeMode()
    theme.setSurfaceMode('oled')
    expect(theme.surfaceMode.value).toBe('oled')
    expect(document.documentElement.dataset.surfaceMode).toBe('oled')

    theme.setSecondaryStrategy('botanical')
    expect(theme.monetHarmony.value).toBe('botanical')
    theme.setSecondaryStrategy('counterpoint')

    theme.updateSystemAccentColor('#22AA88')
    theme.setMonetFollowSystem(true)
    expect(theme.effectiveMonetSeed.value).toBe('#22AA88')
    theme.setMonetFollowSystem(false)
    theme.setSurfaceMode('monet')

    const script = createThemeInitScript()
    expect(script).toContain('surfaceMode')
  })
})

describe('Flutter v0.5 parity — Icons & 4-Locale Messages', () => {
  it('registers all newly ported icons and 4-locale message sections', () => {
    const icons = getAllIconNames()
    for (const name of ['window-minimize', 'window-maximize', 'window-restore', 'maximize', 'undo', 'phone', 'reset']) {
      expect(icons).toContain(name)
    }

    const w = mount(VlIcon, { props: { name: 'window-maximize', size: 16, color: '#ff0000' } })
    expect(w.find('svg').attributes('stroke-linecap')).toBe('round')
    expect(w.find('svg').attributes('style')).toContain('color')

    for (const loc of ['zh-CN', 'zh-TW', 'en', 'ja'] as const) {
      const m = getVlMessages(loc)
      expect(m.palettePicker.surfaceModeTitle.length).toBeGreaterThan(0)
      expect(m.palettePicker.secondaryStrategyTitle.length).toBeGreaterThan(0)
      expect(m.windowControls.minimize.length).toBeGreaterThan(0)
      expect(m.pushPage.backLabel.length).toBeGreaterThan(0)
      expect(m.dashboard.done.length).toBeGreaterThan(0)
    }
  })
})

describe('Flutter v0.5 parity — Primitives & Elastic Engine', () => {
  it('mounts VlMotionOverlay, VlElasticPress, VlFocusable, and upgraded VlButton / VlIconButton', () => {
    const overlay = mount(VlMotionOverlay, {
      slots: {
        default: () =>
          h(VlElasticPress, {}, {
            default: () => h(VlFocusable, {}, { default: () => h('span', 'Focusable item') }),
          }),
      },
    })
    expect(overlay.text()).toContain('Focusable item')

    const btn = mount(VlButton, {
      props: { variant: 'primary-soft', icon: 'chevron-down', iconTurns: 0.5 },
      slots: { default: 'Soft Primary' },
    })
    expect(btn.classes()).toContain('v-primary-soft')
    expect(btn.element.tagName).toBe('BUTTON')

    const iconBtn = mount(VlIconButton, {
      props: {
        icon: 'close',
        circular: true,
        hitPadding: { top: 4, right: 8, bottom: 4, left: 0 },
      },
    })
    expect(iconBtn.find('.vl-icon-btn').classes()).toContain('is-circular')
    expect(iconBtn.find('.vl-icon-btn').classes()).toContain('has-hit-padding')

    const tag = mount(VlTag, { props: { tone: 'success' }, slots: { default: 'OK' } })
    expect(tag.classes()).toContain('t-success')

    const avatar = mount(VlAvatar, { props: { name: 'Valance', variant: 'solid', status: 'busy' } })
    expect(avatar.classes()).toContain('v-solid')
  })
})

describe('Flutter v0.5 parity — Navigation, Layout, Masonry & Overlays', () => {
  it('renders VlWindowControls with edge-flush hit targets and emits window actions', async () => {
    const w = mount(VlWindowControls, {
      props: { maximized: false, fillHeight: true, edgeInsetRight: 8 },
    })
    const buttons = w.findAll('button')
    expect(buttons.length).toBe(3)
    await buttons[0]!.trigger('click')
    await buttons[1]!.trigger('click')
    await buttons[2]!.trigger('click')
    expect(w.emitted('minimize')).toHaveLength(1)
    expect(w.emitted('toggle-maximize')).toHaveLength(1)
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('tracks expandable header state and ignores drags originating from [data-no-header-drag]', () => {
    const ctrl = useExpandableHeader({ initialExpanded: false })
    expect(ctrl.expanded.value).toBe(false)
    ctrl.toggle()
    expect(ctrl.expanded.value).toBe(true)
    expect(ctrl.progress.value).toBe(1)

    const bar = mount(VlCollapsibleMobileBar, {
      props: { title: 'Details', controller: ctrl },
    })
    expect(bar.text()).toContain('Details')

    // Drag inside data-no-header-drag must NOT alter progress
    const zone = document.createElement('div')
    zone.setAttribute('data-no-header-drag', 'true')
    const inner = document.createElement('canvas')
    zone.appendChild(inner)
    document.body.appendChild(zone)

    const beforeProgress = ctrl.progress.value
    ctrl.onPointerDown({ target: inner, clientY: 100 } as unknown as PointerEvent)
    ctrl.onPointerMove({ clientY: 20 } as unknown as PointerEvent)
    ctrl.onPointerUp()
    expect(ctrl.progress.value).toBe(beforeProgress)
    zone.remove()
  })

  it('computes concentric floating expanded top radius and propagates VlDockStyle via scope', () => {
    expect(vlConcentricFloatingTopRadius()).toBe(36)
    expect(VL_DOCK_METRICS.concentricExpandedTopRadius).toBe(36)

    const Host = defineComponent({
      setup() {
        provideDockStyle('flush')
        return () =>
          h(VlBottomDock, {
            modelValue: 'a',
            items: [
              { id: 'a', label: 'Curves', icon: 'pulse' },
              { id: 'b', label: 'Logs', icon: 'clock' },
            ],
          })
      },
    })
    const w = mount(Host)
    expect(w.find('.vl-bottom-dock').classes()).toContain('vl-dock-bar')
  })

  it('mounts VlCollapse, VlTransitionSwitcher, VlFlipListScope, VlMasonryGrid, Dashboard & Flat Blocks', async () => {
    const col = mount(VlCollapse, { props: { open: true }, slots: { default: 'Collapsed Body' } })
    expect(col.classes()).toContain('is-open')

    const sw = mount(VlTransitionSwitcher, {
      props: { variant: 'slide-fade-h' },
      slots: { default: () => h('div', { key: 'a' }, 'Pane A') },
    })
    expect(sw.text()).toContain('Pane A')

    const flip = mount(VlFlipListScope, {
      props: { filterKey: 'all' },
      slots: { default: () => h(VlFlipListTile, { itemId: 'item-1' }, { default: () => 'Row 1' }) },
    })
    expect(flip.text()).toContain('Row 1')

    const masonry = mount(VlMasonryGrid, {
      props: { totalCols: 2 },
      slots: {
        default: () => [
          h(VlMasonryItem, { colSpan: 1 }, { default: () => 'Card 1' }),
          h(VlMasonryItem, { colSpan: 2 }, { default: () => 'Card 2' }),
        ],
      },
    })
    expect(masonry.findAll('.vl-masonry-item').length).toBe(2)

    const editBar = mount(VlDashboardEditBar, {
      props: { breakpointLabel: 'Desktop 2-col', hiddenItems: ['Metrics', 'Logs'] },
    })
    expect(editBar.text()).toContain('Desktop 2-col')
    expect(editBar.text()).toContain('Metrics')

    const tile = mount(VlEditableDashboardTile, {
      props: { id: 'tile-1', title: 'Summary', editing: true, spanLabel: '1/2' },
      slots: { default: 'Tile' },
    })
    expect(tile.find('.vl-edit-tile').exists()).toBe(true)
    expect(tile.text()).toContain('Summary')

    const drawer = mount(VlPushDrawer, {
      props: { open: true, fullScreen: true },
      slots: { drawer: 'Menu', default: 'Main' },
    })
    expect(drawer.find('.vl-push-drawer').classes()).toContain('fullscreen')

    expect(mount(VlPanelHeader, { props: { title: 'LIBRARY' } }).text()).toContain('LIBRARY')
    expect(mount(VlSectionHeader, { props: { title: 'Section' } }).text()).toContain('Section')
    expect(mount(VlWorkspaceHeader, { props: { title: 'Workspace' } }).text()).toContain('Workspace')
    expect(mount(VlPillBadge, { props: { label: 'Beta', tone: 'primary' } }).text()).toBe('Beta')
    expect(mount(VlSeverityDots, { props: { dots: 2, color: '#DC2626', label: 'Caution' } }).findAll('.vl-sd-dot').length).toBe(2)
    expect(mount(VlTimelineDateRow, { props: { date: '12/15', count: 3 } }).text()).toContain('12/15')
    expect(mount(VlTimelineEntryRow, { props: { timeText: '09:00', title: 'Dose' } }).text()).toContain('Dose')
    expect(mount(VlFolderSection, { props: { label: 'Folder', defaultOpen: true }, slots: { default: 'Inside' } }).text()).toContain('Inside')
    expect(mount(VlTreeFileRow, { props: { title: 'substance.json' } }).text()).toContain('substance.json')
  })

  it('supports VlPushPage, VlDockSheet concentric floating mode, VlDialog options, and useToast actionLabel', async () => {
    const page = mount(VlPushPage, {
      props: { open: true, title: 'Settings Detail', contained: true },
      slots: { default: 'Detail Content' },
    })
    expect(page.text()).toContain('Settings Detail')
    expect(page.text()).toContain('Detail Content')

    const dockSheet = mount(VlDockSheet, {
      props: { detent: 'half', dockStyle: 'floating' },
      slots: { 'dock-left': 'Record', default: 'Body' },
    })
    expect(dockSheet.find('.vl-dock-sheet').classes()).not.toContain('flush')
    expect(dockSheet.find('.vl-dock-sheet').classes()).toContain('expanded')

    const flushDockSheet = mount(VlDockSheet, {
      props: { detent: 'docked', dockStyle: 'flush' },
      slots: { 'dock-left': 'Record', default: 'Body' },
    })
    expect(flushDockSheet.find('.vl-dock-sheet').classes()).toContain('flush')

    const dlg = mount(VlDialog, {
      props: { open: true, title: 'Confirm', showCloseButton: false, contained: true },
    })
    expect(dlg.find('.vl-dlg-close').exists()).toBe(false)

    const toastApi = useToast()
    toastApi.dismiss()
    let acted = false
    toastApi.info('Saved', undefined, {
      actionLabel: 'Undo',
      onAction: () => {
        acted = true
      },
      bottomOffset: '88px',
    })
    expect(toastApi.toast.value?.actionLabel).toBe('Undo')
    expect(toastApi.toast.value?.bottomOffset).toBe('88px')
    toastApi.toast.value?.onAction?.()
    expect(acted).toBe(true)
    toastApi.dismiss()
  })
})

describe('Flutter v0.5 parity — Data Displays & Modular Charts', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it('supports upgraded VlAlert, VlStatTile, VlProgress, VlColorSwatch, VlTimeline, and new data components', async () => {
    expect(mount(VlAlert, { props: { tone: 'neutral', title: 'Note' }, slots: { default: 'Info' } }).classes()).toContain('t-neutral')
    expect(mount(VlStatTile, { props: { title: 'Peak', value: '42', tone: 'info', badge: 'OK', badgeTone: 'success' } }).find('.vl-stat-accent').classes()).toContain('t-info')

    const prog = mount(VlProgress, { props: { value: 25, max: 50, tone: 'info', label: 'Load', showLabel: true } })
    expect(prog.find('[role="progressbar"]').attributes('aria-valuenow')).toBe('50')
    expect(prog.text()).toContain('Load')
    expect(prog.text()).toContain('50%')

    const swatch = mount(VlColorSwatch, { props: { name: 'Primary', hex: '#f9841a' } })
    expect(swatch.text()).toContain('#F9841A')
    await swatch.trigger('click')
    expect(swatch.emitted('copied')?.[0]?.[0]).toMatchObject({ hex: '#F9841A' })

    const tl = mount(VlTimeline, {
      props: {
        items: [{ id: 1, time: '08:30', title: 'Event', tone: 'info', m3Shape: 'clover-4' }],
      },
      slots: { content: ({ item }) => h('em', `Extra ${item.title}`) },
    })
    expect(tl.text()).toContain('Extra Event')

    const group = mount(VlDayTimelineGroup, {
      props: {
        dateLabel: '2026-12-15',
        showEntryAction: true,
        entries: [{ item: 'e1', timeText: '09:00', dotColor: '#3B82F6', title: 'Log A', subtitle: '10 mg' }],
      },
    })
    expect(group.text()).toContain('2026-12-15')
    await group.find('.vl-day-tl-header').trigger('click')
    expect(group.emitted('tap-group')).toHaveLength(1)

    const grid = mount(VlMetricGrid, {
      slots: {
        default: () =>
          h(VlStripeMetricTile, {
            stripeColor: '#3B82F6',
            title: 'Concentration',
            badgeLabel: 'Peak',
            valueText: '120 ng/mL',
            subText: 't1/2 6h · oral',
          }),
      },
    })
    expect(grid.text()).toContain('120 ng/mL')
    expect(grid.findAll('.vl-stripe-sub-item').length).toBe(2)

    const callout = mount(VlCalloutBanner, {
      props: { title: 'Notice', tone: 'warning', collapsible: true, expanded: true, countLabel: '2 items' },
      slots: { default: 'Banner body' },
    })
    await callout.find('.vl-callout-head').trigger('click')
    expect(callout.emitted('update:expanded')?.[0]).toEqual([false])
  })

  it('computes chart math, quadrant metrics, and mounts modular chart components', () => {
    const ticks = vlBuildTimeAxisTicks(490000, 490024, 50, 500, false)
    expect(ticks.length).toBeGreaterThan(2)
    expect(vlNiceCeil(13.4)).toBe(15)
    expect(vlNiceCeil(0.082)).toBeCloseTo(0.1, 6)
    expect(vlFormatChartValue(1250)).toBe('1250')
    expect(vlFormatChartValue(0.456)).toBe('0.456')

    const times = Array.from({ length: 1200 }, (_, i) => i)
    const vals = times.map((i) => Math.sin(i / 20) * 100)
    const dec = vlDecimateVisibleIndices(times, vals, 0, 1200, 300)
    expect(dec.length).toBeLessThan(1200)
    expect(dec.length).toBeGreaterThan(100)

    const zoomed = vlComputeWheelZoomRange({
      deltaY: -100,
      localX: 250,
      padLeft: 50,
      plotW: 400,
      viewRange: [0, 48],
      maxSpanHours: 720,
    })
    expect(zoomed[1] - zoomed[0]).toBeLessThan(48)

    expect(classifyVlQuadrantZone(0.05, 0.05)).toBe('neutral')
    expect(classifyVlQuadrantZone(0.6, 0.7)).toBe('highPositive')
    expect(classifyVlQuadrantZone(-0.5, 0.4)).toBe('highNegative')
    expect(classifyVlQuadrantZone(0.5, -0.4)).toBe('lowPositive')
    expect(classifyVlQuadrantZone(-0.5, -0.4)).toBe('lowNegative')

    // Large circle around origin: neutral centroid, high spread dispersion!
    const ringPts = Array.from({ length: 33 }, (_, i) => {
      const a = (i / 32) * Math.PI * 2
      return { x: Math.cos(a) * 0.75, y: Math.sin(a) * 0.75 }
    })
    const resampled = resampleQuadrantStroke({ points: ringPts })
    expect(resampled.length).toBeGreaterThan(10)
    const metrics = computeVlQuadrantMetrics({ strokes: [{ points: ringPts }] })
    expect(Math.abs(metrics.valence)).toBeLessThan(0.08)
    expect(Math.abs(metrics.arousal)).toBeLessThan(0.08)
    expect(metrics.spread).toBeGreaterThan(0.65)

    const color = vlQuadrantColor(0.8, 0.8, {
      primary: '#F9841A',
      success: '#2F9E66',
      info: '#0284C7',
      danger: '#DC2626',
      textMuted: '#78716C',
    })
    expect(color).toMatch(/^#[0-9A-F]{6}$/)

    expect(mount(VlChartCompactHeader, { props: { compactTitle: 'PK', showReset: true } }).findAll('button').length).toBe(1)
    expect(
      mount(VlChartToolbarBar, {
        props: {
          modelValue: '24h',
          options: [
            { value: '24h', label: '24h' },
            { value: '7d', label: '7d' },
          ],
          isZoomed: true,
        },
      }).findAll('button').length,
    ).toBeGreaterThan(2)

    const scrubber = mount(VlChartOverviewScrubber, {
      props: { fullExtent: [0, 100], viewRange: [20, 60] },
    })
    expect(scrubber.attributes('data-no-header-drag')).toBe('true')

    const tip = mount(VlChartTooltipShell, {
      props: { hoverX: 120, chartWidth: 400, padLeft: 40, padTop: 20, timeLabel: '12:00' },
      slots: { default: () => h(VlChartTooltipDot, { color: '#3B82F6' }) },
    })
    expect(tip.text()).toContain('12:00')

    const quad = mount(VlQuadrantCanvas, {
      props: {
        points: [{ x: 0.4, y: 0.5 }],
        labels: { topRight: 'Energized', bottomLeft: 'Low' },
      },
    })
    expect(quad.attributes('data-no-header-drag')).toBe('true')
    expect(quad.attributes('data-no-drawer-gesture')).toBe('true')
    expect(quad.attributes('data-no-sheet-drag')).toBe('true')
  })

  it('registers all components cleanly via ValanceUI Vue plugin', () => {
    const registered: string[] = []
    const fakeApp = {
      component(name: string) {
        registered.push(name)
      },
    }
    ValanceUI.install?.(fakeApp as never)
    expect(registered).toContain('VlWindowControls')
    expect(registered).toContain('VlPushPage')
    expect(registered).toContain('VlMasonryGrid')
    expect(registered).toContain('VlQuadrantCanvas')
    expect(registered).toContain('VlDayTimelineGroup')
    expect(registered).toContain('VlMotionOverlay')
    expect(registered).toContain('VlElasticPress')
    expect(registered.length).toBeGreaterThan(95)
  })
})
