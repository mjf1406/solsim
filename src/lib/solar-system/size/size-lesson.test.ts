import { describe, expect, it } from "vite-plus/test"

import sciFiText from "../../../../public/data/sci_fi_size_catalog.json?raw"
import solarText from "../../../../public/data/solar_system_data.json?raw"

import {
  EARTH_CATALOG_ID,
  sphereSizeFromPhysical,
  type PhysicalSizeInput,
} from "./body-size-math"
import {
  SIZE_LESSON_SCREEN,
  bodyRunningName,
  diameterRulerSteps,
  formatStudentLengthImperial,
  sizeLesson,
  sizeLessonText,
  spokenStudentCount,
  spokenStudentLength,
} from "./size-lesson"

const EARTH = {
  catalogId: EARTH_CATALOG_ID,
  name: "Earth",
  diameterKm: 12_756,
  radiusKm: 6_378,
}

const earthCompare = {
  earthDiameterKm: EARTH.diameterKm,
  earthRadiusKm: EARTH.radiusKm,
}

function lessonText(input: {
  catalogId: string
  name: string
  diameterKm: number
  radiusKm: number
}): string {
  const lesson = sizeLesson({ ...input, ...earthCompare })
  expect(lesson).not.toBeNull()
  return sizeLessonText(lesson!)
}

