import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../../public/data/solar_system_data.json?raw"

import { lessonPeriod } from "@/lib/solar-system/systems/system-format"
import type { SolarSystemJson } from "@/routes/_app/solar-system/size/-data"

import { dayLengthLesson, dayLengthLessonText } from "./day-length-lesson"
import { buildDayLengthModel, type DayLengthBody } from "./day-length-model"

const model = buildDayLengthModel(JSON.parse(solarText) as SolarSystemJson)

function bodyNamed(name: string): DayLengthBody {
  const body = model.bodies.find((item) => item.name === name)
  expect(body).toBeDefined()
  return body!
}

describe("dayLengthLesson", () => {
  it("teaches Earth's clock day from the measured spin", () => {
    const text = dayLengthLessonText(dayLengthLesson(bodyNamed("Earth")))
    expect(text).toContain(
      "Earth spins once compared with the stars in 23 hours, 56 minutes, and 4 seconds."
    )
    expect(text).toContain("Clocks use 24 hours.")
    expect(text).toContain("solar day")
    expect(text).toContain("noon to the next noon")
    expect(text).not.toMatch(/leap year/i)
  })

  it("says a backward spinner turns the other way", () => {
    const venus = bodyNamed("Venus")
    expect(venus.rotationPeriodH).toBeLessThan(0)
    const text = dayLengthLessonText(dayLengthLesson(venus))
    const period = lessonPeriod(Math.abs(venus.rotationPeriodH) * 3_600)
    expect(text).toContain(`Venus spins once in ${period.display}.`)
    expect(text).toContain("Venus spins the other way.")
    expect(text).toContain("longer than a 24-hour clock day on Earth.")
    expect(text).not.toMatch(/leap year/i)
  })

  it("compares a fast spinner with a 24-hour clock day", () => {
    const jupiter = bodyNamed("Jupiter")
    const text = dayLengthLessonText(dayLengthLesson(jupiter))
    expect(text).toContain("Jupiter spins once in 9.9 hours.")
    expect(text).toContain("shorter than a 24-hour clock day on Earth.")
    expect(text).not.toContain("spins the other way")
  })
})
