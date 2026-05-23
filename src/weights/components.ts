/** Component loaders for weight windows. Only imported in renderer. */
export const weightComponents: Record<string, () => Promise<unknown>> = {
  'bing-wallpaper': () => import('./bing-wallpaper/BingWallpaper.vue')
}

/** Config panel components rendered inside the main launcher window. */
export const configComponents: Record<string, () => Promise<unknown>> = {
  'bing-wallpaper': () => import('./bing-wallpaper/BingWallpaperConfig.vue')
}
