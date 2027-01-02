import { describe, expect, it } from "vite-plus/test"

import {
  BASKETBALL_DIAMETER_MM,
  CAR_TYPICAL_LENGTH_MM,
} from "@/lib/solar-system/scale/scale-presets"

import type { ScaleWorksheetBody } from "../worksheets/-scale-math"
import { cardFitsPack, cardsOverlap, layoutWalkCards } from "./-walk-layout"
import {
  buildWalkModel,
  DEFAULT_STEP_LENGTH_M,
  DEFAULT_WALK_LAST_STOP,
  DEFAULT_WALK_LENGTH_M,
  walkBodiesFromScale,
} from "./-walk-math"

const BODIES: ScaleWorksheetBody[] = [
  { name: "Sun", diameterKm: 1_391_400, semiMajorAxisAu: 0, dwarf: false },
  {
    name: "Mercury",
    diameterKm: 4879.4,
    semiMajorAxisAu: 0.3870984454744444,
    dwarf: false,
  },
  {
    name: "Venus",
    diameterKm: 12_103.6,
    semiMajorAxisAu: 0.7233315926243646,
    dwarf: false,
  },
  {
    name: "Earth",
    diameterKm: 12_756,
    semiMajorAxisAu: 0.9991329956272619,
    dwarf: false,
  },
  {
    name: "Mars",
    diameterKm: 6779,
    semiMajorAxisAu: 1.52363133351809,
    dwarf: false,
  },
  {
    name: "Jupiter",
    diameterKm: 139_822,
    semiMajorAxisAu: 5.202687721105246,
    dwarf: false,
  },
  {
    name: "Saturn",
    diameterKm: 116_464,
    semiMajorAxisAu: 9.544435866418237,
    dwarf: false,
  },
  {
    name: "Uranus",
    diameterKm: 50_724,
    semiMajorAxisAu: 19.27582377961679,
    dwarf: false,
  },
  {
    name: "Neptune",
    diameterKm: 49_244,
    semiMajorAxisAu: 30.09921537580294,
    dwarf: false,
  },
  {
    name: "Pluto",
    diameterKm: 2376.6,
    semiMajorAxisAu: 39.4892172633571,
    dwarf: true,
  },
]

function modelFor(separateSunMm?: number) {
  return buildWalkModel({
    bodies: walkBodiesFromScale(BODIES),
    spaceId: "soccer",
    customLengthM: DEFAULT_WALK_LENGTH_M,
    lastStop: DEFAULT_WALK_LAST_STOP,
    sizeMode: separateSunMm == null ? "match" : "separate",
    separateSunMm: separateSunMm ?? 100,
    stepLengthM: DEFAULT_STEP_LENGTH_M,
    system: "metric",
  })!
}

describe("walk card packing", () => {
  it("fits the default stops on one card sheet", () => {
    const layout = layoutWalkCards(modelFor().stops, "letter")
    expect(layout.pages).toHaveLength(1)
    expect(layout.pages[0]?.cards).toHaveLength(9)
  })

  it("keeps cards inside the pack area without overlap", () => {
    const layout = layoutWalkCards(modelFor().stops, "a4")
    for (const page of layout.pages) {
      for (const card of page.cards) {
        expect(
          cardFitsPack(card, layout.packWidthMm, layout.packHeightMm)
        ).toBe(true)
      }
      for (let i = 0; i < page.cards.length; i++) {
        for (let j = i + 1; j < page.cards.length; j++) {
          expect(cardsOverlap(page.cards[i]!, page.cards[j]!)).toBe(false)
        }
      }
    }
  })

  it("uses edge cards when a body is too big for one sheet", () => {
    const basketball = layoutWalkCards(
      modelFor(BASKETBALL_DIAMETER_MM).stops,
      "letter"
    )
    const sun = basketball.pages
      .flatMap((page) => page.cards)
      .find((card) => card.stop.name === "Sun")
    expect(sun?.kind).toBe("edge")

    const car = layoutWalkCards(modelFor(CAR_TYPICAL_LENGTH_MM).stops, "a4")
    const carSun = car.pages
      .flatMap((page) => page.cards)
      .find((card) => card.stop.name === "Sun")
    expect(carSun?.kind).toBe("edge")
  })
})
