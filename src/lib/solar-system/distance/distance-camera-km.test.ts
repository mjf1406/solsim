import { afterEach, describe, expect, it, vi } from "vite-plus/test"

import {
  createDistanceCameraKmStore,
  DISTANCE_CAMERA_KM_PUBLISH_MS,
} from "./distance-camera-km"

describe("distance camera km store", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("publishes immediately while travel is stopped", () => {
    const store = createDistanceCameraKmStore()
    store.setKm(10)
    expect(store.getSnapshot()).toBe(10)
    store.setKm(12, true)
    expect(store.getSnapshot()).toBe(12)
  })

  it("publishes travel updates about ten times a second", () => {
    vi.useFakeTimers()
    const store = createDistanceCameraKmStore()
    const seen: Array<number | null> = []
    store.subscribe(() => {
      seen.push(store.getSnapshot())
    })
    store.setTraveling(true)
    store.setKm(1)
    store.setKm(2)
    store.setKm(3)
    expect(store.getSnapshot()).toBe(null)
    expect(seen).toEqual([])
    vi.advanceTimersByTime(DISTANCE_CAMERA_KM_PUBLISH_MS)
    expect(store.getSnapshot()).toBe(3)
    expect(seen).toEqual([3])
    store.setKm(9)
    expect(store.getSnapshot()).toBe(3)
    vi.advanceTimersByTime(DISTANCE_CAMERA_KM_PUBLISH_MS)
    expect(store.getSnapshot()).toBe(9)
  })

  it("flushes the latest km when travel stops", () => {
    vi.useFakeTimers()
    const store = createDistanceCameraKmStore()
    store.setTraveling(true)
    store.setKm(40)
    expect(store.getSnapshot()).toBe(null)
    store.setTraveling(false)
    expect(store.getSnapshot()).toBe(40)
  })

  it("publishes a camera jump immediately during travel", () => {
    vi.useFakeTimers()
    const store = createDistanceCameraKmStore()
    store.setTraveling(true)
    store.setKm(5)
    store.setKm(80, true)
    expect(store.getSnapshot()).toBe(80)
  })
})
