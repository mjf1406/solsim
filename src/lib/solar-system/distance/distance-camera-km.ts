import { useSyncExternalStore } from "react"

/** How often the travel HUD hears a new camera position while a trip is playing. */
export const DISTANCE_CAMERA_KM_PUBLISH_MS = 100

export type DistanceCameraKmStore = {
  getSnapshot: () => number | null
  subscribe: (listener: () => void) => () => void
  /** `immediate` publishes on this call. Travel frames pass false and wait for the timer. */
  setKm: (km: number | null, immediate?: boolean) => void
  /** While true, non-immediate updates are batched. Turning it off publishes the latest km. */
  setTraveling: (traveling: boolean) => void
}

/**
 * Camera km for the distance HUD.
 * The map itself moves every frame. This store only tells the readouts,
 * and it does that about ten times a second while a trip is playing.
 */
export function createDistanceCameraKmStore(): DistanceCameraKmStore {
  let published: number | null = null
  let pending: number | null = null
  let traveling = false
  let timer: ReturnType<typeof setTimeout> | null = null
  const listeners = new Set<() => void>()

  const emit = () => {
    for (const listener of listeners) listener()
  }

  const flush = () => {
    if (timer != null) {
      clearTimeout(timer)
      timer = null
    }
    if (Object.is(published, pending)) return
    published = pending
    emit()
  }

  return {
    getSnapshot: () => published,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    setTraveling: (next) => {
      traveling = next
      if (!next) flush()
    },
    setKm: (km, immediate = false) => {
      pending = km
      if (immediate || !traveling) {
        flush()
        return
      }
      if (timer == null) {
        timer = setTimeout(flush, DISTANCE_CAMERA_KM_PUBLISH_MS)
      }
    },
  }
}

export function useDistanceCameraKm(
  store: DistanceCameraKmStore
): number | null {
  return useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot
  )
}
