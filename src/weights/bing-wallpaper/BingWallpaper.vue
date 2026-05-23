<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useSyncState } from '@/composables/useSyncState'

interface WallpaperEntry {
  date: string
  title: string
  imageId: string
  uhdUrl: string
  thumbUrl: string
}

const RAW_URL = 'https://raw.githubusercontent.com/niumoo/bing-wallpaper/main/bing-wallpaper.md'
const PAGE_SIZE = 24

const settings = useSyncState<Settings>('settings', {
  theme: 'system',
  bingWallpaperCollectPath: ''
})
const entries = ref<WallpaperEntry[]>([])
const loaded = ref(false)
const error = ref('')
const page = ref(0)
const selected = ref<WallpaperEntry | null>(null)
const collecting = ref(false)
const settingAs = ref(false)

// Filters
const search = ref('')
const year = ref('')
const month = ref('')

// Available years/months (populated after load)
const years = ref<string[]>([])
const months = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']
const monthLabels: Record<string, string> = {
  '01': 'Jan', '02': 'Feb', '03': 'Mar', '04': 'Apr',
  '05': 'May', '06': 'Jun', '07': 'Jul', '08': 'Aug',
  '09': 'Sep', '10': 'Oct', '11': 'Nov', '12': 'Dec'
}

// Filtered list
const filtered = computed(() => {
  return entries.value.filter((e) => {
    if (search.value && !e.title.toLowerCase().includes(search.value.toLowerCase())) return false
    if (year.value && !e.date.startsWith(year.value)) return false
    if (month.value && e.date.slice(5, 7) !== month.value) return false
    return true
  })
})

const paged = computed(() => filtered.value.slice(0, (page.value + 1) * PAGE_SIZE))
const hasMore = computed(() => paged.value.length < filtered.value.length)

// Reset page when filters change
watch([search, year, month], () => {
  page.value = 0
})

function parseDateFromUrl(url: string): string | null {
  const m = url.match(/OHR\.([^_]+)/)
  return m ? m[1] : null
}

function parseEntry(line: string): WallpaperEntry | null {
  const m = line.match(
    /^(\d{4}-\d{2}-\d{2})\s*\|\s*\[([^\]]+)\]\(([^)]+)\)/
  )
  if (!m) return null
  const [, date, title, rawUrl] = m
  const imageId = parseDateFromUrl(rawUrl)
  if (!imageId) return null
  const uhdUrl = rawUrl.replace(/&rf=.*$/, '').replace(/&pid=.*$/, '')
  const thumbUrl = `${uhdUrl}&pid=hp&w=480`
  return { date, title, imageId, uhdUrl, thumbUrl }
}

async function fetchWallpapers(): Promise<void> {
  try {
    const resp = await window.api.fetch(RAW_URL)
    if (resp.status !== 200) throw new Error(`HTTP ${resp.status}`)
    const all: WallpaperEntry[] = []
    for (const line of resp.body.split('\n')) {
      const entry = parseEntry(line)
      if (entry) all.push(entry)
    }
    entries.value = all
    // Populate year list from data
    const y = [...new Set(all.map((e) => e.date.slice(0, 4)))]
    years.value = y.sort().reverse()
    loaded.value = true
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Failed to load wallpapers'
  }
}

async function collect(entry: WallpaperEntry): Promise<void> {
  collecting.value = true
  try {
    const filename = `${entry.date}-${entry.imageId}.jpg`
    const path = await window.api.wallpaper.download(
      entry.uhdUrl,
      filename,
      settings.value.bingWallpaperCollectPath
    )
    await window.api.notify.send('Bing Wallpaper', `Saved to ${path}`)
  } catch (e) {
    await window.api.notify.send(
      'Bing Wallpaper',
      `Download failed: ${e instanceof Error ? e.message : e}`
    )
  } finally {
    collecting.value = false
  }
}

async function setAsWallpaper(entry: WallpaperEntry): Promise<void> {
  settingAs.value = true
  try {
    const filename = `${entry.date}-${entry.imageId}.jpg`
    const path = await window.api.wallpaper.download(
      entry.uhdUrl,
      filename,
      settings.value.bingWallpaperCollectPath
    )
    await window.api.wallpaper.setAs(path)
    await window.api.notify.send('Bing Wallpaper', 'Wallpaper set successfully')
  } catch (e) {
    await window.api.notify.send(
      'Bing Wallpaper',
      `Failed: ${e instanceof Error ? e.message : e}`
    )
  } finally {
    settingAs.value = false
  }
}

