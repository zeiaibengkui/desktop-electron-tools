<script setup lang="ts">
import { ref, onMounted } from 'vue'

const versions = ref<Record<string, string>>({})

onMounted(async () => {
  versions.value = await window.api.versions.get()
})
</script>

<template>
  <div>
    <h5>About</h5>
    <p class="text-body-secondary">Application info</p>

    <div class="mt-4 p-3 border rounded">
      <table class="table table-sm mb-0" style="max-width: 320px">
        <tbody>
          <tr v-for="(val, key) in versions" :key="key">
            <td class="fw-medium text-capitalize">{{ key }}</td>
            <td class="text-end font-monospace">{{ val }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
