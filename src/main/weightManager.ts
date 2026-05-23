import { BrowserWindow } from 'electron'
import { join } from 'path'
import { is } from '@electron-toolkit/utils'

const weightWindows = new Map<string, BrowserWindow>()

export function createWeightWindow(
  id: string,
  title: string,
  size = { width: 1000, height: 700 }
): BrowserWindow {
  const existing = weightWindows.get(id)
  if (existing && !existing.isDestroyed()) {
    existing.show()
    existing.focus()
    return existing
  }

  const win = new BrowserWindow({
    width: size.width,
    height: size.height,
    title,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'] + `?weight=${id}`)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'), {
      query: { weight: id }
    })
  }

  weightWindows.set(id, win)
  win.on('closed', () => {
    weightWindows.delete(id)
  })

  return win
}

export function getWeightWindowIds(): string[] {
  return Array.from(weightWindows.keys())
}
