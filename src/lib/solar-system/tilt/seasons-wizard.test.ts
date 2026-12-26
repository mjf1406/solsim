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
      "This is Earth, but something is wrong. Look at Earth and think about what is wrong. Then click Show the answer."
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
    expect(text).toContain("Think first, then click Show the answer.")
    expect(text).toContain(
      "It's because there are two different types of sunlight that Earth gets! Click next to learn about that!"
    )
    expect(step.paragraphs[1]?.reveal).toBeUndefined()
    expect(step.paragraphs[2]?.reveal).toBe("on-answer")
  })

  it("asks about the sunlight numbers, then the angle slider", () => {
    const step = seasonWizardStep(4)
    const pictures = seasonWizardText(step)
    expect(pictures).toContain(
      "Earth gets two types of sunlight: direct and indirect. What do you notice about the numbers between direct and indirect sunlight?"
    )
    expect(pictures).toContain("Think first, then click Show the answer.")
    expect(pictures).toContain(
      "The numbers are bigger in the indirect sunlight diagram! The 174 for indirect sunlight means that the same amount of light is hitting a bigger area in contrast to the 100 for direct sunlight. The reason the area is bigger for indirect sunlight is because the light is hitting the ground at a slant."
    )
    expect(step.paragraphs[0]?.reveal).toBeUndefined()
    expect(step.paragraphs[1]?.reveal).toBeUndefined()
    expect(step.paragraphs[2]?.reveal).toBe("on-answer")
    expect(step.paragraphs[3]?.reveal).toBe("on-answer")
    expect(step.paragraphs).toHaveLength(4)
    expect(pictures).toContain(
      "On the next page, you can play with the angle to see how it affects the area the light hits! Click next to become the SUUUUUUUUN!"
    )
    expect(pictures).not.toContain("flashlight")

    const play = seasonWizardText(seasonWizardStep(5))
    expect(play).toBe(
      "You are the sun now! Drag the light to see how the angle affects the area's size. While doing that, think about this: the sun's light gives heat to Earth, right? So how does that heat change if the area the light hits is bigger? Do you think you can make direct sunlight with a flashlight? What about indirect sunlight? Grab a flashlight and give it a try!"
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
      "This is what June and January would look like if Earth had no axial tilt. With no axial tilt, each place would keep the same sunlight all year. There would be no seasons. That is true at the equator, at the poles, and everywhere in between."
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
      'That\'s how both pieces work together: direct vs. indirect sunlight makes places warmer or cooler, and axial tilt makes each hemisphere switch between them over the year. In June, the Northern Hemisphere has summer and the Southern Hemisphere has winter. In January, they switch. Click next to see spring and fall! Click "Watch again" if you want to see the tilt change one more time.'
    )
    expect(text).not.toContain("Drag the gold circle")
    expect(step.paragraphs).toHaveLength(2)
    expect(step.paragraphs[0]?.reveal).toBeUndefined()
    expect(step.paragraphs[1]?.reveal).toBeUndefined()
  })

  it("introduces spring and fall with the March and September globes", () => {
    const step = seasonWizardStep(11)
    const text = seasonWizardText(step)
    expect(text).toContain(
      "In June the north has summer and the south has winter. In January they switch. In March the north has spring and the south has fall. In September they switch. Earth is still tilted. In March the north pole tips toward you. In September the north pole tips away from you."
    )
    expect(text).toContain(
      "Neither pole leans toward the Sun, so the strongest orange sunlight hits the equator. Both halves of Earth get the same sunlight. In March, the Northern Hemisphere has spring and the Southern Hemisphere has fall. In September, they switch: the north has fall and the south has spring."
    )
    expect(step.paragraphs).toHaveLength(2)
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
