import { describe, expect, it } from "vite-plus/test"

import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"

import { tiltLesson, tiltLessonText, type TiltLessonInput } from "./tilt-lesson"

function lesson(
  overrides: Partial<TiltLessonInput> & Pick<TiltLessonInput, "view">
): string {
  const input: TiltLessonInput = {
    name: "Earth",
    kind: "planet",
    catalogId: EARTH_CATALOG_ID,
    shownTiltDeg: 23.43928,
    realTiltDeg: 23.43928,
    custom: false,
    ...overrides,
  }
  return tiltLessonText(tiltLesson(input))
}

describe("tiltLesson", () => {
  it("explains Earth's seasons from the real tilt", () => {
    const text = lesson({ view: "seasons" })
    expect(text).toContain("Earth's axial tilt is about 23.4 degrees")
    expect(text).not.toContain("is tilted axial tilt")
    expect(text).toContain("The tilt points the same way all year.")
    expect(text).toContain("That is summer there.")
    expect(text).toContain("Summer and winter swap.")
    expect(text).toContain("early January")
    expect(text).toContain("Distance does not make the seasons.")
  })

  it("says seasons go away when Earth is set to 0", () => {
    const text = lesson({
      view: "seasons",
      shownTiltDeg: 0,
      custom: true,
    })
    expect(text).toContain("You set Earth to 0.0 degrees.")
    expect(text).toContain("Seasons from tilt go away.")
    expect(text).toContain("The real tilt is about 23.4 degrees.")
  })

  it("marks a compare-view override as a made-up tilt", () => {
    const text = lesson({
      view: "compare",
      shownTiltDeg: 0,
      custom: true,
    })
    expect(text).toContain("This is a made-up tilt.")
    expect(text).toContain("Seasons from tilt go away.")
    expect(text).toContain("no tilt angle for them.")
  })

  it("calls Venus almost upside down", () => {
    const text = lesson({
      view: "compare",
      name: "Venus",
      catalogId: "299",
      shownTiltDeg: 177.36,
      realTiltDeg: 177.36,
    })
    expect(text).toContain(
      "Venus is almost upside down, so it spins the other way."
    )
    expect(text).toContain("about 2.6 degrees from straight up")
    expect(text.toLowerCase()).not.toMatch(/season|summer|winter/)
  })

  it("calls Uranus on its side without a backwards-spin sentence", () => {
    const text = lesson({
      view: "compare",
      name: "Uranus",
      catalogId: "799",
      shownTiltDeg: 97.77,
      realTiltDeg: 97.77,
    })
    expect(text).toContain("Uranus is on its side.")
    expect(text).not.toContain("spins the other way")
  })

  it("calls Pluto on its side and spinning the other way", () => {
    const text = lesson({
      view: "compare",
      name: "Pluto",
      kind: "dwarf",
      catalogId: "999",
      shownTiltDeg: 122.53,
      realTiltDeg: 122.53,
    })
    expect(text).toContain("Pluto is on its side.")
    expect(text).toContain("It also spins the other way.")
  })

  it("says the Moon is almost straight up", () => {
    const text = lesson({
      view: "compare",
      name: "Moon",
      kind: "moon",
      catalogId: "301",
      shownTiltDeg: 6.68,
      realTiltDeg: 6.68,
    })
    expect(text).toContain("The Moon is almost straight up.")
    expect(text.toLowerCase()).not.toMatch(/season|summer|winter/)
  })

  it("does not talk about seasons for Mars", () => {
    const text = lesson({
      view: "compare",
      name: "Mars",
      catalogId: "499",
      shownTiltDeg: 25.19,
      realTiltDeg: 25.19,
    })
    expect(text).toContain("Mars's axial tilt is about 25.2 degrees")
    expect(text).not.toContain("is tilted axial tilt")
    expect(text).toContain("Mars is tilted, like Earth.")
    expect(text.toLowerCase()).not.toMatch(/season|summer|winter/)

    const madeUp = lesson({
      view: "compare",
      name: "Mars",
      catalogId: "499",
      shownTiltDeg: 0,
      realTiltDeg: 25.19,
      custom: true,
    })
    expect(madeUp).toContain("both hemispheres get the same sunlight all year")
    expect(madeUp.toLowerCase()).not.toMatch(/season|summer|winter/)
  })

  it("still explains seasons for Earth on the compare page", () => {
    const text = lesson({ view: "compare" })
    expect(text).toContain("Earth's axial tilt is about 23.4 degrees")
    expect(text).not.toContain("is tilted axial tilt")
    expect(text).toContain("That half has summer.")
    expect(text).toContain("That tilt is why Earth has seasons.")
  })
})
