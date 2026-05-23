<script setup lang="ts">
import { ref, watch, defineAsyncComponent, computed } from 'vue'
import { useTheme } from './composables/useTheme'
import { weights } from '@weights/index'
import { weightComponents, configComponents } from '@weights/components'
import SettingsGeneral from './components/SettingsGeneral.vue'
import SettingsAbout from './components/SettingsAbout.vue'
import LauncherPage from './components/LauncherPage.vue'

const { resolvedTheme } = useTheme()

// Detect if running as a weight window
const params = new URLSearchParams(window.location.search)
const weightId = params.get('weight')

const weightLoader = weightId ? weightComponents[weightId] : null
const weightWindowComponent = weightLoader ? defineAsyncComponent(weightLoader) : null

// --- Launcher mode sections ---
type Section = 'general' | 'about' | 'launcher' | `config:${string}`
const activeSection = ref<Section>('launcher')

// Resolve the component to render in the content area
const contentComponent = computed(() => {
  if (activeSection.value === 'general') return SettingsGeneral
  if (activeSection.value === 'about') return SettingsAbout
  if (activeSection.value === 'launcher') return LauncherPage
  if (activeSection.value.startsWith('config:')) {
    const id = activeSection.value.slice(7)
    const loader = configComponents[id]
    if (loader) return defineAsyncComponent(loader)
  }
  return LauncherPage
})

async function launchWeight(id: string): Promise<void> {
  await window.api.weight.launch(id)
}

function showConfig(id: string): void {
  activeSection.value = `config:${id}` as Section
}

// Sync theme to HTML
watch(
  resolvedTheme,
  (theme) => {
    document.documentElement.dataset.bsTheme = theme
  },
  { immediate: true }
)
</script>

<template>
  <!-- Weight window mode -->
  <component v-if="weightId && weightWindowComponent" :is="weightWindowComponent" />

  <!-- Launcher mode -->
  <div v-else class="d-flex h-100 overflow-hidden">
    <!-- Sidebar -->
    <nav class="d-flex flex-column border-end bg-body-tertiary pt-3" style="width: 200px; min-width: 200px">
      <div class="px-3 pb-3 mb-2 border-bottom">
        <h6 class="m-0 fw-semibold">Desktop</h6>
      </div>

      <!-- Settings section -->
      <div class="nav flex-column px-2 gap-1">
        <p class="px-3 mb-1 mt-1 text-uppercase small fw-semibold text-body-tertiary">Settings</p>
        <button
          class="nav-link text-start px-3 py-2 rounded"
          :class="activeSection === 'general' ? 'active bg-primary text-white' : 'text-body'"
          @click="activeSection = 'general'"
        >
          <font-awesome-icon :icon="['fas', 'gear']" class="me-2" />
          General
        </button>
        <button
          class="nav-link text-start px-3 py-2 rounded"
          :class="activeSection === 'about' ? 'active bg-primary text-white' : 'text-body'"
          @click="activeSection = 'about'"
        >
          <font-awesome-icon :icon="['fas', 'circle-info']" class="me-2" />
          About
        </button>
      </div>

      <div class="border-top my-2" />

      <!-- Weights section -->
      <div class="nav flex-column px-2 gap-1">
        <p class="px-3 mb-1 mt-1 text-uppercase small fw-semibold text-body-tertiary">Weights</p>
        <button
          class="nav-link text-start px-3 py-2 rounded"
          :class="activeSection === 'launcher' ? 'active bg-primary text-white' : 'text-body'"
          @click="activeSection = 'launcher'"
        >
          <font-awesome-icon :icon="['fas', 'th']" class="me-2" />
          Launcher
        </button>
        <button
          v-for="w in weights"
          :key="w.id"
          class="nav-link text-start px-3 py-2 rounded"
          :class="activeSection === 'config:' + w.id ? 'active bg-primary text-white' : 'text-body'"
          @click="showConfig(w.id)"
        >
          <font-awesome-icon :icon="['fas', w.faIcon]" class="me-2" />
          {{ w.name }}
        </button>
      </div>
    </nav>

    <!-- Content -->
    <main class="flex-grow-1 p-4 overflow-auto">
      <component :is="contentComponent" @launch="launchWeight" @config="showConfig" />
    </main>
  </div>
</template>
