import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../../public/data/solar_system_data.json?raw"
import factsText from "../../../../public/data/planetary_facts.json?raw"
import catalogText from "../../../../public/data/planetary_systems_catalog.json?raw"
import type { SolarSystemJson } from "@/routes/_app/solar-system/size/-data"

import type { PlanetarySystemsCatalog } from "./system-catalog"
import type { PlanetaryFactsCatalog } from "./system-facts"
import { buildPlanetarySystemModel } from "./system-model"
import type { SystemSlug } from "./system-registry"
import {
  evaluateSystemLearning,
  systemLessonPlainText,
  type TopicId,
} from "./system-topics"

const json = JSON.parse(solarText) as SolarSystemJson
const facts = JSON.parse(factsText) as PlanetaryFactsCatalog
const catalog = JSON.parse(catalogText) as PlanetarySystemsCatalog

function learningFor(slug: SystemSlug) {
  const model = buildPlanetarySystemModel(json, catalog, slug)
  expect(model).not.toBeNull()
  return evaluateSystemLearning(model!, facts)
}

const EXPECTED: Record<SystemSlug, TopicId[]> = {
  mercury: [],
  venus: [],
  earth: [
    "natural-satellites",
    "orbital-shapes",
    "tidal-locking",
    "barycenters",
  ],
  mars: [
    "natural-satellites",
    "orbital-periods",
    "tidal-locking",
    "barycenters",
    "inner-outer",
  ],
  jupiter: [
    "natural-satellites",
    "regular-irregular",
    "orbital-shapes",
    "orbital-periods",
    "tidal-locking",
    "barycenters",
    "prograde-retrograde",
    "inner-outer",
    "orbital-speed",
  ],
  saturn: [
    "natural-satellites",
    "regular-irregular",
    "orbital-shapes",
    "orbital-periods",
    "tidal-locking",
    "barycenters",
    "prograde-retrograde",
    "inner-outer",
    "orbital-speed",
  ],
  uranus: [
    "natural-satellites",
    "regular-irregular",
    "orbital-shapes",
    "orbital-periods",
    "tidal-locking",
    "barycenters",
    "inner-outer",
    "orbital-speed",
  ],
  neptune: [
    "natural-satellites",
    "regular-irregular",
    "orbital-shapes",
    "orbital-periods",
    "tidal-locking",
    "barycenters",
    "prograde-retrograde",
    "inner-outer",
    "orbital-speed",
  ],
  ceres: [],
  eris: ["natural-satellites"],
  makemake: [],
  pluto: [
    "natural-satellites",
    "orbital-periods",
    "tidal-locking",
    "barycenters",
    "inner-outer",
  ],
  haumea: [
    "natural-satellites",
    "orbital-shapes",
    "orbital-periods",
    "inner-outer",
    "orbital-speed",
  ],
}