function loadMore(): void {
  page.value++
}

onMounted(fetchWallpapers)
</script>

<template>
  <div class="p-4">
    <h5>Bing Wallpaper</h5>
    <p class="text-body-secondary">
      Browse and collect daily Bing wallpapers
      <span v-if="loaded">({{ filtered.length }} / {{ entries.length }})</span>
    </p>

    <!-- Loading -->
    <div v-if="!loaded && !error" class="text-center py-5">
      <div class="spinner-border text-primary" role="status" />
      <p class="mt-2 text-body-secondary">Loading wallpapers...</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="alert alert-danger">{{ error }}</div>

    <!-- Filters -->
    <div v-if="loaded" class="d-flex flex-wrap gap-2 mb-3 align-items-center">
      <input
        v-model="search"
        class="form-control form-control-sm"
        type="search"
        placeholder="Search titles..."
        style="max-width: 220px"
      />
      <select v-model="year" class="form-select form-select-sm" style="width: auto">
        <option value="">All years</option>
        <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
      </select>
      <select v-model="month" class="form-select form-select-sm" style="width: auto">
        <option value="">All months</option>
        <option v-for="m in months" :key="m" :value="m">{{ monthLabels[m] }}</option>
      </select>
    </div>

    <!-- Grid -->
    <div v-if="loaded" class="row g-2">
      <div
        v-for="entry in paged"
        :key="entry.date"
        class="col-6 col-md-4 col-lg-3"
      >
        <div
          class="card border-0 shadow-sm"
          style="cursor: pointer"
          @click="selected = entry"
        >
          <div class="ratio ratio-16x9 bg-body-tertiary rounded overflow-hidden">
            <img
              :src="entry.thumbUrl"
              :alt="entry.title"
              class="object-fit-cover"
              loading="lazy"
            />
          </div>
          <div class="card-body px-2 py-1 small text-truncate">
            <div class="text-truncate fw-medium">{{ entry.title }}</div>
            <div class="text-body-secondary">{{ entry.date }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty state -->
    <div
      v-if="loaded && filtered.length === 0"
      class="text-center py-5 text-body-secondary"
    >
      No wallpapers match your filters
    </div>

    <!-- Load more -->
    <div v-if="hasMore" class="text-center mt-3">
      <button class="btn btn-outline-primary btn-sm" @click="loadMore">
        Load more ({{ filtered.length - paged.length }} remaining)
      </button>
    </div>

    <!-- Preview overlay -->
    <Teleport to="body">
      <div
        v-if="selected"
        class="modal d-block"
        tabindex="-1"
        style="background: rgba(0,0,0,.6)"
        @click.self="selected = null"
      >
        <div
          class="modal-dialog modal-xl modal-dialog-centered"
          @click.self="selected = null"
        >
          <div class="modal-content">
            <div class="modal-header border-0 pb-0">
              <div>
                <h6 class="modal-title">{{ selected.title }}</h6>
                <small class="text-body-secondary">{{ selected.date }}</small>
              </div>
              <button class="btn-close" @click="selected = null" />
            </div>
            <div class="modal-body text-center">
              <img
                :src="selected.uhdUrl"
                :alt="selected.title"
                class="img-fluid rounded"
                style="max-height: 60vh"
              />
            </div>
            <div class="modal-footer border-0 justify-content-between">
              <div>
                <button
                  class="btn btn-outline-secondary btn-sm"
                  :disabled="collecting"
                  @click="collect(selected)"
                >
                  <template v-if="collecting">Downloading...</template>
                  <template v-else>
                    <font-awesome-icon :icon="['fas', 'download']" class="me-1" /> Collect
                  </template>
                </button>
              </div>
              <div>
                <button
                  class="btn btn-primary btn-sm"
                  :disabled="settingAs"
                  @click="setAsWallpaper(selected)"
                >
                  <template v-if="settingAs">Setting...</template>
                  <template v-else>
                    <font-awesome-icon :icon="['fas', 'desktop']" class="me-1" /> Set as Wallpaper
                  </template>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
