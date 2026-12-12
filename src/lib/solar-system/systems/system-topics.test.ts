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
  mercury: ["rotational-period"],
  venus: ["rotational-period"],
  earth: [
    "natural-satellites",
    "orbital-shapes",
    "tidal-locking",
    "barycenters",
    "rotational-period",
  ],
  mars: [
    "natural-satellites",
    "orbital-periods",
    "tidal-locking",
    "barycenters",
    "inner-outer",
    "rotational-period",
  ],
  jupiter: [
    "natural-satellites",
    "orbital-shapes",
    "orbital-periods",
    "tidal-locking",
    "barycenters",
    "inner-outer",
    "orbital-speed",
    "rotational-period",
  ],
  saturn: [
    "natural-satellites",
    "orbital-shapes",
    "orbital-periods",
    "tidal-locking",
    "barycenters",
    "inner-outer",
    "orbital-speed",
    "rotational-period",
  ],
  uranus: [
    "natural-satellites",
    "orbital-shapes",
    "orbital-periods",
    "tidal-locking",
    "barycenters",
    "inner-outer",
    "orbital-speed",
    "rotational-period",
  ],
  neptune: [
    "natural-satellites",
    "orbital-shapes",
    "orbital-periods",
    "tidal-locking",
    "barycenters",
    "inner-outer",
    "orbital-speed",
    "rotational-period",
  ],
  ceres: ["rotational-period"],
  eris: ["natural-satellites", "rotational-period"],
  makemake: ["rotational-period"],
  pluto: [
    "natural-satellites",
    "orbital-periods",
    "tidal-locking",
    "barycenters",
    "inner-outer",
    "rotational-period",
  ],
  haumea: [
    "natural-satellites",
    "orbital-shapes",
    "orbital-periods",
    "inner-outer",
    "orbital-speed",
    "rotational-period",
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

  it("explains Neptune's stretched speed without a resonance", () => {
    const learning = learningFor("neptune")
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

  it("gives a moonless host an overview and a day-length topic", () => {
    const learning = learningFor("mercury")
    expect(learning.topics.map((topic) => topic.id)).toEqual([
      "rotational-period",
    ])
    const overview = systemLessonPlainText(learning.overview)
    expect(overview).toContain("No moons")
    expect(overview).toContain("Click Mercury")
    expect(overview).not.toContain("Click a moon")
  })

  it("acknowledges a known moon when the view draws no moons", () => {
    const learning = learningFor("makemake")
    expect(learning.topics.map((topic) => topic.id)).toEqual([
      "rotational-period",
    ])
    const overview = systemLessonPlainText(learning.overview)
    expect(overview).toContain("1 known moon")
    expect(overview).not.toContain("No moons travel")
    expect(overview).not.toContain("Click a moon")
  })

  it("uses the plural when several known moons are left out of the view", () => {
    const model = buildPlanetarySystemModel(json, catalog, "makemake")
    expect(model).not.toBeNull()
    const learning = evaluateSystemLearning(
      { ...model!, satellites: [], unrenderedMoonCount: 2 },
      facts
    )
    const overview = systemLessonPlainText(learning.overview)
    expect(overview).toContain("2 known moons")
    expect(overview).toContain("their orbits are")
  })

  it("defines rotational period as day length and fits the host", () => {
    for (const slug of Object.keys(EXPECTED) as SystemSlug[]) {
      const topic = learningFor(slug).topics.find(
        (item) => item.id === "rotational-period"
      )
      expect(topic, slug).toMatchObject({
        scope: "object",
        primaryLocalId: "host",
        title: "Day length",
        viewHint: { fitHost: true },
      })
      const text = systemLessonPlainText(topic?.paragraphs ?? [])
      expect(text, slug).toContain("rotational period")
      expect(text, slug).toContain("day length")
    }
    const venus = systemLessonPlainText(
      learningFor("venus").topics.find(
        (topic) => topic.id === "rotational-period"
      )?.paragraphs ?? []
    )
    expect(venus).toContain("backwards")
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
