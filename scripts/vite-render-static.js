import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const app = process.argv[2]
const configs = { admin: 'admin/vite.config.js', delivery: 'delivery/vite.config.js', client: 'client/vite.config.js' }
const config = configs[app]
if (!config) {
  console.error('Usage: node scripts/vite-render-static.js <client|admin|delivery>')
  process.exit(1)
}

const env = { ...process.env, VITE_RENDER_STATIC: '1' }
const result = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--config', config], {
  cwd: root,
  env,
  stdio: 'inherit',
})

process.exit(result.status ?? 1)