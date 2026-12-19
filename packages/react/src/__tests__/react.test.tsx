import { describe, it, expect, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen, act } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { useState } from 'react'
import {
  ALL_M3_SHAPES,
  ICON_REGISTRY,
  STANDARD_PALETTES,
  ValanceProvider,
  VlAccordion,
  VlActivityBar,
  VlAvatar,
  VlBadge,
  VlBottomDock,
  VlButton,
  VlCalendar,
  VlCalloutBanner,
  VlCheckbox,
  VlColorSwatch,
  VlCommandPalette,
  VlDatePicker,
  VlDateTimePicker,
  VlDialog,
  VlDockSheet,
  VlEmptyState,
  VlIcon,
  VlInput,
  VlKbd,
  VlLineChart,
  VlNavRail,
  VlPalettePicker,
  VlProgress,
  VlPullRefresh,
  VlPushDrawer,
  VlQuadrantCanvas,
  VlRadioGroup,
  VlScrollArea,
  VlSegmentedControl,
  VlSelect,
  VlShape,
  VlSheet,
  VlSideNav,
  VlSlider,
  VlSplitPane,
  VlSpring,
  VlStepper,
  VlSwitch,
  VlTable,
  VlTag,
  VlTagInput,
  VlTimeline,
  VlTimePicker,
  VlToast,
  VlWorkbenchShell,
  clearBackHandlers,
  computeVlQuadrantMetrics,
  createThemeInitScript,
  dispatchBack,
  generateMonetPalette,
  registerBackHandler,
  useLocale,
  useThemeMode,
  useViewportTier,
  useToast,
} from '../index'

afterEach(() => {
  cleanup()
  clearBackHandlers()
})

