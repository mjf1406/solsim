import { describe, expect, it } from "vite-plus/test"

import {
  SEASONS_STEPS,
  SEASONS_WIZARD_STEP_COUNT,
} from "@/lib/lessons/seasons-wizard"
import { textOf } from "@/lib/lessons/types"

import {
  DECEMBER_SOLSTICE_DAY,
  JUNE_SOLSTICE_DAY,
  MARCH_EQUINOX_DAY,
  SEPTEMBER_EQUINOX_DAY,
} from "./tilt-model"
import {
  SEASON_COLOR_TRY_AGAIN,
  SEASON_PART_TRY_AGAIN,
  directSunlightPart,
  hemisphereSeasonLines,
  hemisphereSunlightLabel,
  JUNE_INDIRECT_RAY_ID,
  juneRayLetter,
  northSeasonWord,
  orbitHemisphereSeasonLines,
  southSeasonWord,
  sunlightPartFromDiskOffset,
} from "./seasons-wizard"

describe("season lesson helpers", () => {
  it("keeps the twenty-two-step lesson on the shared shell", () => {
    expect(SEASONS_WIZARD_STEP_COUNT).toBe(22)
    expect(SEASONS_STEPS).toHaveLength(22)
    expect(textOf(SEASONS_STEPS[0]!)).toContain("four seasons")
  })

  it("names the June indirect ray and the sunlight parts", () => {
    expect(JUNE_INDIRECT_RAY_ID).toBe("south")
    expect(juneRayLetter("south")).toBe("C")
    expect(directSunlightPart(JUNE_SOLSTICE_DAY, 23.4)).toBe("upper")
    expect(directSunlightPart(DECEMBER_SOLSTICE_DAY, 23.4)).toBe("lower")
    expect(sunlightPartFromDiskOffset(0, -10, 23.4)).toBe("upper")
    expect(SEASON_PART_TRY_AGAIN).toContain("Try again")
    expect(SEASON_COLOR_TRY_AGAIN).toBe("Try again.")
  })

  it("labels hemisphere seasons through the year", () => {
    expect(northSeasonWord(JUNE_SOLSTICE_DAY, 23.4)).toBe("summer")
    expect(southSeasonWord(JUNE_SOLSTICE_DAY, 23.4)).toBe("winter")
    expect(hemisphereSunlightLabel(JUNE_SOLSTICE_DAY, 23.4, "north")).toBe(
      "direct sunlight"
    )
    expect(
      hemisphereSeasonLines(MARCH_EQUINOX_DAY, 23.4, "north")?.season
    ).toBe("Spring")
    expect(
      orbitHemisphereSeasonLines(SEPTEMBER_EQUINOX_DAY, 23.4, "south")?.season
    ).toBe("Spring")
  })
})