describe("evaluateSystemLearning", () => {
  it("offers only the topics each system's data can teach", () => {
    for (const [slug, expected] of Object.entries(EXPECTED) as [
      SystemSlug,
      TopicId[],
    ][]) {
      const ids = learningFor(slug).topics.map((topic) => topic.id)
      expect(ids, slug).toEqual(expected)
    }
  })

  it("keeps Pluto's barycenter and mutual lock at system level", () => {
    const learning = learningFor("pluto")
    const bary = learning.topics.find((topic) => topic.id === "barycenters")
    const lock = learning.topics.find((topic) => topic.id === "tidal-locking")
    expect(bary?.scope).toBe("system")
    expect(bary?.focusLocalIds).toContain("host")
    expect(bary?.viewHint.barycenter).toBe(true)
    expect(lock?.scope).toBe("system")
    expect(lock?.focusLocalIds).toContain("host")
    expect(systemLessonPlainText(lock?.paragraphs ?? [])).toContain(
      "pointer line"
    )
    const text = systemLessonPlainText(bary?.paragraphs ?? [])
    expect(text).toContain("outside")
    expect(text).toContain("calculated")
    expect(systemLessonPlainText(learning.overview)).toContain("Charon")
    const moons = learning.topics.find(
      (topic) => topic.id === "natural-satellites"
    )
    expect(moons?.focusLocalIds).toHaveLength(5)
    expect(moons?.focusLocalIds).toEqual(
      expect.arrayContaining([
        "moon:901",
        "moon:902",
        "moon:903",
        "moon:904",
        "moon:905",
      ])
    )
    expect(learning.topics.some((topic) => topic.id === "orbital-speed")).toBe(
      false
    )
    const periods = learning.topics.find(
      (topic) => topic.id === "orbital-periods"
    )
    expect(periods?.title).toBe("Orbital periods")
    expect(periods?.focusLocalIds).toEqual(expect.arrayContaining(["moon:901"]))
    const reach = learning.topics.find((topic) => topic.id === "inner-outer")
    expect(reach?.focusLocalIds).toEqual(
      expect.arrayContaining(["moon:901", "moon:903"])
    )
  })

  it("compares Earth's Moon with a spacecraft and does not teach a fake resonance", () => {
    const learning = learningFor("earth")
    const moons = learning.topics.find(
      (topic) => topic.id === "natural-satellites"
    )
    expect(moons?.scope).toBe("system")
    expect(moons?.focusLocalIds).toContain("craft:iss")
    expect(
      learning.topics.some((topic) => topic.id === "orbital-periods")
    ).toBe(false)
    expect(
      learning.topics.some((topic) => topic.id === "prograde-retrograde")
    ).toBe(false)
  })

  it("highlights Jupiter's resonant moons together", () => {
    const learning = learningFor("jupiter")
    const periods = learning.topics.find(
      (topic) => topic.id === "orbital-periods"
    )
    expect(periods?.scope).toBe("system")
    expect(periods?.title).toBe("Orbital periods and resonance")
    expect(periods?.focusLocalIds).toEqual(
      expect.arrayContaining(["moon:501", "moon:502", "moon:503"])
    )
    const text = systemLessonPlainText(periods?.paragraphs ?? [])
    expect(text).toContain("resonance")
    expect(text).not.toContain("Callisto")
  })

  it("does not put a system resonance on one Saturn moon as the whole lesson", () => {
    const learning = learningFor("saturn")
    const periods = learning.topics.find(
      (topic) => topic.id === "orbital-periods"
    )
    expect(periods?.scope).toBe("system")
    expect(periods?.focusLocalIds.length).toBeGreaterThan(2)
    const speed = learning.topics.find((topic) => topic.id === "orbital-speed")
    expect(speed?.scope).toBe("system")
    expect(speed?.viewHint.kepler).toBe(false)
    expect(speed?.focusLocalIds.length).toBeGreaterThan(1)
    const speedText = systemLessonPlainText(speed?.paragraphs ?? [])
    expect(speedText).toContain("larger orbit")
    expect(speedText).toContain("kilometers per second")
  })

  it("explains Neptune's backward moon and stretched speed without a resonance", () => {
    const learning = learningFor("neptune")
    const direction = learning.topics.find(
      (topic) => topic.id === "prograde-retrograde"
    )
    expect(direction?.focusLocalIds).toContain("moon:801")
    const text = systemLessonPlainText(direction?.paragraphs ?? [])
    expect(text).toContain("Triton")
    const periods = learning.topics.find(
      (topic) => topic.id === "orbital-periods"
    )
    expect(periods?.title).toBe("Orbital periods")
    expect(systemLessonPlainText(periods?.paragraphs ?? [])).toContain(
      "repeating pattern"
    )
    const speed = learning.topics.find((topic) => topic.id === "orbital-speed")
    expect(speed?.scope).toBe("system")
    expect(speed?.primaryLocalId).toBe("moon:802")
    expect(speed?.viewHint.kepler).toBe(true)
    expect(speed?.focusLocalIds).toEqual(
      expect.arrayContaining(["moon:802", "moon:801"])
    )
    expect(speed?.focusLocalIds.length).toBeGreaterThan(2)
    const speedText = systemLessonPlainText(speed?.paragraphs ?? [])
    expect(speedText).toContain("Nereid")
    expect(speedText).toContain("larger orbit")
    expect(speedText).toContain("kilometers per second")
  })

  it("gives a moonless host an overview and no topics", () => {
    const learning = learningFor("mercury")
    expect(learning.topics).toEqual([])
    expect(systemLessonPlainText(learning.overview)).toContain("No moons")
  })

  it("acknowledges a known moon when the view draws no moons", () => {
    const learning = learningFor("makemake")
    expect(learning.topics).toEqual([])
    const overview = systemLessonPlainText(learning.overview)
    expect(overview).toContain("1 known moon")
    expect(overview).not.toContain("No moons travel")
  })

  it("keeps lesson prose free of internal jargon", () => {
    for (const slug of Object.keys(EXPECTED) as SystemSlug[]) {
      const learning = learningFor(slug)
      const chunks = [
        systemLessonPlainText(learning.overview),
        ...learning.topics.flatMap((topic) => [
          systemLessonPlainText(topic.paragraphs),
          systemLessonPlainText([topic.overviewClause]),
          ...Object.values(topic.objectNotes),
        ]),
      ]
      const blob = chunks.join("\n").toLowerCase()
      expect(blob, slug).not.toContain("snapshot")
      expect(blob, slug).not.toContain("the host")
      expect(blob, slug).not.toContain("inner-moon plane")
    }
  })
})
