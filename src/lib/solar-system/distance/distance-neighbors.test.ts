import { describe, expect, it } from "vite-plus/test"

import {
  pickDistanceNeighbors,
  pickOffScreenNeighbors,
  type DistanceNeighborStop,
} from "./distance-neighbors"

const STOPS: DistanceNeighborStop[] = [
  { canvasId: "sun", name: "Sun", km: 0 },
  { canvasId: "venus", name: "Venus", km: 100 },
  { canvasId: "earth", name: "Earth", km: 200 },
  { canvasId: "mars", name: "Mars", km: 300 },
]

describe("pickDistanceNeighbors", () => {
  it("picks the nearest body toward the Sun and the nearest farther out", () => {
    expect(pickDistanceNeighbors(STOPS, 200)).toEqual({
      previous: STOPS[1],
      next: STOPS[3],
    })
  })

  it("hides the sunward arrow when the map is on the Sun", () => {
    expect(pickDistanceNeighbors(STOPS, 0)).toEqual({
      previous: null,
      next: STOPS[1],
    })
  })

  it("hides the outward arrow at the last visible body", () => {
    expect(pickDistanceNeighbors(STOPS, 300).next).toBeNull()
    expect(pickDistanceNeighbors(STOPS, 300).previous?.name).toBe("Earth")
  })

  it("skips the selected body and uses the bodies on either side of it", () => {
    const pair = pickDistanceNeighbors(STOPS, 200, "earth")
    expect(pair.previous?.name).toBe("Venus")
    expect(pair.next?.name).toBe("Mars")
  })
})

describe("pickOffScreenNeighbors", () => {
  it("points past the bodies already on screen", () => {
    const pair = pickOffScreenNeighbors(STOPS, 50, 250)
    expect(pair.previous?.name).toBe("Sun")
    expect(pair.next?.name).toBe("Mars")
  })

  it("hides an arrow when that side of the screen has no further body", () => {
    expect(pickOffScreenNeighbors(STOPS, -10, 50).previous).toBeNull()
    expect(pickOffScreenNeighbors(STOPS, 250, 400).next).toBeNull()
  })
})
