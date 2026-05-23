import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const api = {
  syncState: {
    get: <T>(ns: string): Promise<T> => ipcRenderer.invoke('sync-state:get', ns),
    set: (ns: string, value: Record<string, unknown>): Promise<boolean> =>
      ipcRenderer.invoke('sync-state:set', { ns, value }),
    onChange: (ns: string, callback: (data: Record<string, unknown>) => void): void => {
      ipcRenderer.on('sync-state:changed', (_event, changedNs: string, data: Record<string, unknown>) => {
        if (changedNs === ns) callback(data)
      })
    }
  },
  versions: {
    get: (): Promise<Record<string, string>> => ipcRenderer.invoke('versions:get')
  },
  wallpaper: {
    download: (url: string, filename: string, dir: string): Promise<string> =>
      ipcRenderer.invoke('wallpaper:download', { url, filename, dir }),
    setAs: (filepath: string): Promise<boolean> =>
      ipcRenderer.invoke('wallpaper:set-as', filepath)
  },
  fetch: (url: string, options?: RequestInit): Promise<{ body: string; status: number; headers: Record<string, string> }> =>
    ipcRenderer.invoke('fetch:proxy', { url, options }),
  nativeTheme: {
    get: (): Promise<'light' | 'dark'> => ipcRenderer.invoke('native-theme:get'),
    onChange: (callback: (theme: 'light' | 'dark') => void): void => {
      ipcRenderer.on('native-theme:changed', (_event, theme: 'light' | 'dark') => {
        callback(theme)
      })
    }
  },
  notify: {
    send: (title: string, body: string): Promise<void> =>
      ipcRenderer.invoke('notify:send', title, body)
  },
  weight: {
    launch: (id: string): Promise<boolean> =>
      ipcRenderer.invoke('weight:launch', id)
  }
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  window.electron = electronAPI
  window.api = api
}
