import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { h as vueH } from 'vue'
import { mount } from '@vue/test-utils'
import React, { createElement } from 'react'
import { cleanup, fireEvent, render } from '@testing-library/react'
import {
  VlBottomDock,
  VlButton,
  VlCalendar,
  VlDockSheet,
  VlEmptyState,
  VlIcon,
  VlLineChart,
  VlPalettePicker,
  VlPushDrawer,
  VlSegmentedControl,
  VlSelect,
  VlShape,
  VlSwitch,
  VlTable,
  VlTimePicker,
  VlTitleBar,
  VlWindowControls,
  clearBackHandlers,
  setLocale,
} from '../index'
import { adaptToVue } from '../adapters/vue'
import { adaptToReact } from '../adapters/react'

function extractClassSignature(root: Element): string[] {
  const result: string[] = []
  const walk = (el: Element) => {
    const tag = el.tagName.toLowerCase()
    const cls = Array.from(el.classList).sort().join('.')
    result.push(cls ? `${tag}.${cls}` : tag)
    for (const child of Array.from(el.children)) {
      walk(child)
    }
  }
  walk(root)
  return result
}

afterEach(() => {
  cleanup()
  clearBackHandlers()
})

describe('@mizauka/valance-ui dual-adapter DOM & visual parity', () => {
  it('renders identical DOM hierarchy and SVG attributes for VlButton, VlIcon, and VlShape', () => {
    const VueButton = adaptToVue(VlButton)
    const ReactButton = adaptToReact(VlButton)

    const vueBtn = mount(VueButton, {
      props: { variant: 'primary', shape: 'pill', icon: 'plus', size: 'md' },
      slots: { default: () => 'Create' },
    })
    const reactBtn = render(
      createElement(
        ReactButton,
        { variant: 'primary', shape: 'pill', icon: 'plus', size: 'md' },
        'Create',
      ),
    )

    expect(extractClassSignature(vueBtn.element)).toEqual(
      extractClassSignature(reactBtn.container.firstElementChild!),
    )

    const VueIcon = adaptToVue(VlIcon)
    const ReactIcon = adaptToReact(VlIcon)
    const vueIcon = mount(VueIcon, { props: { name: 'sliders', size: 18 } })
    const reactIcon = render(createElement(ReactIcon, { name: 'sliders', size: 18 }))

    const vueSvg = vueIcon.find('svg').element
    const reactSvg = reactIcon.container.querySelector('svg')!
    expect(vueSvg.getAttribute('viewBox')).toBe('0 0 16 16')
    expect(reactSvg.getAttribute('viewBox')).toBe('0 0 16 16')
    expect(vueSvg.getAttribute('stroke')).toBeNull()
    expect(reactSvg.getAttribute('stroke')).toBeNull()
    expect(vueSvg.querySelectorAll('circle').length).toBe(reactSvg.querySelectorAll('circle').length)

    const VueShape = adaptToVue(VlShape)
    const ReactShape = adaptToReact(VlShape)
    const vueShape = mount(VueShape, {
      props: { shape: 'clover-8', tone: 'primary', variant: 'solid', size: 36 },
    })
    const reactShape = render(
      createElement(ReactShape, { shape: 'clover-8', tone: 'primary', variant: 'solid', size: 36 }),
    )

    expect(extractClassSignature(vueShape.element)).toEqual(
      extractClassSignature(reactShape.container.firstElementChild!),
    )
    expect(vueShape.find('.vl-m3-shape-path').attributes('d')).toBe(
      reactShape.container.querySelector('.vl-m3-shape-path')?.getAttribute('d'),
    )
  })

  it('produces identical DOM and synchronized state transitions for VlSwitch and VlSelect', async () => {
    const VueSwitch = adaptToVue(VlSwitch)
    const ReactSwitch = adaptToReact(VlSwitch)

    const vueSw = mount(VueSwitch, {
      props: { defaultChecked: false, label: 'PK Engine', description: 'Sub-pixel spring' },
    })
    const reactSw = render(
      createElement(ReactSwitch, {
        defaultChecked: false,
        label: 'PK Engine',
        description: 'Sub-pixel spring',
      }),
    )

    expect(extractClassSignature(vueSw.element)).toEqual(
      extractClassSignature(reactSw.container.firstElementChild!),
    )

    await vueSw.find('[role="switch"]').trigger('click')
    fireEvent.click(reactSw.container.querySelector('[role="switch"]')!)

    expect(vueSw.find('[role="switch"]').attributes('aria-checked')).toBe('true')
    expect(reactSw.container.querySelector('[role="switch"]')?.getAttribute('aria-checked')).toBe(
      'true',
    )
    expect(extractClassSignature(vueSw.element)).toEqual(
      extractClassSignature(reactSw.container.firstElementChild!),
    )

    const options = [
      { value: '1c', label: 'One-Compartment' },
      { value: '2c', label: 'Two-Compartment' },
    ]
    const VueSelect = adaptToVue(VlSelect)
    const ReactSelect = adaptToReact(VlSelect)

    const vueSel = mount(VueSelect, {
      props: { defaultValue: '1c', searchable: true, options },
    })
    const reactSel = render(
      createElement(ReactSelect, { defaultValue: '1c', searchable: true, options }),
    )

    expect(extractClassSignature(vueSel.element)).toEqual(
      extractClassSignature(reactSel.container.firstElementChild!),
    )
    expect(vueSel.find('.vl-select-trigger').classes()).toContain('shape-rect')
    expect(
      reactSel.container.querySelector('.vl-select-trigger')?.classList.contains('shape-rect'),
    ).toBe(true)
  })

  it('produces identical DOM structure for VlBottomDock, VlDockSheet, VlPushDrawer, VlCalendar, and VlEmptyState', () => {
    setLocale('en')

    const navItems = [
      { id: 'curves', label: 'Curves', icon: 'curve' as const },
      { id: 'logs', label: 'Logs', icon: 'clock' as const },
    ]

    const VueDock = adaptToVue(VlBottomDock)
    const ReactDock = adaptToReact(VlBottomDock)
    const vDock = mount(VueDock, { props: { modelValue: 'curves', items: navItems } })
    const rDock = render(createElement(ReactDock, { activeId: 'curves', items: navItems }))
    expect(extractClassSignature(vDock.element)).toEqual(
      extractClassSignature(rDock.container.firstElementChild!),
    )

    const VueDockSheet = adaptToVue(VlDockSheet)
    const ReactDockSheet = adaptToReact(VlDockSheet)
    const vSheet = mount(VueDockSheet, {
      props: { contained: true, detent: 'docked', title: 'Quick Log', navItems, activeNav: 'curves' },
      slots: { default: () => vueH('div', { class: 'sheet-body' }, 'Body') },
    })
    const rSheet = render(
      createElement(
        ReactDockSheet,
        { contained: true, detent: 'docked', title: 'Quick Log', navItems, activeNav: 'curves' },
        createElement('div', { className: 'sheet-body' }, 'Body'),
      ),
    )
    expect(
      Array.from((vSheet.element as Element).children).flatMap((el: Element) =>
        extractClassSignature(el),
      ),
    ).toEqual(Array.from(rSheet.container.children).flatMap((el) => extractClassSignature(el)))

    const VueDrawer = adaptToVue(VlPushDrawer)
    const ReactDrawer = adaptToReact(VlPushDrawer)
    const vDrawer = mount(VueDrawer, {
      props: { contained: true, open: true },
      slots: {
        drawer: () => vueH('div', { class: 'menu' }, 'Side'),
        default: () => vueH('div', { class: 'stage' }, 'Main'),
      },
    })
    const rDrawer = render(
      createElement(
        ReactDrawer,
        {
          contained: true,
          open: true,
          drawer: createElement('div', { className: 'menu' }, 'Side'),
        },
        createElement('div', { className: 'stage' }, 'Main'),
      ),
    )
    expect(extractClassSignature(vDrawer.element)).toEqual(
      extractClassSignature(rDrawer.container.firstElementChild!),
    )

    const VueCal = adaptToVue(VlCalendar)
    const ReactCal = adaptToReact(VlCalendar)
    const vCal = mount(VueCal, { props: { modelValue: '2026-12-20' } })
    const rCal = render(createElement(ReactCal, { value: '2026-12-20' }))
    expect(extractClassSignature(vCal.element)).toEqual(
      extractClassSignature(rCal.container.firstElementChild!),
    )

    const VueEmpty = adaptToVue(VlEmptyState)
    const ReactEmpty = adaptToReact(VlEmptyState)
    const vEmpty = mount(VueEmpty, {
      props: { title: 'No Data', description: 'Add an entry', ctaLabel: 'Create' },
    })
    const rEmpty = render(
      createElement(ReactEmpty, {
        title: 'No Data',
        description: 'Add an entry',
        ctaLabel: 'Create',
      }),
    )
    expect(extractClassSignature(vEmpty.element)).toEqual(
      extractClassSignature(rEmpty.container.firstElementChild!),
    )
  })

  it('produces identical DOM structure for morph-grid VlSegmentedControl, VlPalettePicker, VlTimePicker, VlTable, VlLineChart, and VlTitleBar', () => {
    setLocale('zh-CN')

    const segOpts = [
      { value: 'monet', label: 'Monet' },
      { value: 'simple', label: 'Simple' },
      { value: 'oled', label: 'OLED' },
    ]
    const VueSeg = adaptToVue(VlSegmentedControl)
    const ReactSeg = adaptToReact(VlSegmentedControl)
    const vSeg = mount(VueSeg, {
      props: { variant: 'morph-grid', columns: 3, modelValue: 'monet', options: segOpts },
    })
    const rSeg = render(
      createElement(ReactSeg, {
        variant: 'morph-grid',
        columns: 3,
        value: 'monet',
        options: segOpts,
      }),
    )
    expect(extractClassSignature(vSeg.element)).toEqual(
      extractClassSignature(rSeg.container.firstElementChild!),
    )

    const VuePicker = adaptToVue(VlPalettePicker)
    const ReactPicker = adaptToReact(VlPalettePicker)
    const vPick = mount(VuePicker)
    const rPick = render(createElement(ReactPicker))
    expect(extractClassSignature(vPick.element)).toEqual(
      extractClassSignature(rPick.container.firstElementChild!),
    )

    const VueTime = adaptToVue(VlTimePicker)
    const ReactTime = adaptToReact(VlTimePicker)
    const vTime = mount(VueTime, { props: { inline: true, modelValue: '09:30' } })
    const rTime = render(createElement(ReactTime, { inline: true, value: '09:30' }))
    expect(extractClassSignature(vTime.element)).toEqual(
      extractClassSignature(rTime.container.firstElementChild!),
    )

    const cols = [
      { key: 'drug', label: '物质' },
      { key: 'dose', label: '剂量' },
    ]
    const rows = [{ drug: '戊酸雌二醇', dose: '10 mg' }]
    const VueTable = adaptToVue(VlTable)
    const ReactTable = adaptToReact(VlTable)
    const vTbl = mount(VueTable, { props: { columns: cols, rows } })
    const rTbl = render(createElement(ReactTable, { columns: cols, rows }))
    expect(extractClassSignature(vTbl.element)).toEqual(
      extractClassSignature(rTbl.container.firstElementChild!),
    )

    const series = [
      {
        id: 'e2',
        label: 'E2',
        fill: true,
        points: [
          { x: 0, y: 18 },
          { x: 6, y: 84 },
          { x: 12, y: 52 },
        ],
      },
    ]
    const VueChart = adaptToVue(VlLineChart)
    const ReactChart = adaptToReact(VlLineChart)
    const vChart = mount(VueChart, { props: { series, showScrubber: true } })
    const rChart = render(createElement(ReactChart, { series, showScrubber: true }))
    expect(extractClassSignature(vChart.element)).toEqual(
      extractClassSignature(rChart.container.firstElementChild!),
    )

    const VueTitle = adaptToVue(VlTitleBar)
    const ReactTitle = adaptToReact(VlTitleBar)
    const VueWinCtrl = adaptToVue(VlWindowControls)
    const ReactWinCtrl = adaptToReact(VlWindowControls)
    const vTitle = mount(VueTitle, {
      props: { title: 'VALENCE' },
      slots: { right: () => vueH(VueWinCtrl) },
    })
    const rTitle = render(
      createElement(ReactTitle, {
        title: 'VALENCE',
        right: createElement(ReactWinCtrl),
      }),
    )
    expect(extractClassSignature(vTitle.element)).toEqual(
      extractClassSignature(rTitle.container.firstElementChild!),
    )
  })

  it('keeps core.mjs and shared component chunk 100% free of vue or react runtime imports', () => {
    const distDir = resolve(__dirname, '../../dist')
    if (!existsSync(distDir)) return
    const files = readdirSync(distDir).filter(
      (f) => f === 'core.mjs' || (f.startsWith('index-') && f.endsWith('.js')),
    )
    expect(files.length).toBeGreaterThanOrEqual(2)
    for (const file of files) {
      const code = readFileSync(resolve(distDir, file), 'utf8')
      expect(code).not.toMatch(/from\s*['"]vue['"]/)
      expect(code).not.toMatch(/from\s*['"]react['"]/)
      expect(code).not.toMatch(/from\s*['"]react-dom['"]/)
    }
  })
})
