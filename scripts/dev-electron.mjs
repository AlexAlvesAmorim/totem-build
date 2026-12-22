import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const DEV_URL = 'http://localhost:5173'
const isWindows = process.platform === 'win32'

function run(command, args, options = {}) {
  return spawn(command, args, {
    stdio: 'inherit',
    shell: isWindows,
    ...options,
  })
}

function waitForExit(child) {
  return new Promise((resolve) => {
    child.on('exit', (code) => resolve(code ?? 0))
    child.on('error', () => resolve(1))
  })
}

async function waitForVite(timeoutMs = 30000) {
  const inicio = Date.now()
  while (Date.now() - inicio < timeoutMs) {
    try {
      const resposta = await fetch(DEV_URL)
      if (resposta.ok) return true
    } catch {
      // vite ainda subindo
    }
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  return false
}

// 1) Compila main/preload para dist/electron
const tsc = run('npx', ['tsc', '-p', 'tsconfig.node.json'])
if ((await waitForExit(tsc)) !== 0) process.exit(1)

// 2) Sobe o Vite
const vite = run('npx', ['vite', '--host', '127.0.0.1', '--port', '5173', '--strictPort'])
if (!(await waitForVite())) {
  vite.kill()
  console.error('Vite não respondeu em http://localhost:5173')
  process.exit(1)
}

// 3) Sobe o Electron apontando para o dev server
const electronPath = require('electron')
const electron = spawn(electronPath, ['dist/electron/main/index.js'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_DEV_SERVER_URL: DEV_URL },
})

const encerrar = () => {
  if (!vite.killed) vite.kill()
}
process.on('SIGINT', () => {
  encerrar()
  electron.kill()
  process.exit(0)
})

const codigo = await waitForExit(electron)
encerrar()
process.exit(codigo)
