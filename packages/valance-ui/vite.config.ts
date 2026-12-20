import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  esbuild: {
    jsx: 'transform',
    jsxFactory: 'vl',
    jsxFragment: 'VlFragment',
  },
  build: {
    lib: {
      entry: {
        core: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
        vue: fileURLToPath(new URL('./src/vue.ts', import.meta.url)),
        react: fileURLToPath(new URL('./src/react.ts', import.meta.url)),
      },
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.mjs`,
      cssFileName: 'style',
    },
    cssCodeSplit: false,
    rollupOptions: {
      external: ['vue', 'react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
      output: {
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith('.css')) return 'style.css'
          return assetInfo.name || 'asset'
        },
      },
    },
  },
})