describe("sizeLesson", () => {
  it("describes a smaller body with copies that fit inside Earth", () => {
    const text = lessonText({
      catalogId: "301",
      name: "Moon",
      diameterKm: 3474.8,
      radiusKm: 1737.4,
    })
    expect(text).toContain("The Moon is smaller than Earth.")
    expect(text).toContain(
      "It measures 3,475 kilometers across. This distance, measured through the center from one side to the other, is called its diameter. Half of that distance, from the center to the edge, is the radius. The distance around the outside is the circumference."
    )
    expect(text).toContain("Earth is about 3.7 times wider than the Moon.")
    expect(text).toContain(
      "It would take about 3.7 Moons lined up side by side to stretch across Earth."
    )
    expect(text).toContain(
      "By volume, you could fit about 49 Moons inside Earth."
    )
    expect(text).toContain(SIZE_LESSON_SCREEN)
    const moonLesson = sizeLesson({
      catalogId: "301",
      name: "Moon",
      diameterKm: 3474.8,
      radiusKm: 1737.4,
      ...earthCompare,
    })
    expect(moonLesson?.lineup).toEqual({
      ruler: "subject",
      rulerName: "the Moon",
      acrossName: "Earth",
    })
    expect(diameterRulerSteps(moonLesson!.lineup!)).toEqual({
      intro: "Check this with the ruler.",
      tapButton: "Tap \u201CUse the Moon as the ruler.\u201D",
      tapBody: "Then tap Earth on the page.",
      buttonLabel: "Use the Moon as the ruler",
    })
    expect(text).not.toContain("Check this with the ruler.")
    expect(text).not.toContain("enormous")
    expect(text).not.toMatch(/mass|kilogram|undefined|NaN|\bnull\b/i)
  })

  it("describes a larger body with Earths that fit inside", () => {
    const text = lessonText({
      catalogId: "599",
      name: "Jupiter",
      diameterKm: 139_822,
      radiusKm: 69_911,
    })
    expect(text).toContain("Jupiter is gigantic!")
    expect(text).toContain("Jupiter is about 11 times wider than Earth.")
    expect(text).toContain("Earths could fit inside Jupiter.")
    expect(text).not.toContain("copies of Jupiter")
  })

  it("describes the Sun with a width lineup and a volume in millions", () => {
    const text = lessonText({
      catalogId: "10",
      name: "Sun",
      diameterKm: 1_391_400,
      radiusKm: 695_700,
    })
    expect(text).toContain("The Sun is enormous!")
    expect(text).toContain("1,391,400 kilometers")
    expect(text).toContain("The Sun is about 109 times wider than Earth.")
    expect(text).toContain(
      "It would take about 109 Earths lined up side by side to stretch across the Sun."
    )
    expect(text).toContain(
      "By volume, about 1.3 million Earths could fit inside the Sun."
    )
    const sunLesson = sizeLesson({
      catalogId: "10",
      name: "Sun",
      diameterKm: 1_391_400,
      radiusKm: 695_700,
      ...earthCompare,
    })
    expect(sunLesson?.lineup).toEqual({
      ruler: "compare",
      rulerName: "Earth",
      acrossName: "the Sun",
    })
    expect(diameterRulerSteps(sunLesson!.lineup!)).toEqual({
      intro: "Check this with the ruler.",
      tapButton: "Tap \u201CUse Earth as the ruler.\u201D",
      tapBody: "Then tap the Sun on the page.",
      buttonLabel: "Use Earth as the ruler",
    })
  })

  it("calls Venus about the same size as Earth", () => {
    const text = lessonText({
      catalogId: "299",
      name: "Venus",
      diameterKm: 12_103.6,
      radiusKm: 12_103.6 / 2,
    })
    expect(text).toContain("Venus is about the same width as Earth.")
    expect(text).toContain("Venus has about the same volume as Earth.")
    expect(text).not.toContain("Earths could fit")
    expect(text).not.toContain("copies of Venus")
    expect(text).not.toContain("enormous")
    expect(
      sizeLesson({
        catalogId: "299",
        name: "Venus",
        diameterKm: 12_103.6,
        radiusKm: 12_103.6 / 2,
        ...earthCompare,
      })?.lineup
    ).toBeUndefined()
  })

  it("treats Earth as the comparison body", () => {
    const text = lessonText(EARTH)
    expect(text).toContain("Earth is the planet we compare the others with.")
    expect(text).toContain(
      "Every other body on this page is compared with Earth's width."
    )
    expect(text).toContain("Every other body is compared with Earth's volume.")
    expect(text).not.toContain("about the same width as Earth")
    expect(text).not.toContain("Earths could fit")
    expect(text).not.toContain("copies of Earth")
    expect(sizeLesson({ ...EARTH, ...earthCompare })?.lineup).toBeUndefined()
  })

  it("states a sub-kilometer body in meters", () => {
    const text = lessonText({
      catalogId: "scifi-sw-millennium-falcon",
      name: "Millennium Falcon (Star Wars)",
      diameterKm: 0.034,
      radiusKm: 0.017,
    })
    expect(text).toContain(
      "Millennium Falcon (Star Wars) is tiny next to Earth."
    )
    expect(text).toContain("34 meters")
    expect(text).not.toMatch(/0 kilometer/)
    expect(text).toContain("copies of Millennium Falcon (Star Wars)")
    expect(text).not.toContain("enormous")
  })

  it("uses copies when a plain plural would read badly", () => {
    const text = lessonText({
      catalogId: "499",
      name: "Mars",
      diameterKm: 6792,
      radiusKm: 3396,
    })
    expect(text).toContain("Earth is about")
    expect(text).toContain("times wider than Mars.")
    expect(text).toContain("copies of Mars")
    expect(text).not.toContain("Marses")
    expect(text).toContain(
      "It would take about 1.9 copies of Mars lined up side by side to stretch across Earth."
    )
    const marsLesson = sizeLesson({
      catalogId: "499",
      name: "Mars",
      diameterKm: 6792,
      radiusKm: 3396,
      ...earthCompare,
    })
    expect(marsLesson?.lineup).toEqual({
      ruler: "subject",
      rulerName: "Mars",
      acrossName: "Earth",
    })
  })

  it("keeps volume tappable and counts readable aloud", () => {
    const lesson = sizeLesson({
      catalogId: "10",
      name: "Sun",
      diameterKm: 1_391_400,
      radiusKm: 695_700,
      ...earthCompare,
    })
    const parts = lesson?.paragraphs.flat() ?? []
    expect(parts).toContainEqual({ kind: "keyword", word: "volume" })
    expect(parts).toContainEqual({ kind: "keyword", word: "diameter" })
    expect(parts).toContainEqual({ kind: "keyword", word: "radius" })
    expect(parts).toContainEqual({ kind: "keyword", word: "circumference" })
    expect(parts).toContainEqual({ kind: "length", km: 1_391_400 })
    expect(spokenStudentLength(1_391_400, "metric")).toBe(
      "One million three hundred ninety-one thousand four hundred kilometers"
    )
    expect(spokenStudentCount("109")).toBe("One hundred nine")
    expect(spokenStudentCount("1.3 million")).toBe("One point three million")
  })

  it("says small lengths in feet and large lengths in miles", () => {
    expect(formatStudentLengthImperial(1_391_400)).toBe("864,576 miles")
    expect(formatStudentLengthImperial(0.034)).toBe("112 feet")
  })

  it("compares against a chosen body instead of Earth", () => {
    const lesson = sizeLesson({
      catalogId: "499",
      name: "Mars",
      diameterKm: 6792,
      radiusKm: 3396,
      ...earthCompare,
      compare: {
        catalogId: "301",
        name: "Moon",
        diameterKm: 3474.8,
        radiusKm: 1737.4,
      },
    })
    const text = sizeLessonText(lesson!)
    expect(text).toContain("times wider than the Moon")
    expect(text).toContain("Moons could fit inside Mars")
    expect(text).not.toContain("wider than Earth")
  })

  it("warns when a volume count is too large to picture", () => {
    const text = lessonText({
      catalogId: "tiny",
      name: "Tiny",
      diameterKm: 0.1,
      radiusKm: 0.05,
    })
    expect(text).toContain("far too many to picture")
  })

  it("returns null when Earth or the body has no size", () => {
    expect(
      sizeLesson({
        catalogId: "301",
        name: "Moon",
        diameterKm: 3474.8,
        radiusKm: 1737.4,
        earthDiameterKm: Number.NaN,
        earthRadiusKm: 6378,
      })
    ).toBeNull()
    expect(
      sizeLesson({
        ...earthCompare,
        catalogId: "x",
        name: "Nope",
        diameterKm: 0,
        radiusKm: 0,
      })
    ).toBeNull()
  })
})

