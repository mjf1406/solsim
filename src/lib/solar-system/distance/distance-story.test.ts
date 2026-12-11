import { describe, expect, it } from "vite-plus/test"

import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"

import {
  DISTANCE_STORY_BEATS,
  layoutVisibleStoryBeats,
  STORY_NOTE_GAP_PX,
  storyBeatVisibleAtLightSpeed,
  type DistanceStoryBeat,
  type LaidOutStoryBeat,
} from "./distance-story"

function countBetween(minAu: number, maxAu: number): number {
  return DISTANCE_STORY_BEATS.filter(
    (beat) => beat.au >= minAu && beat.au <= maxAu
  ).length
}

function measureTextWidth(text: string): number {
  return text.length * 7
}

function notesOverlap(a: LaidOutStoryBeat, b: LaidOutStoryBeat): boolean {
  return (
    a.left < b.right + STORY_NOTE_GAP_PX && b.left < a.right + STORY_NOTE_GAP_PX
  )
}

describe("DISTANCE_STORY_BEATS", () => {
  it("keeps ids unique and distances in order", () => {
    const ids = DISTANCE_STORY_BEATS.map((beat) => beat.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (let index = 1; index < DISTANCE_STORY_BEATS.length; index += 1) {
      const previous = DISTANCE_STORY_BEATS[index - 1]!
      const beat = DISTANCE_STORY_BEATS[index]!
      expect(beat.au).toBeGreaterThan(previous.au)
      expect(beat.km).toBeCloseTo(beat.au * KM_PER_AU)
      expect(beat.text.trim().endsWith(".")).toBe(true)
    }
  })

  it("packs notes into the long empty stretches", () => {
    expect(countBetween(0.18, 4.4)).toBeGreaterThanOrEqual(5)
    expect(countBetween(5.2, 30.1)).toBeGreaterThanOrEqual(16)
    expect(countBetween(5.2, 30.1)).toBeLessThanOrEqual(20)
    expect(countBetween(30.1, 68)).toBeGreaterThanOrEqual(6)
    expect(countBetween(30.1, 68)).toBeLessThanOrEqual(8)
    expect(countBetween(68, 2000)).toBeGreaterThanOrEqual(28)
    expect(countBetween(68, 2000)).toBeLessThanOrEqual(32)
    expect(countBetween(2000, 200_000)).toBeGreaterThanOrEqual(30)
    expect(countBetween(2000, 200_000)).toBeLessThanOrEqual(35)
    expect(DISTANCE_STORY_BEATS.length).toBeGreaterThanOrEqual(85)
    expect(DISTANCE_STORY_BEATS.length).toBeLessThanOrEqual(95)
  })
})

describe("layoutVisibleStoryBeats", () => {
  it("keeps only priority notes when the whole cloud fits on screen", () => {
    const viewportW = 1000
    const placed = layoutVisibleStoryBeats({
      cameraCenterKm: 100_000 * KM_PER_AU,
      gutterCenterX: viewportW / 2,
      pxPerKmDistance: viewportW / (200_000 * KM_PER_AU),
      viewportW,
      measureTextWidth,
    })
    expect(placed.length).toBeGreaterThanOrEqual(2)
    expect(placed.length).toBeLessThanOrEqual(6)
    expect(placed.every((note) => note.beat.priority === 1)).toBe(true)
    for (let index = 1; index < placed.length; index += 1) {
      expect(notesOverlap(placed[index - 1]!, placed[index]!)).toBe(false)
    }
  })

  it("shows several notes in a zoomed-in outer-planet gap", () => {
    const auToPx = 400
    const placed = layoutVisibleStoryBeats({
      cameraCenterKm: 14 * KM_PER_AU,
      gutterCenterX: 700,
      pxPerKmDistance: auToPx / KM_PER_AU,
      viewportW: 1800,
      measureTextWidth,
    })
    const ids = placed.map((note) => note.beat.id)
    expect(ids).toContain("story:saturn-uranus-hallway")
    expect(ids).toContain("story:saturn-uranus-middle")
    expect(ids).toContain("story:saturn-uranus-yell")
    expect(placed.length).toBeGreaterThanOrEqual(4)
  })

  it("drops a note that would cover a body", () => {
    const beats: DistanceStoryBeat[] = [
      {
        id: "story:on-body",
        au: 0,
        km: 10,
        text: "This sits on a planet.",
        priority: 1,
        lightSpeeds: null,
      },
    ]
    const hidden = layoutVisibleStoryBeats({
      beats,
      cameraCenterKm: 10,
      gutterCenterX: 500,
      pxPerKmDistance: 10,
      viewportW: 1000,
      measureTextWidth: () => 200,
      excludeSpans: [{ left: 400, right: 600 }],
    })
    expect(hidden).toEqual([])
  })

  it("keeps the paused note even when a body and a higher-priority note overlap it", () => {
    const beats: DistanceStoryBeat[] = [
      {
        id: "story:loud",
        au: 0,
        km: 10,
        text: "Higher priority.",
        priority: 1,
        lightSpeeds: null,
      },
      {
        id: "story:paused",
        au: 0,
        km: 10.2,
        text: "Paused note.",
        priority: 3,
        lightSpeeds: null,
      },
    ]
    const placed = layoutVisibleStoryBeats({
      beats,
      cameraCenterKm: 10,
      gutterCenterX: 500,
      pxPerKmDistance: 100,
      viewportW: 1000,
      measureTextWidth: () => 220,
      excludeSpans: [{ left: 480, right: 560 }],
      pausedStoryId: "story:paused",
    })
    expect(placed.map((note) => note.beat.id)).toEqual(["story:paused"])
  })

  it("shows a note with no speed list at every light multiple", () => {
    expect(storyBeatVisibleAtLightSpeed(null, null)).toBe(true)
    expect(storyBeatVisibleAtLightSpeed(null, 8)).toBe(true)
  })

  it("shows a listed note only at those light multiples", () => {
    const speeds = [8, 16] as const
    expect(storyBeatVisibleAtLightSpeed(speeds, null)).toBe(false)
    expect(storyBeatVisibleAtLightSpeed(speeds, 4)).toBe(false)
    expect(storyBeatVisibleAtLightSpeed(speeds, 8)).toBe(true)
    expect(storyBeatVisibleAtLightSpeed(speeds, 16)).toBe(true)
  })

  it("drops a paused note when the current speed is not in its list", () => {
    const beats: DistanceStoryBeat[] = [
      {
        id: "story:fast-only",
        au: 0,
        km: 10,
        text: "Only at 64× light.",
        priority: 1,
        lightSpeeds: [64],
      },
    ]
    const placed = layoutVisibleStoryBeats({
      beats,
      cameraCenterKm: 10,
      gutterCenterX: 500,
      pxPerKmDistance: 10,
      viewportW: 1000,
      measureTextWidth: () => 120,
      pausedStoryId: "story:fast-only",
      lightMultiple: null,
    })
    expect(placed).toEqual([])
  })
})
