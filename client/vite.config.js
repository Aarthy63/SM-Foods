import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

const projectRoot = fileURLToPath(new URL('..', import.meta.url))

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, projectRoot, '')
  const viteApiUrl = env.VITE_API_URL || 'https://sm-foods-server.onrender.com'
  const buildDefine =
    command === 'build'
      ? { define: { 'import.meta.env.VITE_API_URL': JSON.stringify(viteApiUrl) } }
      : {}

  return {
    root: fileURLToPath(new URL('.', import.meta.url)),
    envDir: projectRoot,
    cacheDir: fileURLToPath(new URL('../node_modules/.vite-client', import.meta.url)),
    plugins: [react()],
    server: {
      host: '127.0.0.1',
      port: 5173,
      proxy: { '/api': 'http://127.0.0.1:3000' },
    },
    build: {
      outDir: fileURLToPath(new URL('../dist/client', import.meta.url)),
      emptyOutDir: true,
    },
    ...buildDefine,
  }
})
