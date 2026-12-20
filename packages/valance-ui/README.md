# @mizauka/valance-ui

Unified single-package Valance UI design system for **Vue 3** and **React 18 / 19**, powered by a single component specification codebase (`defineVlComponent` + `VlSignal` + `VlNode`), shared unscoped CSS tokens/stylesheets, and thin native framework adapters (`adaptToVue` & `adaptToReact`).

## Subpath Exports

| Import Path | Target | Description |
| --- | --- | --- |
| `@mizauka/valance-ui` | Framework-agnostic core | Pure TS physics (`VlSpring`), Monet color engine, 35 M3E vector shapes, stores, DOM controllers, and `defineVlComponent` specs |
| `@mizauka/valance-ui/vue` | Vue 3.4+ | Native Vue 3 components, `ValanceUI` plugin, `Ref`/`ComputedRef` composables, and Volar `GlobalComponents` types |
| `@mizauka/valance-ui/react` | React 18 / 19 | Native `forwardRef` React components, `ValanceProvider`, and `useSyncExternalStore` hooks |
| `@mizauka/valance-ui/style.css` | Shared CSS | Canonical unscoped design tokens, reset, and component styles shared identically by Vue and React |

## Quick Start

### Vue 3

```ts
import { createApp } from 'vue'
import ValanceUI, { VlButton, useThemeMode } from '@mizauka/valance-ui/vue'
import '@mizauka/valance-ui/style.css'
```

### React 18 / 19

```tsx
import { ValanceProvider, VlButton, useThemeMode } from '@mizauka/valance-ui/react'
import '@mizauka/valance-ui/style.css'
```
