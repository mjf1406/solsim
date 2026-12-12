import { describe, expect, it } from "vite-plus/test"

import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"

import {
  nearestMinimapMarker,
  selectMinimapLabels,
  type DistanceMinimapMarker,
} from "./distance-minimap-scrubber"

function marker(
  name: string,
  shortLabel: string,
  au: number
): DistanceMinimapMarker {
  return {
    canvasId: name,
    name,
    shortLabel,
    km: au * KM_PER_AU,
  }
}

const MARKERS: DistanceMinimapMarker[] = [
  marker("Sun", "Sun", 0),
  marker("Mercury", "Mer", 0.39),
  marker("Venus", "Ven", 0.72),
  marker("Earth", "Earth", 1),
  marker("Mars", "Mars", 1.52),
  marker("Jupiter", "Jup", 5.2),
  marker("Saturn", "Sat", 9.5),
  marker("Uranus", "Ura", 19.2),
  marker("Neptune", "Nep", 30),
  marker("Oort Cloud", "Oort", 2000),
]

describe("distance minimap labels", () => {
  it("keeps Sun, Earth, the giant planets, and the Oort Cloud", () => {
    expect(selectMinimapLabels(MARKERS).map((item) => item.shortLabel)).toEqual(
      ["Sun", "Earth", "Jup", "Sat", "Nep", "Oort"]
    )
  })

  it("names the landmark closest to the pointer on the track", () => {
    expect(nearestMinimapMarker(MARKERS, 5.2 * KM_PER_AU)?.name).toBe("Jupiter")
    expect(nearestMinimapMarker(MARKERS, 0)?.name).toBe("Sun")
    expect(nearestMinimapMarker([], 0)).toBeNull()
  })
})
