import { ref, watch } from 'vue'
import { useSyncState } from './useSyncState'

const osTheme = ref<'light' | 'dark'>('light')
let loaded = false

/**
 * Resolved theme state: combines the `theme` setting with OS dark mode detection.
 */
export function useTheme() {
  const settings = useSyncState<Settings>('settings', {
    theme: 'system',
    bingWallpaperCollectPath: ''
  })

  const resolvedTheme = ref<'light' | 'dark'>('light')

  watch(
    [() => settings.value.theme, osTheme],
    ([themeSetting, os]) => {
      resolvedTheme.value = themeSetting === 'system' ? os : themeSetting
    },
    { immediate: true }
  )

  if (!loaded) {
    loaded = true
    window.api.nativeTheme.get().then((t) => {
      osTheme.value = t
    })
    window.api.nativeTheme.onChange((theme) => {
      osTheme.value = theme
    })
  }

  return { resolvedTheme }
}
