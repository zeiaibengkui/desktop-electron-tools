export interface WeightDefinition {
  id: string
  name: string
  icon: string
  faIcon: string
  description?: string
  windowSize?: { width: number; height: number }
}

export const weights: WeightDefinition[] = [
  {
    id: 'bing-wallpaper',
    name: 'Bing Wallpaper',
    icon: '🏞',
    faIcon: 'mountain',
    description: 'Browse, collect, and set daily Bing wallpapers',
    windowSize: { width: 1100, height: 750 }
  }
]
