import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const backend = {
  target: 'https://sfeg-system.runasp.net',
  changeOrigin: true,
  secure: true,
}

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': backend,
      '/Account': backend,
    },
  },
  preview: {
    proxy: {
      '/api': backend,
      '/Account': backend,
    },
  },
})