type CatalogBody = {
  id: string
  name: string
  category: string
  physical?: PhysicalSizeInput
}

function bodiesOf(json: {
  categories?: Record<string, CatalogBody[] | undefined>
}): CatalogBody[] {
  const categories = json.categories ?? {}
  return Object.values(categories).flatMap((list) => list ?? [])
}

describe("size lesson across the catalogs", () => {
  const solar = JSON.parse(solarText) as {
    categories: Record<string, CatalogBody[]>
  }
  const sciFi = JSON.parse(sciFiText) as { bodies: CatalogBody[] }

  const solarBodies = bodiesOf(solar)
  const earth = solarBodies.find((body) => body.id === EARTH_CATALOG_ID)
  const earthSize = sphereSizeFromPhysical(earth?.physical)

  it("corrects the Sun mass and GM", () => {
    const sun = solarBodies.find((body) => body.name === "Sun")
    const physical = sun?.physical as {
      mass_kg?: number
      GM_km3_s2?: number
      equatorial_gravity_m_s2?: number
      escape_velocity_km_s?: number
    }
    expect(physical?.mass_kg).toBeCloseTo(1.9884098713160048e30, -20)
    expect(physical?.GM_km3_s2).toBeCloseTo(1.3271244004124411e11, -1)
    expect(physical?.equatorial_gravity_m_s2).toBeCloseTo(273.69, 1)
    expect(physical?.escape_velocity_km_s).toBeCloseTo(617.39, 1)
    expect(physical?.mass_kg).toBeLessThan(1e31)
  })

  it("writes a complete lesson for every sized body, including ones the canvas hides", () => {
    expect(earthSize).not.toBeNull()
    const tracked = [
      ...solarBodies.filter((body) =>
        [
          "star",
          "planet",
          "moon",
          "dwarf_planet",
          "asteroid",
          "comet",
        ].includes(body.category)
      ),
      ...sciFi.bodies,
    ]
    const seen = new Set<string>()
    let sized = 0

    for (const body of tracked) {
      const size = sphereSizeFromPhysical(body.physical)
      if (!size) continue
      sized += 1
      seen.add(body.category)
      const lesson = sizeLesson({
        catalogId: body.id,
        name: body.name,
        diameterKm: size.diameterKm,
        radiusKm: size.radiusKm,
        earthDiameterKm: earthSize!.diameterKm,
        earthRadiusKm: earthSize!.radiusKm,
      })
      expect(lesson, body.name).not.toBeNull()
      const text = sizeLessonText(lesson!)
      expect(text, body.name).not.toMatch(/undefined|NaN|\bnull\b/)
      expect(text, body.name).toContain("called its diameter")
      expect(text, body.name).toContain("is the radius")
      expect(text, body.name).toContain("is the circumference")
      expect(text, body.name).toContain(SIZE_LESSON_SCREEN)
      expect(text.toLowerCase(), body.name).not.toContain("mass")
      expect(text, body.name).not.toContain(" km³")
      const widthRatio = size.diameterKm / earthSize!.diameterKm
      if (body.id === EARTH_CATALOG_ID) {
        expect(text, body.name).not.toContain("times wider")
      } else if (widthRatio > 1.1) {
        expect(text, body.name).toContain("times wider than Earth")
      } else if (widthRatio < 0.9) {
        expect(text, body.name).toContain(
          `times wider than ${bodyRunningName(body.name)}`
        )
      } else {
        expect(text, body.name).toContain("about the same width as Earth")
      }
      if (widthRatio < 8) {
        expect(text, body.name).not.toContain("enormous")
        expect(text, body.name).not.toContain("gigantic")
      }
    }

    expect(sized).toBeGreaterThan(20)
    expect(seen).toEqual(
      new Set([
        "star",
        "planet",
        "moon",
        "dwarf_planet",
        "asteroid",
        "comet",
        "sci_fi",
      ])
    )
  })
})