describe('@mizauka/valance-ui-react core & parity', () => {
  it('exports all 35 M3 expressive shapes, 80+ icons, 6 palettes, and Monet generator', () => {
    expect(ALL_M3_SHAPES.length).toBeGreaterThanOrEqual(35)
    expect(Object.keys(ICON_REGISTRY).length).toBeGreaterThanOrEqual(80)
    expect(STANDARD_PALETTES.length).toBe(6)
    const monet = generateMonetPalette('#FA871E', 'counterpoint')
    expect(monet.id).toBe('monet')
    expect(monet.light.primary.base).toMatch(/^#[0-9A-F]{6}$/i)
    expect(createThemeInitScript()).toContain('dataset.theme')
  })

  it('runs VlSpring physics deterministically', () => {
    const spring = new VlSpring(0)
    spring.jumpTo(0.25)
    expect(spring.value).toBe(0.25)
    spring.springTo(1, { duration: 200, bounce: 0 })
    expect(spring.target).toBe(1)
    spring.stop()
  })

  it('renders primitives and handles button click + tag close', () => {
    let clicked = 0
    let closed = 0
    render(
      <div>
        <VlButton variant="primary" shape="pill" icon="plus" onClick={() => clicked++}>
          Create
        </VlButton>
        <VlBadge tone="success">Active</VlBadge>
        <VlTag closable onClose={() => closed++}>
          Beta
        </VlTag>
        <VlShape shape="clover-8" size={28} />
        <VlIcon name="curve" size={18} />
      </div>,
    )
    fireEvent.click(screen.getByRole('button', { name: /Create/i }))
    expect(clicked).toBe(1)
    fireEvent.click(screen.getByRole('button', { name: /Remove/i }))
    expect(closed).toBe(1)
    expect(screen.getByText('Active')).toBeTruthy()
  })

  it('toggles VlSwitch via keyboard and pointer, and updates form controls', () => {
    function FormHarness() {
      const [on, setOn] = useState(false)
      const [text, setText] = useState('')
      const [seg, setSeg] = useState<'a' | 'b'>('a')
      const [sel, setSel] = useState('one')
      const [checked, setChecked] = useState(false)
      const [radio, setRadio] = useState('r1')
      const [num, setNum] = useState(5)
      const [slider, setSlider] = useState(25)
      const [tags, setTags] = useState<string[]>(['react'])
      return (
        <div>
          <VlSwitch checked={on} onChange={setOn} label="Enable Sync" />
          <VlInput value={text} onChange={setText} placeholder="Search..." clearable />
          <VlSegmentedControl
            value={seg}
            onChange={setSeg}
            options={[
              { value: 'a', label: 'Alpha' },
              { value: 'b', label: 'Beta' },
            ]}
          />
          <VlSelect
            value={sel}
            onChange={setSel}
            options={[
              { value: 'one', label: 'One' },
              { value: 'two', label: 'Two' },
            ]}
          />
          <VlCheckbox checked={checked} onChange={setChecked} label="Agree" />
          <VlRadioGroup
            value={radio}
            onChange={setRadio}
            options={[
              { value: 'r1', label: 'Opt 1' },
              { value: 'r2', label: 'Opt 2' },
            ]}
          />
          <VlStepper value={num} onChange={setNum} min={0} max={10} />
          <VlSlider value={slider} onChange={setSlider} label="Gain" showValue />
          <VlTagInput value={tags} onChange={setTags} />
          <output data-testid="state">{`${on}|${text}|${seg}|${sel}|${checked}|${radio}|${num}|${tags.join(',')}`}</output>
        </div>
      )
    }

    render(<FormHarness />)
    const sw = screen.getByRole('switch')
    fireEvent.keyDown(sw, { key: 'Enter' })
    fireEvent.change(screen.getByPlaceholderText('Search...'), { target: { value: 'hello' } })
    fireEvent.click(screen.getByRole('radio', { name: 'Beta' }))
    fireEvent.click(screen.getByRole('button', { name: 'One' }))
    fireEvent.click(screen.getByRole('option', { name: 'Two' }))
    fireEvent.click(screen.getByLabelText('Agree'))
    fireEvent.click(screen.getByRole('button', { name: 'Increase' }))

    expect(screen.getByTestId('state').textContent).toBe('true|hello|b|two|true|r1|6|react')
  })

  it('supports useThemeMode, useLocale, VlPalettePicker, and useToast', () => {
    function ThemeToastHarness() {
      const { resolvedTheme, toggleTheme, setSurfaceMode } = useThemeMode()
      const { locale, setLocalePreference } = useLocale()
      const { success } = useToast()
      return (
        <div>
          <span data-testid="theme">{resolvedTheme}</span>
          <span data-testid="locale">{locale}</span>
          <button type="button" onClick={() => toggleTheme()}>
            ToggleTheme
          </button>
          <button type="button" onClick={() => setSurfaceMode('oled')}>
            OLED
          </button>
          <button type="button" onClick={() => setLocalePreference('en')}>
            SetEN
          </button>
          <button type="button" onClick={() => success('Saved!')}>
            Notify
          </button>
          <VlPalettePicker />
          <VlToast />
        </div>
      )
    }

    render(
      <ValanceProvider>
        <ThemeToastHarness />
      </ValanceProvider>,
    )

    const initial = screen.getByTestId('theme').textContent
    fireEvent.click(screen.getByText('ToggleTheme'))
    expect(screen.getByTestId('theme').textContent).not.toBe(initial)

    fireEvent.click(screen.getByRole('radio', { name: 'OLED' }))
    expect(document.documentElement.dataset.surfaceMode).toBe('oled')

    fireEvent.click(screen.getByText('SetEN'))
    expect(screen.getByTestId('locale').textContent).toBe('en')

    fireEvent.click(screen.getByText('Notify'))
    expect(screen.getByRole('status').textContent).toContain('Saved!')
  })

  it('handles LIFO back navigation stack, VlDialog, VlCommandPalette, and VlDockSheet', () => {
    const order: string[] = []
    const un1 = registerBackHandler(() => {
      order.push('low')
      return true
    }, 10)
    const un2 = registerBackHandler(() => {
      order.push('high')
      return true
    }, 50)
    expect(dispatchBack()).toBe(true)
    expect(order).toEqual(['high'])
    un1()
    un2()

    let closedDialog = false
    let pickedCmd = ''
    render(
      <div>
        <VlDialog open title="Confirm Dialog" onClose={() => (closedDialog = true)}>
          Body Content
        </VlDialog>
        <VlCommandPalette
          open
          items={[{ id: 'toggle', label: 'Toggle Dark Mode', shortcut: 'Ctrl+D' }]}
          onSelect={(item) => (pickedCmd = item.id)}
        />
        <VlDockSheet detent="half" header={<span>Quick Sheet</span>}>
          <div>Sheet Body</div>
        </VlDockSheet>
      </div>,
    )

    expect(screen.getByText('Body Content')).toBeTruthy()
    expect(screen.getByText('Sheet Body')).toBeTruthy()
    fireEvent.click(screen.getByText('Toggle Dark Mode'))
    expect(pickedCmd).toBe('toggle')

    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' })
    })
    expect(closedDialog).toBe(true)
  })

  it('renders navigation, workbench layout, table, charts, and computes quadrant metrics', () => {
    const metrics = computeVlQuadrantMetrics({
      points: [
        { x: 0.4, y: 0.2 },
        { x: 0.6, y: 0.4 },
      ],
    })
    expect(metrics.isEmpty).toBe(false)
    expect(metrics.valence).toBeCloseTo(0.5, 4)

    render(
      <VlWorkbenchShell
        activityBar={
          <VlActivityBar
            activeId="home"
            items={[{ id: 'home', label: 'Home', icon: 'home' }]}
          />
        }
      >
        <VlAccordion title="Details" defaultOpen>
          <VlCalloutBanner tone="info" title="Notice">
            Hello Valance
          </VlCalloutBanner>
        </VlAccordion>
        <VlTable
          columns={[
            { key: 'name', label: 'Name' },
            { key: 'val', label: 'Value' },
          ]}
          rows={[{ name: 'E2', val: '120' }]}
        />
        <VlLineChart
          series={[
            {
              id: 's1',
              label: 'Demo',
              points: [
                { x: 0, y: 10 },
                { x: 1, y: 40 },
              ],
            },
          ]}
        />
        <VlQuadrantCanvas points={[{ x: 0.2, y: -0.3 }]} />
        <VlBottomDock
          activeId="curves"
          items={[
            { id: 'curves', label: 'Curves', icon: 'curve' },
            { id: 'logs', label: 'Logs', icon: 'clock' },
          ]}
        />
      </VlWorkbenchShell>,
    )

    expect(screen.getByText('Hello Valance')).toBeTruthy()
    expect(screen.getByText('120')).toBeTruthy()
    expect(screen.getByText('Curves')).toBeTruthy()
  })

  it('renders cleanly under React SSR renderToString', () => {
    const html = renderToString(
      <ValanceProvider>
        <VlButton variant="primary" shape="pill">
          SSR Ready
        </VlButton>
        <VlSwitch checked onChange={() => {}} label="Switch" />
      </ValanceProvider>,
    )
    expect(html).toContain('SSR Ready')
    expect(html).toContain('role="switch"')
  })

  it('supports morph-grid VlSegmentedControl, searchable VlSelect, and Flutter-parity VlSwitch', () => {
    function ParityFormsHarness() {
      const [mode, setMode] = useState<'sys' | 'dark'>('sys')
      const [model, setModel] = useState('m1')
      const [enabled, setEnabled] = useState(false)
      return (
        <div>
          <VlSegmentedControl
            variant="morph-grid"
            columns={2}
            value={mode}
            onChange={setMode}
            options={[
              { value: 'sys', label: 'System' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
          <VlSelect
            value={model}
            searchable
            onChange={setModel}
            options={[
              { value: 'm1', label: 'One-Compartment', description: 'Basic PK' },
              { value: 'm2', label: 'OU Kalman', description: 'Adaptive' },
            ]}
          />
          <VlSwitch
            checked={enabled}
            onChange={setEnabled}
            size="md"
            tone="secondary"
            label="Telemetry"
            description="Sub-pixel SVG switch"
          />
          <output data-testid="parity-state">{`${mode}|${model}|${enabled}`}</output>
        </div>
      )
    }

    render(<ParityFormsHarness />)
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }))
    fireEvent.click(screen.getByRole('button', { name: 'One-Compartment' }))
    fireEvent.change(screen.getByPlaceholderText(/Search options/i), { target: { value: 'kalman' } })
    fireEvent.click(screen.getByRole('option', { name: /OU Kalman/ }))
    fireEvent.click(screen.getByRole('switch'))

    expect(screen.getByTestId('parity-state').textContent).toBe('dark|m2|true')
    expect(screen.getByText('Sub-pixel SVG switch')).toBeTruthy()
  })

  it('renders radial VlTimePicker, VlCalendar, VlDatePicker, and VlDateTimePicker', () => {
    function PickerHarness() {
      const [d, setD] = useState('2026-12-20')
      const [tm, setTm] = useState('09:30')
      const [dt, setDt] = useState('2026-12-20T09:30')
      return (
        <div>
          <VlCalendar value={d} onChange={setD} />
          <VlDatePicker value={d} onChange={setD} clearable />
          <VlTimePicker inline value={tm} onChange={setTm} />
          <VlDateTimePicker value={dt} onChange={setDt} />
        </div>
      )
    }

    render(<PickerHarness />)
    expect(screen.getAllByText('2026-12-20').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('Dec 2026')).toBeTruthy()
    expect(screen.getByText('09')).toBeTruthy()
    expect(screen.getAllByText('30').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('2026-12-20 09:30')).toBeTruthy()
  })

  it('supports keyboard nav in VlCommandPalette, collapsible VlSideNav, VlNavRail, VlSheet & VlPushDrawer', () => {
    let picked = ''
    let navPicked = ''
    let sheetClosed = false

    render(
      <div>
        <VlSideNav
          activeId="a1"
          onSelect={(id) => {
            navPicked = id
          }}
          groups={[
            {
              id: 'g1',
              label: 'Group One',
              items: [
                { id: 'a1', label: 'Alpha Item', openDot: true },
                { id: 'a2', label: 'Beta Item', badge: '2' },
              ],
            },
          ]}
        />
        <VlNavRail
          activeId="r1"
          showLabels
          items={[
            { id: 'r1', label: 'Curves', icon: 'activity' },
            { id: 'r2', label: 'Records', icon: 'clock' },
          ]}
        />
        <VlPushDrawer open fullScreen drawer={<div>Drawer Inner</div>}>
          <div>Main Surface</div>
        </VlPushDrawer>
        <VlSheet open placement="right" title="Inspector Sheet" onClose={() => (sheetClosed = true)}>
          <div>Sheet Content</div>
        </VlSheet>
        <VlCommandPalette
          open
          items={[
            { id: 'c1', label: 'First Action', category: 'Actions' },
            { id: 'c2', label: 'Second Action', category: 'Actions' },
          ]}
          onSelect={(item) => {
            picked = item.id
          }}
        />
      </div>,
    )

    fireEvent.click(screen.getByText('Beta Item'))
    expect(navPicked).toBe('a2')

    const searchInput = screen.getByPlaceholderText('Search commands...')
    fireEvent.keyDown(searchInput, { key: 'ArrowDown' })
    fireEvent.keyDown(searchInput, { key: 'Enter' })
    expect(picked).toBe('c2')

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(sheetClosed).toBe(true)
  })

  it('supports circular VlProgress, band VlLineChart with scrubber, and useViewportTier isDual', () => {
    function TierProbe() {
      const tier = useViewportTier({ phoneMaxWidth: 720, dualMaxWidth: 1080 })
      return <span data-testid="tier">{`${tier.viewportTier}|${tier.isDual}`}</span>
    }

    render(
      <div>
        <TierProbe />
        <VlProgress variant="circular" value={72} showLabel size={48} />
        <VlLineChart
          showScrubber
          series={[
            {
              id: 'e2',
              label: 'E2',
              fill: true,
              points: [
                { x: 0, y: 20, yLow: 15, yHigh: 25 },
                { x: 12, y: 80, yLow: 70, yHigh: 90 },
              ],
            },
          ]}
          referenceLines={[{ y: 85, label: 'Target' }]}
        />
      </div>,
    )

    expect(screen.getByText('72%')).toBeTruthy()
    expect(screen.getByText('Target')).toBeTruthy()
    expect(screen.getByTestId('tier').textContent).toMatch(/^(desktop|tablet|phone)\|(true|false)$/)
  })

  it('supports 1:1 Vue parity for VlSplitPane, bidirectional VlPushDrawer, unified VlDockSheet, and VlPullRefresh', () => {
    let navSwitched = ''
    let morphReceived = false
    render(
      <div>
        <VlSplitPane
          leftVisible
          rightVisible
          activity={<div>ActRail</div>}
          left={<div>LeftPane</div>}
          center={
            <VlScrollArea>
              <div>CenterScrollContent</div>
            </VlScrollArea>
          }
          right={<div>RightPane</div>}
        />
        <VlPushDrawer
          contained
          open
          rightOpen={false}
          drawer={<div>LeftDrawerBody</div>}
          rightDrawer={<div>RightDrawerBody</div>}
        >
          <div>MainDrawerSurface</div>
        </VlPushDrawer>
        <VlDockSheet
          contained
          detent="docked"
          floating={false}
          title="Quick Actions"
          navItems={[
            { id: 'home', label: 'HomeTab', icon: 'home' },
            { id: 'logs', label: 'LogsTab', icon: 'clock' },
          ]}
          activeNav="home"
          onActiveNavChange={(id) => {
            navSwitched = id
          }}
          onMorphState={() => {
            morphReceived = true
          }}
        >
          <div>UnifiedSheetInner</div>
        </VlDockSheet>
        <VlPullRefresh refreshing={false} onRefresh={() => {}}>
          <div>RefreshableListItem</div>
        </VlPullRefresh>
      </div>,
    )

    expect(screen.getByText('ActRail')).toBeTruthy()
    expect(screen.getByText('LeftPane')).toBeTruthy()
    expect(screen.getByText('CenterScrollContent')).toBeTruthy()
    expect(screen.getByText('RightPane')).toBeTruthy()
    expect(screen.getByText('LeftDrawerBody')).toBeTruthy()
    expect(screen.getByText('RightDrawerBody')).toBeTruthy()
    expect(screen.getByText('RefreshableListItem')).toBeTruthy()

    fireEvent.click(screen.getByText('LogsTab'))
    expect(navSwitched).toBe('logs')
    expect(morphReceived).toBe(true)
  })

  it('renders M3E VlAvatar, VlColorSwatch, morph VlProgress, VlEmptyState, VlTimeline, and VlKbd keys', () => {
    let ctaClicks = 0
    let pickedTimeline: string | number = ''
    render(
      <div>
        <VlAvatar name="VU" size="lg" m3Shape="clover-4" status="online" />
        <VlColorSwatch name="Primary Accent" token="--accent-primary" description="Brand accent" />
        <VlProgress variant="morph" value={54} showLabel ringSize={56} />
        <VlEmptyState
          compact
          shape="clover-4"
          title="Nothing Here"
          description="Try resetting filters"
          ctaLabel="Reset Filters"
          onAction={() => ctaClicks++}
        />
        <VlTimeline
          items={[
            { id: 't1', group: 'Today', time: '09:00', title: 'Morning Dose', badge: 'OK' },
            { id: 't2', group: 'Today', time: '21:00', title: 'Evening Dose' },
          ]}
          activeId="t1"
          onSelect={(it) => {
            pickedTimeline = it.id
          }}
        />
        <VlKbd keys="Ctrl + K" />
      </div>,
    )

    expect(screen.getByText('Primary Accent')).toBeTruthy()
    expect(screen.getByText('--accent-primary')).toBeTruthy()
    expect(screen.getByText('54%')).toBeTruthy()
    expect(screen.getByText('Ctrl + K')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Reset Filters/i }))
    expect(ctaClicks).toBe(1)
    fireEvent.click(screen.getByText('Evening Dose'))
    expect(pickedTimeline).toBe('t2')
  })
})
