import { ref, watch, type Ref } from 'vue'

/**
 * Reactive state synced with the main process via `api.syncState`.
 *
 * - Returns a `Ref<T>` that loads from main on first call.
 * - Listens for broadcasts from main (e.g. from other windows).
 * - Sends local changes to main (persisted to disk + broadcast to others).
 * - Uses a `fromMain` flag to prevent echo loops.
 */
export function useSyncState<T extends Record<string, unknown>>(
  namespace: string,
  defaults: T
): Ref<T> {
  const state = ref<T>({ ...defaults }) as Ref<T>
  let loaded = false
  let fromMain = false

  // Load initial state from main
  window.api.syncState.get<T>(namespace).then((data) => {
    if (data) {
      fromMain = true
      state.value = { ...defaults, ...data }
      fromMain = false
    }
    loaded = true
  })

  // Listen for remote changes
  window.api.syncState.onChange(namespace, (data) => {
    fromMain = true
    state.value = { ...defaults, ...data } as T
    fromMain = false
  })

  // Push local changes to main (skip if change came from main)
  watch(
    state,
    (val) => {
      if (fromMain || !loaded) return
      window.api.syncState.set(namespace, { ...val } as Record<string, unknown>)
    },
    { deep: true, flush: 'sync' }
  )

  return state
}
