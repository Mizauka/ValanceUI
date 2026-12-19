import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  optimizeDeps: {
    exclude: ['@mizauka/valance-ui-react'],
  },
  server: {
    port: 5176,
    host: true,
  },
})
