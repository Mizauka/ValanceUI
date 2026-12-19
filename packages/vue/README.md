# `@mizauka/valance-ui-vue`

Valance UI — Flat Geometric + Material 3 Expressive **Vue 3** Design System & Component Library.

- **Live Demo**: https://mizauka.github.io/ValanceUI/
- **Repository**: https://github.com/Mizauka/ValanceUI

## Features

- **Flat Geometric + M3 Expressive**: strict `0px` sharp rectangles, pure circles, exact half-height capsules, and 35 M3 Expressive vector shapes (`VlShape`) with 72-vertex smooth path morphing.
- **Physics-Driven Motion**: unified `VlSpring` engine with elastic press feedback (`VlElasticPress`), spring switches (`VlSwitch`), scrubbable floating/flush bottom docks (`VlBottomDock` / `VlDockSheet`), push drawers (`VlPushDrawer`), and `VlPushPage`.
- **Dynamic Color & Surface Engine**: Light / Dark themes with View Transition ripple (`useThemeMode`), 3 surface modes (`monet` / `simple` / `oled`), 6 curated presets, 9 Pride themes, and Monet palette generation (`generateMonetPalette`).
- **Workbench & Data Components**: 110+ components, 88+ geometric SVG icons (`VlIcon`), modular HiDPI chart stage (`VlChartInteractiveStage`, `VlChartOverviewScrubber`, `VlQuadrantCanvas`), masonry/dashboard layouts, and Android-like unified back-navigation stack (`useBackNavigation`).
- **Full TypeScript & Volar Support**: ships `.d.ts` declarations and `GlobalComponents` augmentation for Vue 3.5+.

## Installation

```bash
pnpm add @mizauka/valance-ui-vue@alpha
# or
npm install @mizauka/valance-ui-vue@alpha
```

> Requires `vue >= 3.5.0`.

## Quick Start

```ts
import { createApp } from 'vue'
import '@mizauka/valance-ui-vue/style.css'
import ValanceUI, { configureThemeMode, configureLocale } from '@mizauka/valance-ui-vue'
import App from './App.vue'

configureThemeMode({
  themeStorageKey: 'my-app-theme',
  accentStorageKey: 'my-app-accent',
  syncMetaThemeColor: true,
})

configureLocale({})

createApp(App).use(ValanceUI).mount('#app')
```

### Optional Stylesheets

`style.css` bundles `tokens.css`, `base.css`, and all component styles. You can also import standalone utility layers when needed:

```ts
import '@mizauka/valance-ui-vue/workbench.css' // Full-viewport 100dvh lock for workbench apps
import '@mizauka/valance-ui-vue/prose.css'     // Long-form article typography
```

### Tree-Shaking (On-Demand Import)

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { VlButton, VlSwitch, VlIcon } from '@mizauka/valance-ui-vue'

const enabled = ref(true)
</script>

<template>
  <VlSwitch v-model="enabled" />
  <VlButton variant="primary" shape="pill" icon="plus">Create</VlButton>
</template>
```

## License

MIT © Mizauka
