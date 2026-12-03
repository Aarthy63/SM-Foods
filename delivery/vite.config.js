import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import serveClientAssets from '../scripts/vite-client-assets.js'

const projectRoot = fileURLToPath(new URL('..', import.meta.url))

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, projectRoot, '')
  const viteApiUrl = env.VITE_API_URL || 'https://sm-foods-server.onrender.com'
  const staticSite = env.VITE_RENDER_STATIC === '1' || env.VITE_RENDER_STATIC === 'true'
  const base = staticSite ? '/' : command === 'build' ? '/delivery/' : '/'

  return {
    root: fileURLToPath(new URL('.', import.meta.url)),
    publicDir: fileURLToPath(new URL('../client/public', import.meta.url)),
    envDir: projectRoot,
    cacheDir: fileURLToPath(new URL('../node_modules/.vite-delivery', import.meta.url)),
    base,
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
    ...(command === 'build'
      ? { define: { 'import.meta.env.VITE_API_URL': JSON.stringify(viteApiUrl) } }
      : {}),
  }
})