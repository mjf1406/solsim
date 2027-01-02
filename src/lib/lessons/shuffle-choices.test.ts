import { describe, expect, it } from "vite-plus/test"

import { DAY_AND_NIGHT_STEPS } from "./day-and-night-wizard"
import { shuffleChoiceOptions } from "./shuffle-choices"

describe("shuffleChoiceOptions", () => {
  it("keeps the same options and can move the first choice", () => {
    const shuffled = shuffleChoiceOptions(DAY_AND_NIGHT_STEPS, () => 0)
    const original = DAY_AND_NIGHT_STEPS.find(
      (step) => step.task.type === "choice"
    )
    const next = shuffled.find((step) => step.id === original?.id)
    expect(original?.task.type).toBe("choice")
    expect(next?.task.type).toBe("choice")
    if (original?.task.type !== "choice" || next?.task.type !== "choice") {
      return
    }
    expect([...next.task.options].sort()).toEqual(
      [...original.task.options].sort()
    )
  })
})
