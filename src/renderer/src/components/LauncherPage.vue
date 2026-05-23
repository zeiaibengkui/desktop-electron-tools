<script setup lang="ts">
import { weights } from '@weights/index'

const emit = defineEmits<{
  (e: 'launch', id: string): void
  (e: 'config', id: string): void
}>()
</script>

<template>
  <div>
    <h5>Launcher</h5>
    <p class="text-body-secondary">Launch or configure weights</p>

    <div class="row g-3 mt-2">
      <div
        v-for="w in weights"
        :key="w.id"
        class="col-sm-6 col-md-4"
      >
        <div class="card h-100 border shadow-sm">
          <div class="card-body d-flex flex-column">
            <div class="d-flex align-items-center mb-2">
              <font-awesome-icon :icon="['fas', w.faIcon]" class="fs-3 me-2" />
              <h6 class="card-title mb-0">{{ w.name }}</h6>
            </div>
            <p class="card-text small text-body-secondary flex-grow-1">
              {{ w.description || 'Launch in a separate window' }}
            </p>
            <div class="d-flex gap-2">
              <button
                class="btn btn-primary btn-sm flex-grow-1"
                @click="emit('launch', w.id)"
              >
                Launch
              </button>
              <button
                class="btn btn-outline-secondary btn-sm"
                @click="emit('config', w.id)"
              >
                Config
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
