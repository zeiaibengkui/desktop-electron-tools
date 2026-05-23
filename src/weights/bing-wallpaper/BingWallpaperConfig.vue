<script setup lang="ts">
import { useSyncState } from '@/composables/useSyncState'

const settings = useSyncState<Settings>('settings', {
  theme: 'system',
  bingWallpaperCollectPath: ''
})

function update(key: keyof Settings, value: unknown): void {
  settings.value = { ...settings.value, [key]: value } as Settings
}
</script>

<template>
  <div>
    <h5><font-awesome-icon :icon="['fas', 'mountain']" class="me-2" />Bing Wallpaper</h5>
    <p class="text-body-secondary">Weight configuration</p>

    <div class="mt-4 p-3 border rounded">
      <label class="fw-medium">Collect Path</label>
      <div class="text-body-secondary small mb-2">
        Directory where downloaded wallpapers are saved
      </div>
      <input
        class="form-control form-control-sm"
        type="text"
        :value="settings.bingWallpaperCollectPath"
        @change="update('bingWallpaperCollectPath', ($event.target as HTMLInputElement).value)"
      />
    </div>
  </div>
</template>
