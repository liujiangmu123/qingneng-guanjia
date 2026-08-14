import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (
            id.includes('recharts') ||
            id.includes('victory-vendor') ||
            id.includes('d3-') ||
            id.includes('es-toolkit') ||
            id.includes('decimal.js') ||
            id.includes('recompose')
          ) {
            return 'vendor-charts'
          }
          if (id.includes('motion') || id.includes('framer')) {
            return 'vendor-motion'
          }
          if (id.includes('lucide')) {
            return 'vendor-icons'
          }
          return 'vendor'
        },
      },
    },
  },
})
