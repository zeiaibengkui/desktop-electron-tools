/// <reference types="vite/client" />

type ThemeMode = 'light' | 'dark' | 'system'

interface Settings {
  theme: ThemeMode
  bingWallpaperCollectPath: string
}

interface FetchProxyResult {
  body: string
  status: number
  headers: Record<string, string>
}

interface SyncStateAPI {
  get: <T = Record<string, unknown>>(ns: string) => Promise<T>
  set: (ns: string, value: Record<string, unknown>) => Promise<boolean>
  onChange: (ns: string, callback: (data: Record<string, unknown>) => void) => void
}

interface Window {
  electron: import('@electron-toolkit/preload').ElectronAPI
  api: {
    syncState: SyncStateAPI
    versions: {
      get: () => Promise<Record<string, string>>
    }
    wallpaper: {
      download: (url: string, filename: string, dir: string) => Promise<string>
      setAs: (filepath: string) => Promise<boolean>
    }
    fetch: (url: string, options?: RequestInit) => Promise<FetchProxyResult>
    nativeTheme: {
      get: () => Promise<'light' | 'dark'>
      onChange: (callback: (theme: 'light' | 'dark') => void) => void
    }
    notify: {
      send: (title: string, body: string) => Promise<void>
    }
    weight: {
      launch: (id: string) => Promise<boolean>
    }
  }
}
