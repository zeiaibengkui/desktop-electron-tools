<script setup lang="ts">
import { useSyncState } from '../composables/useSyncState'
import { useTheme } from '../composables/useTheme'

const settings = useSyncState<Settings>('settings', {
  theme: 'system'
})
const { resolvedTheme } = useTheme()

function update(key: keyof Settings, value: unknown): void {
  settings.value = { ...settings.value, [key]: value } as Settings
}
</script>

<template>
  <div>
    <h5>General</h5>
    <p class="text-body-secondary">Appearance and preferences</p>

    <!-- Theme -->
    <div class="d-flex align-items-center justify-content-between mt-4 p-3 border rounded">
      <div>
        <div class="fw-medium">Theme</div>
        <div class="text-body-secondary small">
          <template v-if="settings.theme === 'system'">
            Follow system ({{ resolvedTheme }})
          </template>
          <template v-else>
            {{ settings.theme === 'dark' ? 'Dark' : 'Light' }}
          </template>
        </div>
      </div>
      <select
        class="form-select form-select-sm w-auto"
        :value="settings.theme"
        @change="update('theme', ($event.target as HTMLSelectElement).value)"
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </div>
  </div>
</template>
