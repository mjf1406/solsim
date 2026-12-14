import { describe, expect, it } from "vite-plus/test"

import { DECEMBER_SOLSTICE_DAY, JUNE_SOLSTICE_DAY } from "./tilt-model"
import {
  SEASON_PART_TRY_AGAIN,
  SEASON_WIZARD_STEP_COUNT,
  directSunlightPart,
  seasonWizardStep,
  seasonWizardText,
  sunlightPartFromDiskOffset,
} from "./seasons-wizard"

describe("seasonWizardStep", () => {
  it("walks eight steps from the zero-tilt puzzle to changing the tilt", () => {
    expect(SEASON_WIZARD_STEP_COUNT).toBe(8)
    expect(seasonWizardStep(1).title).toBe("Something is wrong")
    expect(seasonWizardStep(2).title).toBe("Axial tilt")
    expect(seasonWizardStep(3).title).toBe("Different colors")
    expect(seasonWizardStep(4).title).toBe("Direct and indirect sunlight")
    expect(seasonWizardStep(5).title).toBe("Change the angle")
    expect(seasonWizardStep(6).title).toBe("Sunlight and the tilt")
    expect(seasonWizardStep(7).title).toBe("Which hemisphere")
    expect(seasonWizardStep(8).title).toBe("Change the tilt")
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

  it("points at the two sunlight pictures, then the angle slider", () => {
    const pictures = seasonWizardText(seasonWizardStep(4))
    expect(pictures).toContain("two pictures")
    expect(pictures).toContain("big number")
    expect(pictures).toContain("indirect number is bigger")
    expect(pictures).toContain(
      "Do you think you can make direct sunlight with a flashlight? What about indirect sunlight? Grab a flashlight and give it a try!"
    )

    const play = seasonWizardText(seasonWizardStep(5))
    expect(play).toContain("slider")
    expect(play).toContain("computed from the angle")
    expect(play).toContain("get bigger")
  })

  it("asks for a connection and does not name which part is direct", () => {
    const text = seasonWizardText(seasonWizardStep(6))
    expect(text).toContain("two small pictures")
    expect(text).toContain("connection")
    expect(text).toContain("Go on when you think you know.")
    expect(text).not.toContain("upper part")
    expect(text).not.toContain("lower part")
    expect(text).not.toContain("summer there")
    expect(text.toLowerCase()).not.toContain("equator")
    expect(seasonWizardStep(6).hints).toEqual([
      "Think about the seasons.",
      "Which type of sunlight does summer get? What about winter?",
      "Remember that summer is hotter than winter, so do you think summer should get direct sunlight or indirect sunlight?",
    ])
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

  it("lets students change the tilt and invites the sandbox", () => {
    const text = seasonWizardText(seasonWizardStep(8))
    expect(text).toContain("Move the slider")
    expect(text).toContain("axial tilt")
    expect(text).toContain("tilt is zero")
    expect(text).toContain("Open the sandbox")
  })
})
