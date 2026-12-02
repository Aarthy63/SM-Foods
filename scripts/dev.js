import { execSync, spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const devPorts = [3000, 5173, 5174, 5175]

function pidsListeningOnPort(port) {
  if (process.platform === 'win32') {
    try {
      const out = execSync(`netstat -ano -p tcp | findstr "127.0.0.1:${port} "`, {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      })
      const pids = new Set()
      for (const line of out.split('\n')) {
        const match = line.trim().match(/LISTENING\s+(\d+)\s*$/i)
        if (match) pids.add(Number(match[1]))
      }
      return [...pids]
    } catch {
      return []
    }
  }
  try {
    const out = execSync(`lsof -ti tcp:${port} -sTCP:LISTEN`, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    return out
      .split('\n')
      .map((s) => Number(s.trim()))
      .filter((pid) => pid > 0)
  } catch {
    return []
  }
}

function killPid(pid) {
  if (!pid || pid === process.pid) return
  try {
    if (process.platform === 'win32') {
      execSync(`taskkill /PID ${pid} /T /F`, { stdio: 'ignore' })
    } else {
      process.kill(pid, 'SIGTERM')
    }
  } catch {
    /* already gone */
  }
}

function stopStaleDevServers() {
  for (const port of devPorts) {
    for (const pid of pidsListeningOnPort(port)) killPid(pid)
  }
}

stopStaleDevServers()
const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')

const colors = { api: '\x1b[33m', client: '\x1b[36m', admin: '\x1b[35m', delivery: '\x1b[32m' }
const reset = '\x1b[0m'

const tasks = [
  { name: 'api', args: ['server/index.js'] },
  { name: 'client', args: [viteBin, '--config', 'client/vite.config.js'] },
  { name: 'admin', args: [viteBin, '--config', 'admin/vite.config.js'] },
  { name: 'delivery', args: [viteBin, '--config', 'delivery/vite.config.js'] },
]

let shuttingDown = false
const children = []

for (const task of tasks) {
  const child = spawn(process.execPath, task.args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] })
  children.push(child)
  const label = `${colors[task.name]}${task.name.padEnd(6)}${reset}`

  for (const stream of [child.stdout, child.stderr]) {
    let buffer = ''
    stream.setEncoding('utf8')
    stream.on('data', (chunk) => {
      buffer += chunk
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''
      for (const line of lines) if (line.trim()) console.log(`${label} ${line}`)
    })
  }

  child.on('exit', (code) => {
    if (shuttingDown) return
    console.error(`${label} exited with code ${code}`)
    if (task.name === 'api' && code === 0) {
      console.error(
        `${colors.api}api${reset}   If this happened right after startup, port 3000 may still be in use (close other node processes and run npm run dev again).`
      )
    }
    shutdown(code ?? 1)
  })
}

function killChild(child) {
  if (!child?.pid) return
  if (process.platform === 'win32') {
    try {
      execSync(`taskkill /PID ${child.pid} /T /F`, { stdio: 'ignore' })
    } catch {
      child.kill()
    }
  } else {
    child.kill('SIGTERM')
  }
}

function shutdown(code = 0) {
  if (shuttingDown) return
  shuttingDown = true
  for (const child of children) killChild(child)
  setTimeout(() => process.exit(code), 300)
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))
