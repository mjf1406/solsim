import { describe, expect, it } from "vite-plus/test"

import {
  DECEMBER_SOLSTICE_DAY,
  JUNE_SOLSTICE_DAY,
  MARCH_EQUINOX_DAY,
  SEPTEMBER_EQUINOX_DAY,
} from "./tilt-model"
import {
  SEASON_COLOR_TRY_AGAIN,
  SEASON_PART_TRY_AGAIN,
  SEASON_WIZARD_STEP_COUNT,
  directSunlightPart,
  hemisphereSeasonLines,
  hemisphereSunlightLabel,
  JUNE_INDIRECT_RAY_ID,
  juneRayLetter,
  northSeasonWord,
  orbitHemisphereSeasonLines,
  seasonWizardStep,
  seasonWizardText,
  southSeasonWord,
  sunlightPartFromDiskOffset,
} from "./seasons-wizard"

describe("seasonWizardStep", () => {
  it("walks eleven steps from the zero-tilt puzzle to spring and fall", () => {
    expect(SEASON_WIZARD_STEP_COUNT).toBe(11)
    expect(seasonWizardStep(1).title).toBe(
      "There's something not right about the Earth above"
    )
    expect(seasonWizardStep(2).title).toBe("Axial tilt")
    expect(seasonWizardStep(3).title).toBe("Different colors")
    expect(seasonWizardStep(4).title).toBe("Direct and indirect sunlight")
    expect(seasonWizardStep(5).title).toBe("Change the angle")
    expect(seasonWizardStep(6).title).toBe("Sunlight and the tilt")
    expect(seasonWizardStep(7).title).toBe("Which hemisphere")
    expect(seasonWizardStep(8).title).toBe("Which color")
    expect(seasonWizardStep(9).title).toBe("June and January")
    expect(seasonWizardStep(10).title).toBe("Why we have seasons")
    expect(seasonWizardStep(11).title).toBe("March and September")
    expect(seasonWizardStep(12).title).toBe("March and September")
  })

  it("asks what is wrong at 0 degrees, then reveals that Earth has tilt", () => {
    const step = seasonWizardStep(1)
    const text = seasonWizardText(step)
    expect(text).toContain(
      "Look at Earth. What is not right? Think first. Then click Show the answer."
    )
    expect(text).toContain(
      "This diagram shows Earth with no tilt. Earth is actually tilted. Click Next to see what that means."
    )
    expect(step.paragraphs[1]?.reveal).toBe("on-answer")
  })

  it("names axial tilt as why Earth has seasons and points at the equator and axis", () => {
    const step = seasonWizardStep(2)
    const text = seasonWizardText(step)
    expect(text).toContain("axial tilt")
    expect(text).toContain("about 23.4 degrees")
    expect(text).toContain("That tilt is why Earth has seasons")
    expect(text).toContain(
      "The white line across Earth is the equator. The white line through Earth is the axis."
    )
    expect(text).toContain(
      "Sunlight can hit Earth straight on or at a slant. That is true even with no tilt."
    )
    expect(text).not.toContain("only one cause")
    expect(text).not.toContain("another thing that causes the seasons")
    expect(text).not.toContain("does the axis (white line) change at all?")
    expect(text).not.toContain("Longer days")
  })

  it("asks why the ray of light has different colors, then names two kinds of sunlight", () => {
    const step = seasonWizardStep(3)
    const text = seasonWizardText(step)
    expect(text).toContain(
      "Why are there different colors in the ray of light? Think first. Then click Show the answer."
    )
    expect(text).toContain(
      "Earth gets two kinds of sunlight. Click Next to learn about them."
    )
    expect(step.paragraphs[0]?.reveal).toBeUndefined()
    expect(step.paragraphs[1]?.reveal).toBe("on-answer")
  })

  it("asks about the sunlight numbers, then the angle slider", () => {
    const step = seasonWizardStep(4)
    const pictures = seasonWizardText(step)
    expect(pictures).toContain(
      "Earth gets direct sunlight and indirect sunlight. What do you notice about the two numbers? Think first. Then click Show the answer."
    )
    expect(pictures).toContain(
      "The indirect sunlight number is bigger. The same light is spread over a bigger area because it hits the ground at a slant. Click Next to change the angle."
    )
    expect(step.paragraphs[0]?.reveal).toBeUndefined()
    expect(step.paragraphs[1]?.reveal).toBe("on-answer")
    expect(step.paragraphs).toHaveLength(2)
    expect(pictures).not.toContain("flashlight")
    expect(pictures).not.toContain("SUUUUUUUUN")

    const play = seasonWizardText(seasonWizardStep(5))
    expect(play).toBe(
      "Drag the light. Watch how the angle changes the size of the lit area. The Sun's light brings heat. What happens to that heat if the light spreads over a bigger area? Try this with a flashlight. Shine it straight down, then tilt it."
    )
  })

  it("asks which June ray is indirect, then names ray C", () => {
    const step = seasonWizardStep(6)
    const text = seasonWizardText(step)
    expect(text).toContain(
      "This is Earth in June. Three rays hit Earth. Only one is indirect sunlight. Click that ray."
    )
    expect(text).toContain(
      "Ray C is indirect sunlight. It spreads over a bigger area than rays A and B."
    )
    expect(step.paragraphs[1]?.reveal).toBe("ray-found")
    expect(step.hints).toBeUndefined()
    expect(text).not.toContain("hemisphere")
    expect(juneRayLetter("north")).toBe("A")
    expect(juneRayLetter("equator")).toBe("B")
    expect(juneRayLetter("south")).toBe("C")
    expect(JUNE_INDIRECT_RAY_ID).toBe("south")
  })

  it("asks which hemisphere gets direct sunlight, then confirms the lean", () => {
    const step = seasonWizardStep(7)
    const text = seasonWizardText(step)
    expect(text).toContain("Which hemisphere gets direct sunlight? Click it.")
    expect(text).toContain("leans toward the Sun")
    expect(step.paragraphs[0]?.reveal).toBe("june-part")
    expect(step.paragraphs[1]?.reveal).toBe("december-part")
    expect(step.paragraphs[2]?.reveal).toBe("parts-done")
    expect(SEASON_PART_TRY_AGAIN).toBe("Try again. There are only two choices.")
  })

  it("calls June's direct sunlight the Northern Hemisphere and December's the Southern", () => {
    expect(directSunlightPart(JUNE_SOLSTICE_DAY, 23.4)).toBe("upper")
    expect(directSunlightPart(DECEMBER_SOLSTICE_DAY, 23.4)).toBe("lower")
  })

  it("splits the disk along the tilted equator, toward the north pole", () => {
    expect(sunlightPartFromDiskOffset(0, -10, 0)).toBe("upper")
    expect(sunlightPartFromDiskOffset(0, 10, 0)).toBe("lower")
    expect(sunlightPartFromDiskOffset(10, 0, 90)).toBe("upper")
    expect(sunlightPartFromDiskOffset(-10, 0, 90)).toBe("lower")
    const tilt = (23.4 * Math.PI) / 180
    const northX = Math.sin(tilt)
    const northY = -Math.cos(tilt)
    expect(sunlightPartFromDiskOffset(northX, northY, 23.4)).toBe("upper")
    expect(sunlightPartFromDiskOffset(-northX, -northY, 23.4)).toBe("lower")
  })

  it("asks which color is direct sunlight, then names orange", () => {
    const step = seasonWizardStep(8)
    const text = seasonWizardText(step)
    expect(text).toContain("Which color is the direct sunlight? Click it.")
    expect(text).toContain(
      "Orange is direct sunlight. Blue is indirect sunlight."
    )
    expect(text).toContain(
      "The axial tilt and these two kinds of sunlight work together. Click Next to see how."
    )
    expect(text).not.toContain("Move the slider")
    expect(text).not.toContain("tilt is zero")
    expect(step.paragraphs[0]?.reveal).toBeUndefined()
    expect(step.paragraphs[1]?.reveal).toBe("color-found")
    expect(step.paragraphs[2]?.reveal).toBe("color-found")
    expect(SEASON_COLOR_TRY_AGAIN).toBe("Try again.")
  })

  it("shows June and January with no tilt, then points to the comparison", () => {
    const step = seasonWizardStep(9)
    const text = seasonWizardText(step)
    expect(text).toContain(
      "This is June and January if Earth had no axial tilt."
    )
    expect(text).toContain(
      "Each place would get the same sunlight all year. There would be no seasons. That is true at the equator, at the poles, and everywhere in between."
    )
    expect(text).toContain(
      "Click Next to compare a tilt of 0 degrees with 23.4 degrees."
    )
    expect(step.paragraphs).toHaveLength(3)
    expect(step.paragraphs[0]?.reveal).toBeUndefined()
  })

  it("ties tilt and sunlight together as the tilt grows from 0 to 23.4", () => {
    const step = seasonWizardStep(10)
    const text = seasonWizardText(step)
    expect(text).toContain(
      "Watch the orange and blue sunlight shift as Earth's axial tilt grows from 0 degrees to 23.4 degrees."
    )
    expect(text).toContain(
      "In June, the Northern Hemisphere leans toward the Sun. It gets direct sunlight and has summer. The Southern Hemisphere gets indirect sunlight and has winter. In January, they switch."
    )
    expect(text).toContain(
      "Direct sunlight puts more heat in one spot. Indirect sunlight spreads that heat over a bigger area, so each spot gets less heat."
    )
    expect(text).toContain(
      "axial tilt makes each hemisphere switch between them during the year."
    )
    expect(text).not.toContain("cooler")
    expect(text).not.toContain("warmer or cooler")
    expect(text).not.toContain("Drag the gold circle")
    expect(step.paragraphs).toHaveLength(3)
    expect(step.paragraphs[0]?.reveal).toBeUndefined()
    expect(step.paragraphs[1]?.reveal).toBeUndefined()
  })

  it("introduces spring and fall with the March and September globes", () => {
    const step = seasonWizardStep(11)
    const text = seasonWizardText(step)
    expect(text).toContain(
      "Earth is still tilted. In March the north pole tips toward you. In September it tips away from you."
    )
    expect(text).toContain(
      "Neither pole leans toward the Sun. The strongest sunlight hits the equator. Both halves of Earth get the same sunlight."
    )
    expect(text).toContain(
      "In March, the Northern Hemisphere has spring and the Southern Hemisphere has fall. In September, they switch."
    )
    expect(step.paragraphs).toHaveLength(3)
    expect(text).not.toContain("autumn")
  })

  it("names northern spring and fall at the equinoxes", () => {
    expect(northSeasonWord(MARCH_EQUINOX_DAY, 23.4)).toBe("spring")
    expect(southSeasonWord(MARCH_EQUINOX_DAY, 23.4)).toBe("fall")
    expect(northSeasonWord(JUNE_SOLSTICE_DAY, 23.4)).toBe("summer")
    expect(northSeasonWord(SEPTEMBER_EQUINOX_DAY, 23.4)).toBe("fall")
    expect(southSeasonWord(SEPTEMBER_EQUINOX_DAY, 23.4)).toBe("spring")
    expect(northSeasonWord(DECEMBER_SOLSTICE_DAY, 23.4)).toBe("winter")
  })

  it("labels direct and indirect sunlight from which hemisphere leans toward the Sun", () => {
    expect(hemisphereSunlightLabel(JUNE_SOLSTICE_DAY, 23.4, "north")).toBe(
      "direct sunlight"
    )
    expect(hemisphereSunlightLabel(JUNE_SOLSTICE_DAY, 23.4, "south")).toBe(
      "indirect sunlight"
    )
    expect(hemisphereSunlightLabel(DECEMBER_SOLSTICE_DAY, 23.4, "north")).toBe(
      "indirect sunlight"
    )
    expect(hemisphereSunlightLabel(MARCH_EQUINOX_DAY, 23.4, "north")).toBe(
      "same sunlight"
    )
    expect(hemisphereSunlightLabel(SEPTEMBER_EQUINOX_DAY, 23.4, "south")).toBe(
      "same sunlight"
    )
  })

  it("writes three-line hemisphere labels for the quarter days", () => {
    expect(hemisphereSeasonLines(JUNE_SOLSTICE_DAY, 23.4, "north")).toEqual({
      hemisphere: "Northern Hemisphere",
      sunlight: "direct sunlight",
      season: "Summer",
    })
    expect(hemisphereSeasonLines(JUNE_SOLSTICE_DAY, 23.4, "south")).toEqual({
      hemisphere: "Southern Hemisphere",
      sunlight: "indirect sunlight",
      season: "Winter",
    })
    expect(hemisphereSeasonLines(MARCH_EQUINOX_DAY, 23.4, "north")).toEqual({
      hemisphere: "Northern Hemisphere",
      sunlight: "same sunlight",
      season: "Spring",
    })
    expect(hemisphereSeasonLines(SEPTEMBER_EQUINOX_DAY, 23.4, "south")).toEqual(
      {
        hemisphere: "Southern Hemisphere",
        sunlight: "same sunlight",
        season: "Spring",
      }
    )
  })

  it("locks orbit labels to the quarter that centers each season band", () => {
    const springJoin = MARCH_EQUINOX_DAY + 45.5
    const summerJoin = JUNE_SOLSTICE_DAY + 45.5
    const autumnJoin = SEPTEMBER_EQUINOX_DAY + 45.5
    const winterJoin = MARCH_EQUINOX_DAY - 45.5
    expect(
      orbitHemisphereSeasonLines(MARCH_EQUINOX_DAY, 23.4, "north")
    ).toEqual(hemisphereSeasonLines(MARCH_EQUINOX_DAY, 23.4, "north"))
    expect(
      orbitHemisphereSeasonLines(springJoin - 0.01, 23.4, "north")
    ).toEqual(hemisphereSeasonLines(MARCH_EQUINOX_DAY, 23.4, "north"))
    expect(orbitHemisphereSeasonLines(springJoin, 23.4, "north")).toEqual(
      hemisphereSeasonLines(JUNE_SOLSTICE_DAY, 23.4, "north")
    )
    expect(
      orbitHemisphereSeasonLines(summerJoin - 0.01, 23.4, "south")
    ).toEqual(hemisphereSeasonLines(JUNE_SOLSTICE_DAY, 23.4, "south"))
    expect(
      orbitHemisphereSeasonLines(SEPTEMBER_EQUINOX_DAY, 23.4, "north")
    ).toEqual(hemisphereSeasonLines(SEPTEMBER_EQUINOX_DAY, 23.4, "north"))
    expect(
      orbitHemisphereSeasonLines(autumnJoin - 0.01, 23.4, "north")
    ).toEqual(hemisphereSeasonLines(SEPTEMBER_EQUINOX_DAY, 23.4, "north"))
    expect(orbitHemisphereSeasonLines(autumnJoin, 23.4, "south")).toEqual(
      hemisphereSeasonLines(DECEMBER_SOLSTICE_DAY, 23.4, "south")
    )
    expect(
      orbitHemisphereSeasonLines(winterJoin - 0.01, 23.4, "north")
    ).toEqual(hemisphereSeasonLines(DECEMBER_SOLSTICE_DAY, 23.4, "north"))
    expect(orbitHemisphereSeasonLines(winterJoin, 23.4, "north")).toEqual(
      hemisphereSeasonLines(MARCH_EQUINOX_DAY, 23.4, "north")
    )
  })
})
