import { describe, expect, it } from "vite-plus/test"

import { DECEMBER_SOLSTICE_DAY, JUNE_SOLSTICE_DAY } from "./tilt-model"
import {
  SEASON_AXIS_ORBITS_BEFORE_ANSWER,
  SEASON_PART_TRY_AGAIN,
  SEASON_WIZARD_STEP_COUNT,
  directSunlightPart,
  seasonWizardStep,
  seasonWizardText,
  sunlightPartFromDiskOffset,
} from "./seasons-wizard"

describe("seasonWizardStep", () => {
  it("walks eight steps from the axis to the sandbox", () => {
    expect(SEASON_WIZARD_STEP_COUNT).toBe(8)
    expect(seasonWizardStep(1).title).toBe("The axis stays put")
    expect(seasonWizardStep(2).title).toBe("Direct and indirect sunlight")
    expect(seasonWizardStep(3).title).toBe("Change the angle")
    expect(seasonWizardStep(4).title).toBe("Sunlight and the tilt")
    expect(seasonWizardStep(5).title).toBe("Which part")
    expect(seasonWizardStep(6).title).toBe("Longer days, more heat")
    expect(seasonWizardStep(7).title).toBe("Distance is not the cause")
    expect(seasonWizardStep(8).title).toBe("Try the sandbox")
  })

  it("asks students to watch orbits before showing the answer", () => {
    const step = seasonWizardStep(1)
    const text = seasonWizardText(step)
    expect(text).toContain("about 23 degrees")
    expect(text).toContain("axial tilt")
    expect(text).not.toContain("Earth spins!")
    expect(text).not.toContain("rotates around its axis")
    expect(text).toContain("does the axis (white line) change at all?")
    expect(text).toContain("No, it doesn't!")
    expect(step.paragraphs[1]?.play).toBe(true)
    expect(step.paragraphs[2]?.reveal).toBe("orbit")
    expect(SEASON_AXIS_ORBITS_BEFORE_ANSWER).toBe(3)
  })

  it("points at the two sunlight pictures, then the angle slider", () => {
    const pictures = seasonWizardText(seasonWizardStep(2))
    expect(pictures).toContain("two pictures")
    expect(pictures).toContain("big number")
    expect(pictures).toContain("indirect number is bigger")
    expect(pictures).toContain("flashlight")
    expect(pictures).toContain("same height")
    expect(pictures).toContain("electric heater")
    expect(pictures).toContain("same distance")
    expect(pictures).toContain("Do not step closer or farther.")

    const play = seasonWizardText(seasonWizardStep(3))
    expect(play).toContain("slider")
    expect(play).toContain("computed from the angle")
    expect(play).toContain("get bigger")
  })

  it("asks for a connection and does not name which part is direct", () => {
    const text = seasonWizardText(seasonWizardStep(4))
    expect(text).toContain("two small pictures")
    expect(text).toContain("connection")
    expect(text).toContain("Go on when you think you know.")
    expect(text).not.toContain("upper part")
    expect(text).not.toContain("lower part")
    expect(text).not.toContain("summer there")
    expect(text.toLowerCase()).not.toContain("equator")
    expect(seasonWizardStep(4).hints).toEqual([
      "Think about the seasons.",
      "Which type of sunlight does summer get? What about winter?",
      "Remember that summer is hotter than winter, so do you think summer should get direct sunlight or indirect sunlight?",
    ])
  })

  it("asks for the upper part, then the other part, without naming a line on Earth", () => {
    const step = seasonWizardStep(5)
    const text = seasonWizardText(step)
    expect(text).toContain("upper part")
    expect(text).toContain("lower part")
    expect(text).toContain("other part")
    expect(text).toContain("leans toward the Sun")
    expect(text.toLowerCase()).not.toContain("equator")
    expect(text.toLowerCase()).not.toContain("hemisphere")
    expect(text.toLowerCase()).not.toContain("north")
    expect(text.toLowerCase()).not.toContain("south")
    expect(step.paragraphs[0]?.reveal).toBe("june-part")
    expect(step.paragraphs[1]?.reveal).toBe("december-part")
    expect(step.paragraphs[2]?.reveal).toBe("parts-done")
    expect(SEASON_PART_TRY_AGAIN).toBe("Try again. There are only two choices.")
  })

  it("calls June's direct sunlight the upper part and December's the lower part", () => {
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

  it("explains how axial tilt causes longer days and more heat absorption", () => {
    const text = seasonWizardText(seasonWizardStep(6))
    expect(text).toContain("axial tilt")
    expect(text).toContain("direct sunlight")
    expect(text).toContain("Longer days")
    expect(text).toContain("absorb heat")
    expect(text).toContain("summer")
    expect(text).toContain("winter")
  })

  it("uses early January to show distance is not the cause", () => {
    const text = seasonWizardText(seasonWizardStep(7))
    expect(text).toContain("pink dot")
    expect(text).toContain("early January")
    expect(text).toContain("closest to the Sun")
    expect(text).toContain("winter in the north")
    expect(text).toContain(
      "The tilt causes the angle of the sunlight to be direct or indirect, which causes the seasons. If Earth had no axial tilt, then Earth would have no seasons."
    )
  })

  it("invites students to try different axial tilts in the sandbox on the last step", () => {
    const text = seasonWizardText(seasonWizardStep(8))
    expect(text).toContain("Open the sandbox")
    expect(text).toContain("different axial tilts")
    expect(text).toContain("no tilt")
  })
})
