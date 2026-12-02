import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import serveClientAssets from '../scripts/vite-client-assets.js'

export default defineConfig(({ command }) => ({
  root: fileURLToPath(new URL('.', import.meta.url)),
  cacheDir: fileURLToPath(new URL('../node_modules/.vite-delivery', import.meta.url)),
  base: command === 'build' ? '/delivery/' : '/',
  plugins: [serveClientAssets(), react()],
  server: {
    host: '127.0.0.1',
    port: 5175,
    proxy: { '/api': 'http://127.0.0.1:3000' },
  },
  build: {
    outDir: fileURLToPath(new URL('../dist/delivery', import.meta.url)),
    emptyOutDir: true,
  },
}))
