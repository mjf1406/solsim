import { describe, expect, it } from "vite-plus/test"

import { DECEMBER_SOLSTICE_DAY, JUNE_SOLSTICE_DAY } from "./tilt-model"
import {
  SEASON_COLOR_TRY_AGAIN,
  SEASON_PART_TRY_AGAIN,
  SEASON_WIZARD_STEP_COUNT,
  directSunlightPart,
  JUNE_INDIRECT_RAY_ID,
  juneRayLetter,
  seasonWizardStep,
  seasonWizardText,
  sunlightPartFromDiskOffset,
} from "./seasons-wizard"

describe("seasonWizardStep", () => {
  it("walks ten steps from the zero-tilt puzzle to Earth's tilt", () => {
    expect(SEASON_WIZARD_STEP_COUNT).toBe(10)
    expect(seasonWizardStep(1).title).toBe("Something is wrong")
    expect(seasonWizardStep(2).title).toBe("Axial tilt")
    expect(seasonWizardStep(3).title).toBe("Different colors")
    expect(seasonWizardStep(4).title).toBe("Direct and indirect sunlight")
    expect(seasonWizardStep(5).title).toBe("Change the angle")
    expect(seasonWizardStep(6).title).toBe("Sunlight and the tilt")
    expect(seasonWizardStep(7).title).toBe("Which hemisphere")
    expect(seasonWizardStep(8).title).toBe("Which color")
    expect(seasonWizardStep(9).title).toBe("June and January")
    expect(seasonWizardStep(10).title).toBe("Why we have seasons")
  })

  it("asks what is wrong at 0 degrees, then reveals that Earth has tilt", () => {
    const step = seasonWizardStep(1)
    const text = seasonWizardText(step)
    expect(text).toContain(
      "This is Earth, but something is wrong. What do you think is wrong?"
    )
    expect(text).toContain(
      "In this diagram, Earth has no tilt, but Earth actually does have some tilt! Click next to see what that means."
    )
    expect(step.paragraphs[1]?.reveal).toBe("on-answer")
  })

  it("names axial tilt as the only cause and points at the equator and axis", () => {
    const step = seasonWizardStep(2)
    const text = seasonWizardText(step)
    expect(text).toContain("only one cause of Earth's seasons and it is its")
    expect(text).toContain("axial tilt")
    expect(text).toContain("Earth is tilted about 23.4 degrees")
    expect(text).toContain(
      "The thin white line that goes from left to right across Earth is the equator"
    )
    expect(text).toContain(
      "the other white line that goes through Earth is the axis"
    )
    expect(text).toContain(
      "While the axial tilt is the only reason we have seasons, there is another thing that causes the seasons."
    )
    expect(text).toContain(
      "It's important to know that the next thing is a fact of physics and would still be true even if Earth had no axial tilt. Click next to see what it is!"
    )
    expect(text).not.toContain("does the axis (white line) change at all?")
    expect(text).not.toContain("Longer days")
  })

  it("asks why the ray of light has different colors, then names two types of sunlight", () => {
    const step = seasonWizardStep(3)
    const text = seasonWizardText(step)
    expect(text).toContain(
      "Why do you think there are different colors in the ray of light that hits Earth?"
    )
    expect(text).toContain(
      "It's because there are two different types of sunlight that Earth gets! Click next to learn about that!"
    )
    expect(step.paragraphs[1]?.reveal).toBe("on-answer")
  })

  it("asks about the sunlight numbers, then the angle slider", () => {
    const step = seasonWizardStep(4)
    const pictures = seasonWizardText(step)
    expect(pictures).toContain(
      "Earth gets two types of sunlight: direct and indirect. What do you notice about the numbers between direct and indirect sunlight?"
    )
    expect(pictures).toContain(
      "The numbers are bigger in the indirect sunlight diagram! The 174 for indirect sunlight means that the same amount of light is hitting a bigger area in contrast to the 100 for direct sunlight. The reason the area is bigger for indirect sunlight is because the light is hitting the ground at a slant."
    )
    expect(step.paragraphs[0]?.reveal).toBeUndefined()
    expect(step.paragraphs[1]?.reveal).toBe("on-answer")
    expect(step.paragraphs[2]?.reveal).toBe("on-answer")
    expect(step.paragraphs).toHaveLength(3)
    expect(pictures).toContain(
      "On the next page, you can play with the angle to see how it affects the area the light hits! Click next to become the SUUUUUUUUN!"
    )
    expect(pictures).not.toContain("flashlight")

    const play = seasonWizardText(seasonWizardStep(5))
    expect(play).toBe(
      "You are the sun now! Move the slider to see how the angle affects the area's size. While doing that, think about this: the sun's light gives heat to Earth, right? So how does that heat change if the area the light hits is bigger? Do you think you can make direct sunlight with a flashlight? What about indirect sunlight? Grab a flashlight and give it a try!"
    )
  })

  it("asks which June ray is indirect, then names ray C", () => {
    const step = seasonWizardStep(6)
    const text = seasonWizardText(step)
    expect(text).toContain(
      "This is Earth in June. Take a look at the three rays of light coming from the sun and hitting Earth. Only one of the rays is indirect sunlight, so which one is it? Click the indirect sunlight ray in the diagram."
    )
    expect(text).toContain(
      "It's ray C! Do you see how ray C is spread out over a bigger area than rays A and B? That's why it's indirect sunlight!"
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
    expect(text).toContain(
      "Which hemisphere gets direct sunlight in this diagram? Click it!"
    )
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
    expect(text).toContain(
      "Take a look at the colors in the ray of light again. Which color is the direct sunlight? Click it!"
    )
    expect(text).toContain(
      "It's the orange! Orange is direct sunlight and blue is indirect sunlight."
    )
    expect(text).toContain(
      "But why is direct vs. indirect sunlight also a reason we have seasons when we also have axial tilt? Let's learn all about that in the next step!"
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
      "This is what June and January would look like if Earth had no axial tilt. If Earth had no axial tilt, then all areas of Earth would always get the same type of sunlight. The equator, cities about halfway up/down from the equator, like Seoul, New York, Paris, etc., the poles, and everywhere on Earth would have the same climate (no seasons) for the whole year, always and forever."
    )
    expect(text).toContain(
      "Are you starting to get why the axial tilt causes seasons now? If not, let's head to the next step to compare an axial tilt of 0 degrees to 23.4 degrees"
    )
    expect(step.paragraphs).toHaveLength(2)
    expect(step.paragraphs[0]?.reveal).toBeUndefined()
  })

  it("ties tilt and sunlight together as the tilt grows from 0 to 23.4", () => {
    const step = seasonWizardStep(10)
    const text = seasonWizardText(step)
    expect(text).toContain(
      "Watch the orange and blue sunlight shift as Earth's axial tilt goes from 0 degrees to 23.4 degrees! In June, the Northern Hemisphere leans toward the Sun and gets direct sunlight (more heat in one spot = summer), while the Southern Hemisphere gets indirect sunlight (spread-out heat = winter). In January, they trade places!"
    )
    expect(text).toContain(
      'That\'s how both pieces work together: direct vs. indirect sunlight makes places warmer or cooler, and axial tilt makes each hemisphere switch between them over the year. Click "Watch again" if you want to see the tilt change one more time!'
    )
    expect(text).not.toContain("Drag the gold circle")
    expect(step.paragraphs).toHaveLength(2)
    expect(step.paragraphs[0]?.reveal).toBeUndefined()
    expect(step.paragraphs[1]?.reveal).toBeUndefined()
  })
})
