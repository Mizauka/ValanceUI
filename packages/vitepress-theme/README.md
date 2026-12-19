# `@mizauka/valance-ui-vitepress-theme`

Valance UI Flat Geometric Blog & Reading Workbench Theme for **VitePress**.

- **Blog Preview**: https://mizauka.github.io/ValanceUI/blog/
- **Repository**: https://github.com/Mizauka/ValanceUI

## Installation

```bash
pnpm add @mizauka/valance-ui-vitepress-theme@alpha @mizauka/valance-ui-vue@alpha
```

> Requires `vitepress >= 1.6.0` and `vue >= 3.5.0`.

## Quick Start

### 1. VitePress Config (`docs/.vitepress/config.mts`)

```ts
import { defineValanceConfig } from '@mizauka/valance-ui-vitepress-theme/config'

export default defineValanceConfig({
  title: 'My Reading Workbench',
  description: 'Powered by Valance UI',
  storagePrefix: 'my-blog',
})
```

### 2. Theme Entry (`docs/.vitepress/theme/index.ts`)

```ts
import '@mizauka/valance-ui-vitepress-theme/style.css'
import { createValanceTheme } from '@mizauka/valance-ui-vitepress-theme'

export default createValanceTheme({
  // Optional posts & config overrides
})
```

## License

MIT © Mizauka
