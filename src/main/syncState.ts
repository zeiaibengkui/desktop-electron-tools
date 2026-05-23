import { ipcMain, app, BrowserWindow } from 'electron'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'

const stores = new Map<string, Record<string, unknown>>()

function broadcast(event: string, ...args: unknown[]): void {
  BrowserWindow.getAllWindows().forEach((win) => {
    if (!win.isDestroyed()) {
      win.webContents.send(event, ...args)
    }
  })
}

/**
 * Creates a synced state object in the main process.
 *
 * - Returns a `Proxy` — set a property to persist to disk and broadcast to all windows.
 * - Data is stored in `<userData>/<namespace>.json`.
 * - Registers IPC handlers so renderers can `get` / `set` the state.
 */
export function createSyncState<T extends Record<string, unknown>>(
  namespace: string,
  defaults: T
): T {
  const filePath = join(app.getPath('userData'), `${namespace}.json`)

  // Load from disk or initialize with defaults
  let data: Record<string, unknown>
  if (existsSync(filePath)) {
    try {
      const raw = readFileSync(filePath, 'utf-8')
      data = { ...defaults, ...JSON.parse(raw) }
    } catch {
      data = { ...defaults }
    }
  } else {
    data = { ...defaults }
  }

  stores.set(namespace, data)

  // Write to disk
  function persist(): void {
    const dir = dirname(filePath)
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
    writeFileSync(filePath, JSON.stringify(data, null, 2))
  }

  // Register IPC handlers (idempotent — subsequent calls no-op since ipcMain handles once)
  ipcMain.handle('sync-state:get', (_event, ns: string) => {
    if (ns !== namespace) return undefined
    return { ...stores.get(namespace) }
  })

  ipcMain.handle('sync-state:set', (_event, { ns, value }: { ns: string; value: Record<string, unknown> }) => {
    if (ns !== namespace) return false
    Object.assign(data, value)
    persist()
    broadcast('sync-state:changed', ns, { ...data })
    return true
  })

  // Return a Proxy that auto-persists on every set
  return new Proxy(data, {
    get(target, prop: string | symbol): unknown {
      return Reflect.get(target, prop)
    },
    set(target, prop: string | symbol, value: unknown): boolean {
      const result = Reflect.set(target, prop, value)
      if (result) {
        persist()
        broadcast('sync-state:changed', namespace, { ...target })
      }
      return result
    },
    deleteProperty(target, prop: string | symbol): boolean {
      const result = Reflect.deleteProperty(target, prop)
      if (result) {
        persist()
        broadcast('sync-state:changed', namespace, { ...target })
      }
      return result
    }
  }) as unknown as T
}
