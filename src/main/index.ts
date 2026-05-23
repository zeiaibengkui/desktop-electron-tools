import { app, BrowserWindow, shell, Tray, Menu, nativeImage } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { registerIpcHandlers } from './ipc'
import { weights } from '../weights'
import { createWeightWindow } from './weightManager'

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let isQuitting = false

const TRAY_ICON_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAADsUlEQVR4nOWWTU/qaBTH/QCDiBRKKy22HcpDabEUSlMeINRYUkTrEF8QLkZCIheMiVyvCSQk5iYYXDgLXWhi7sKNLE1ujCt3xuQuXbi9K7/BfIQJs3D0jsm81s0kZ31+53n+//My8oPrR0tj5H8DsKFgFAvZcd6OC3acH8VCNhT8BwAbGrDjgoOQxifjTjqBMBBhkggDnXRifDLuICQ7LtjQwD8E2HHeQcYQGrrYDAp0D2dgoVmMz2OhWQ9noEB3sRmEhg4yZsf5vwewudkxr+ikVDereTgDD5veyCIRLZKxEimXyViJiBa9kUU8bHo4w81qTkod84o2N/uXAMPsRARhIAp0XDAJacUXr1BqjYZ1JtVgUk0m1aBhnVJrvniFkFZwwUSBjjBwjIj8kfEKYMwrDrMHsxNTBVIuU2qNSW/6tVZgZhfobZDtAL0dmNn1ay0mvUmpNVIuT0wV0GB2yPCKfwKw47yTUlGgT0wVfHKFhnW/tg30Npfb4+d6gtkXFg4Es8/P9bjcHtDbfm2bhnWfXBkygO6k1O/0eAGwoQEHGXOzGi6YpFymYZ2d/hA0uvz8frhwKC4fS8UTafVUKp6Iy8fhwiE/vx80uuz0BxrWSbmMC6ab1Rxk7LmvRl6WLyA09HAGIa1Qas2vbQeNrmD2xaWjaOlMXjtX1i+U6kBZv5DXzqOlM3HpSDD7QaPr17YptUZIKx7OQGhox4XXAQ5CcrEZPGz64hUmvQn0Nj+/Ly4dxd59VqqDxMYlbFwlm9ewcZXYuFSqg9i7z+LSET+/D/Q2k970xSt42HSxGQchvQKwoWB8Mo4C3RtZ/K38FpfbCxcOo6UzpTqA77+kt24yrVtt5y7Tuk1v3cD3X5TqIFo6CxcOudyeX2tRas0bWUSBPj4Zf+rz3wGjWMhJJ4b/Ey3SsB6Y2eXneuLysbx2nti4TG/dTH/8qnfus90HvXM//fFreusmsXEpr52Ly8f8XC8ws0vDOhEtejjDSSdGsdD3ADvOIwzEQrNkrMSkGkBvC2ZfKp4o6xewcZVp3eqd+9ynb/neY+7TN71zn2ndwsaVsn4hFU8Esz/8pVSDjJWw0CzCwCcvjbxQmElifJ6Uy0yqCbIdYeFAWj1VqoNk81rbuct2H/K9x59+/iXfe8x2H7Sdu2TzWqkOpNVTYeEAZDtMqknKZYzPI0zySec3fIHlGljuIsv74C062fJZZPk0fYt98BYbzfKd/FwPq66K576y8C56SbLmsvv3YTngV8hVPBYpQoHwAAAAAElFTkSuQmCC'

const appName = 'Desktop'

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 720,
    height: 540,
    minWidth: 600,
    minHeight: 400,
    show: false,
    autoHideMenuBar: true,
    resizable: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault()
      mainWindow?.hide()
    }
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function rebuildTrayMenu(): void {
  if (!tray) return

  const weightItems = weights.map((w) => ({
    label: `${w.icon} ${w.name}`,
    click: () => createWeightWindow(w.id, w.name, w.windowSize)
  }))

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show / Hide',
      click: toggleWindow
    },
    ...(weightItems.length > 0 ? [{ type: 'separator' as const }, ...weightItems] : []),
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        isQuitting = true
        app.quit()
      }
    }
  ])

  tray.setContextMenu(contextMenu)
}

function createTray(): void {
  const icon = nativeImage.createFromBuffer(
    Buffer.from(TRAY_ICON_BASE64, 'base64'),
    { width: 32, height: 32 }
  )
  tray = new Tray(icon)
  tray.setToolTip(appName)
  tray.on('click', toggleWindow)
  rebuildTrayMenu()
}

function toggleWindow(): void {
  if (!mainWindow) return
  if (mainWindow.isVisible()) {
    mainWindow.hide()
  } else {
    mainWindow.show()
    mainWindow.focus()
  }
}

// Single instance
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.show()
      mainWindow.focus()
    }
  })

  app.whenReady().then(() => {
    electronApp.setAppUserModelId('com.desktop')

    app.on('browser-window-created', (_, window) => {
      optimizer.watchWindowShortcuts(window)
    })

    app.on('before-quit', () => {
      isQuitting = true
    })

    registerIpcHandlers()
    createWindow()
    createTray()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow()
      } else {
        mainWindow?.show()
      }
    })
  })

  app.on('window-all-closed', () => {
    // Tray keeps running; quit only via tray menu
  })
}
