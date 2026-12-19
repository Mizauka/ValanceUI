# `@mizauka/valance-ui-react`

Valance UI — Flat Geometric + Material 3 Expressive **React 18 / 19** Design System & Component Library.

- **Live Demo**: https://mizauka.github.io/ValanceUI/
- **Repository**: https://github.com/Mizauka/ValanceUI

## Features

- **Flat Geometric + M3 Expressive**: strict `0px` sharp rectangles, pure circles, exact half-height capsules, zero shadows, and 35 M3 Expressive vector shapes (`VlShape`) with 72-vertex smooth morphing.
- **Physics-Driven Motion**: unified `VlSpring` engine with elastic press feedback (`VlElasticPress`), spring switches (`VlSwitch`), scrubbable floating/flush bottom docks (`VlBottomDock` / `VlDockSheet`), push drawers (`VlPushDrawer`), and `VlPushPage`.
- **Dynamic Color & Surface Engine**: Light / Dark themes with View Transition circular ripple (`useThemeMode`), 3 surface modes (`monet` / `simple` / `oled`), 6 curated palettes, 9 Pride themes, and Monet seed palette generator (`generateMonetPalette`).
- **Complete Workbench & Data Suite**: 114 components, 90+ geometric SVG icons (`VlIcon`), HiDPI modular chart stage & affect quadrant canvas (`VlQuadrantCanvas`), masonry/dashboard layouts, and Android-like unified back-navigation stack (`useBackNavigation`).
- **React 18 & 19 Native**: built with `useSyncExternalStore`, `forwardRef`, strict TypeScript declarations, and zero Vue runtime dependency.

## Installation

```bash
pnpm add @mizauka/valance-ui-react@alpha
# or
npm install @mizauka/valance-ui-react@alpha
```

> Requires `react >= 18.0.0` and `react-dom >= 18.0.0`.

## Quick Start

```tsx
import '@mizauka/valance-ui-react/style.css'
import { useState } from 'react'
import {
  ValanceProvider,
  VlButton,
  VlSwitch,
  VlSegmentedControl,
  useThemeMode,
} from '@mizauka/valance-ui-react'

function Demo() {
  const [enabled, setEnabled] = useState(true)
  const { resolvedTheme, toggleTheme } = useThemeMode()

  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      <VlSwitch checked={enabled} onChange={setEnabled} />
      <VlButton variant="primary" shape="pill" icon="sun" onClick={(e) => toggleTheme(e.nativeEvent)}>
        {resolvedTheme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
      </VlButton>
    </div>
  )
}

export function App() {
  return (
    <ValanceProvider
      theme={{ themeStorageKey: 'my-app-theme', syncMetaThemeColor: true }}
      locale={{}}
    >
      <Demo />
    </ValanceProvider>
  )
}
```

### Optional Stylesheets

`style.css` bundles `tokens.css`, `base.css`, and all component styles. Standalone layers are also exported:

```ts
import '@mizauka/valance-ui-react/tokens.css'
import '@mizauka/valance-ui-react/base.css'
import '@mizauka/valance-ui-react/workbench.css'
import '@mizauka/valance-ui-react/prose.css'
```

## License

MIT © Mizauka
