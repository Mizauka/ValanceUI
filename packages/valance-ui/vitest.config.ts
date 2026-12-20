import { defineConfig } from 'vitest/config'

export default defineConfig({
  esbuild: {
    jsx: 'transform',
    jsxFactory: 'vl',
    jsxFragment: 'VlFragment',
  },
  test: {
    environment: 'happy-dom',
    include: ['src/__tests__/**/*.test.{ts,tsx}'],
  },
})
