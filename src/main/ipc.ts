import { ipcMain, app, net, nativeTheme, BrowserWindow } from 'electron'
import { createWriteStream, existsSync, mkdirSync } from 'fs'
import { join } from 'path'
import { exec } from 'child_process'
import { homedir } from 'os'
import { createWeightWindow } from './weightManager'
import { weights } from '../weights'
import { createSyncState } from './syncState'

export type ThemeMode = 'light' | 'dark' | 'system'

export interface Settings {
  theme: ThemeMode
  bingWallpaperCollectPath: string
}

const settingsDefaults: Settings = {
  theme: 'system',
  bingWallpaperCollectPath: join(homedir(), 'Pictures', 'BingWallpapers')
}

/** Synced settings — auto-persists to disk and broadcasts to all windows. */
export const settings = createSyncState<Settings>('settings', settingsDefaults)

function resolvePath(p: string): string {
  if (p.startsWith('~/')) return join(homedir(), p.slice(2))
  return p
}

export function registerIpcHandlers(): void {
  // --- Versions ---
  ipcMain.handle('versions:get', () => ({
    app: app.getVersion(),
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    platform: process.platform,
    arch: process.arch
  }))

  // --- Wallpaper download ---
  ipcMain.handle(
    'wallpaper:download',
    async (
      _event,
      { url, filename, dir }: { url: string; filename: string; dir: string }
    ): Promise<string> => {
      const outDir = resolvePath(dir)
      if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true })
      const outPath = join(outDir, filename)

      const response = await net.fetch(url)
      if (!response.ok || !response.body) {
        throw new Error(`Failed to download: ${response.status}`)
      }

      const reader = response.body.getReader()
      const writer = createWriteStream(outPath)

      return new Promise((resolve, reject) => {
        writer.on('error', reject)
        writer.on('finish', () => resolve(outPath))

        function pump(): void {
          reader.read().then(({ done, value }) => {
            if (done) return writer.end()
            writer.write(Buffer.from(value))
            pump()
          }, reject)
        }
        pump()
      })
    }
  )

  // --- Wallpaper set (dms) ---
  ipcMain.handle(
    'wallpaper:set-as',
    async (_event, filepath: string): Promise<boolean> => {
      const resolved = resolvePath(filepath)
      return new Promise((resolve, reject) => {
        exec(`dms ipc call wallpaper set "${resolved}"`, (error) => {
          if (error) reject(new Error(`dms failed: ${error.message}`))
          else resolve(true)
        })
      })
    }
  )

  // --- Non-CORS fetch proxy ---
  ipcMain.handle(
    'fetch:proxy',
    async (
      _event,
      { url, options }: { url: string; options?: RequestInit }
    ): Promise<{ body: string; status: number; headers: Record<string, string> }> => {
      const response = await net.fetch(url, {
        method: options?.method,
        headers: options?.headers as Record<string, string> | undefined,
        body: options?.body as string | undefined
      })

      const responseHeaders: Record<string, string> = {}
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value
      })

      const contentType = response.headers.get('content-type') || ''
      let body: string
      if (contentType.includes('text') || contentType.includes('json') || contentType.includes('xml')) {
        body = await response.text()
      } else {
        const buffer = await response.arrayBuffer()
        body = Buffer.from(buffer).toString('base64')
      }

      return { body, status: response.status, headers: responseHeaders }
    }
  )

  // --- Native theme ---
  ipcMain.handle('native-theme:get', () =>
    nativeTheme.shouldUseDarkColors ? 'dark' : 'light'
  )

  nativeTheme.on('updated', () => {
    const theme = nativeTheme.shouldUseDarkColors ? 'dark' : 'light'
    BrowserWindow.getAllWindows().forEach((win) => {
      if (!win.isDestroyed()) {
        win.webContents.send('native-theme:changed', theme)
      }
    })
  })

  // --- Notify (notify-send) ---
  ipcMain.handle(
    'notify:send',
    async (_event, title: string, body: string): Promise<void> => {
      return new Promise((resolve, reject) => {
        exec(`notify-send "${title.replace(/"/g, '\\"')}" "${body.replace(/"/g, '\\"')}"`, (error) => {
          if (error) reject(new Error(`notify-send failed: ${error.message}`))
          else resolve()
        })
      })
    }
  )

  // --- Weight launch ---
  ipcMain.handle('weight:launch', (_event, id: string) => {
    const def = weights.find((w) => w.id === id)
    if (!def) throw new Error(`Unknown weight: ${id}`)
    createWeightWindow(def.id, def.name, def.windowSize)
    return true
  })
}
