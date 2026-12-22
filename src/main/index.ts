import { app, BrowserWindow, globalShortcut, ipcMain, screen } from 'electron'
import path from 'node:path'
import { initDatabase, registerDatabaseHandlers } from './database'
import { registerPrintHandler } from './print'

let mainWindow: BrowserWindow | null = null
let shortcutsRegistered = false

function registrarAtalhosQuiosque(): void {
  if (shortcutsRegistered) return
  shortcutsRegistered = true

  // Bloqueia teclas de sair do quiosque (segurança física do totem)
  globalShortcut.register('Alt+F4', () => {})
  globalShortcut.register('Ctrl+W', () => {})
  globalShortcut.register('F12', () => {})
  globalShortcut.register('CommandOrControl+Shift+I', () => {})
  globalShortcut.register('Alt+Tab', () => {})
}

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize

  mainWindow = new BrowserWindow({
    width,
    height,
    x: 0,
    y: 0,
    fullscreen: true,
    frame: false,          // Sem barra de título do Windows
    kiosk: true,           // Modo quiosque do Electron (sem barra de tarefas, sem sair)
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false, // Segurança: renderer não acessa Node diretamente
      sandbox: true,
    },
  })

  mainWindow.webContents.on('context-menu', (event) => event.preventDefault())

  // Carrega o app React
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    // __dirname = .../electron/main (dev: dist/electron/main; pacote: app.asar/electron/main)
    // renderer fica em ../../renderer/index.html nos dois casos
    mainWindow.loadFile(path.join(__dirname, '../../renderer/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

const hasSingleInstanceLock = app.requestSingleInstanceLock()
if (!hasSingleInstanceLock) {
  app.quit()
} else {
  app.whenReady().then(() => {
    initDatabase()
    createWindow()
    registrarAtalhosQuiosque()

    registerDatabaseHandlers(ipcMain, () => mainWindow)
    registerPrintHandler(ipcMain)

    // Inicia junto com o Windows (somente a versão instalada; dev não polui o autostart)
    if (app.isPackaged) {
      app.setLoginItemSettings({ openAtLogin: true })
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })

  app.on('before-quit', () => {
    globalShortcut.unregisterAll()
    shortcutsRegistered = false
  })
}
