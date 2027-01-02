import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../../public/data/solar_system_data.json?raw"
import factsText from "../../../../public/data/planetary_facts.json?raw"
import catalogText from "../../../../public/data/planetary_systems_catalog.json?raw"
import type { SolarSystemJson } from "@/routes/_app/concepts/size/-data"

import type { PlanetarySystemsCatalog } from "./system-catalog"
import type { PlanetaryFactsCatalog } from "./system-facts"
import { buildPlanetarySystemModel, satelliteLocalId } from "./system-model"
import type { SystemSlug } from "./system-registry"
import {
  evaluateSystemLearning,
  systemLessonPlainText,
  topicUsesSparseMoons,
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
  earth: ["natural-satellites", "tidal-locking", "barycenters"],
  mars: [
    "natural-satellites",
    "orbital-periods",
    "tidal-locking",
    "barycenters",
    "inner-outer",
  ],
  jupiter: [
    "natural-satellites",
    "orbital-shapes",
    "orbital-periods",
    "orbital-resonance",
    "tidal-locking",
    "barycenters",
    "inner-outer",
    "orbital-speed",
  ],
  saturn: [
    "natural-satellites",
    "orbital-shapes",
    "orbital-periods",
    "orbital-resonance",
    "tidal-locking",
    "barycenters",
    "inner-outer",
    "orbital-speed",
  ],
  uranus: [
    "natural-satellites",
    "orbital-periods",
    "tidal-locking",
    "barycenters",
    "inner-outer",
  ],
  neptune: [
    "natural-satellites",
    "orbital-shapes",
    "orbital-periods",
    "tidal-locking",
    "barycenters",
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
  haumea: ["natural-satellites", "orbital-periods", "inner-outer"],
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
    expect(moons?.title).toBe("Satellites")
    expect(moons?.focusLocalIds).toContain("craft:iss")
    const text = systemLessonPlainText(moons?.paragraphs ?? [])
    expect(text).toContain("Thousands")
    expect(text).toContain("Orbital Debris Program Office")
    expect(text).toContain("as of 2026")
    expect(text).toContain("View them")
    const links = (moons?.paragraphs ?? [])
      .flat()
      .filter((piece) => piece.kind === "link")
    expect(links).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          text: "NASA's Orbital Debris Program Office",
          href: "https://orbitaldebris.jsc.nasa.gov/",
        }),
        expect.objectContaining({
          text: "View them",
          href: "https://satellitetracker3d.com/",
        }),
      ])
    )
    expect(
      learning.topics.some((topic) => topic.id === "orbital-periods")
    ).toBe(false)
    expect(
      learning.topics.some((topic) => topic.id === "orbital-resonance")
    ).toBe(false)
  })

  it("keeps the moon lesson titled Natural satellites when no spacecraft are shown", () => {
    for (const slug of ["mars", "jupiter"] as const) {
      const moons = learningFor(slug).topics.find(
        (topic) => topic.id === "natural-satellites"
      )
      expect(moons?.title, slug).toBe("Natural satellites")
    }
  })

  it("highlights Jupiter's resonant moons together", () => {
    const learning = learningFor("jupiter")
    const periods = learning.topics.find(
      (topic) => topic.id === "orbital-periods"
    )
    expect(periods?.title).toBe("Orbital periods")
    expect(systemLessonPlainText(periods?.paragraphs ?? [])).not.toContain(
      "resonance"
    )
    const resonance = learning.topics.find(
      (topic) => topic.id === "orbital-resonance"
    )
    expect(resonance?.scope).toBe("system")
    expect(resonance?.title).toBe("Repeating orbit patterns (resonance)")
    expect(resonance?.focusLocalIds).toEqual(
      expect.arrayContaining(["moon:501", "moon:502", "moon:503"])
    )
    const text = systemLessonPlainText(resonance?.paragraphs ?? [])
    expect(text).toContain("resonance")
    expect(text).not.toContain("Callisto")
  })

  it("does not put a system resonance on one Saturn moon as the whole lesson", () => {
    const learning = learningFor("saturn")
    const periods = learning.topics.find(
      (topic) => topic.id === "orbital-periods"
    )
    expect(periods?.scope).toBe("system")
    expect(systemLessonPlainText(periods?.paragraphs ?? [])).not.toContain(
      "resonance"
    )
    const resonance = learning.topics.find(
      (topic) => topic.id === "orbital-resonance"
    )
    expect(resonance?.scope).toBe("system")
    expect(resonance?.focusLocalIds.length).toBeGreaterThan(2)
    const speed = learning.topics.find((topic) => topic.id === "orbital-speed")
    expect(speed?.scope).toBe("object")
    expect(speed?.viewHint.kepler).toBe(true)
    expect(speed?.focusLocalIds).toHaveLength(1)
    const speedText = systemLessonPlainText(speed?.paragraphs ?? [])
    expect(speedText).toContain("Albiorix")
    expect(speedText).toContain("kilometers per second")
    expect(speedText).not.toContain("larger orbit")
  })

  it("explains Neptune's stretched speed without a resonance", () => {
    const learning = learningFor("neptune")
    const periods = learning.topics.find(
      (topic) => topic.id === "orbital-periods"
    )
    expect(periods?.title).toBe("Orbital periods")
    expect(systemLessonPlainText(periods?.paragraphs ?? [])).not.toContain(
      "resonance"
    )
    expect(
      learning.topics.some((topic) => topic.id === "orbital-resonance")
    ).toBe(false)
    const speed = learning.topics.find((topic) => topic.id === "orbital-speed")
    expect(speed?.scope).toBe("object")
    expect(speed?.primaryLocalId).toBe("moon:802")
    expect(speed?.viewHint.kepler).toBe(true)
    expect(speed?.focusLocalIds).toEqual(["moon:802"])
    const speedText = systemLessonPlainText(speed?.paragraphs ?? [])
    expect(speedText).toContain("Nereid")
    expect(speedText).not.toContain("larger orbit")
    expect(speedText).toContain("kilometers per second")
  })

  it("gives a moonless host an overview and no topics", () => {
    const learning = learningFor("mercury")
    expect(learning.topics).toEqual([])
    const overview = systemLessonPlainText(learning.overview)
    expect(overview).toContain("No moons")
    expect(overview).toContain("Click Mercury")
    expect(overview).not.toContain("Explore topics")
    expect(overview).not.toContain("Click a moon")
  })

  it("acknowledges a known moon when the view draws no moons", () => {
    const learning = learningFor("makemake")
    expect(learning.topics).toEqual([])
    const overview = systemLessonPlainText(learning.overview)
    expect(overview).toContain("1 known moon")
    expect(overview).not.toContain("No moons travel")
    expect(overview).not.toContain("Explore topics")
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

  it("keeps outer-moon lessons to the example moons", () => {
    const saturn = buildPlanetarySystemModel(json, catalog, "saturn")
    expect(saturn).not.toBeNull()
    const saturnSpeed = evaluateSystemLearning(saturn!, facts).topics.find(
      (topic) => topic.id === "orbital-speed"
    )
    expect(saturnSpeed).toBeDefined()
    expect(topicUsesSparseMoons(saturnSpeed!, saturn!)).toBe(true)

    const neptune = buildPlanetarySystemModel(json, catalog, "neptune")
    expect(neptune).not.toBeNull()
    const neptuneSpeed = evaluateSystemLearning(neptune!, facts).topics.find(
      (topic) => topic.id === "orbital-speed"
    )
    expect(neptuneSpeed).toBeDefined()
    expect(topicUsesSparseMoons(neptuneSpeed!, neptune!)).toBe(true)

    const jupiter = buildPlanetarySystemModel(json, catalog, "jupiter")
    expect(jupiter).not.toBeNull()
    const resonance = evaluateSystemLearning(jupiter!, facts).topics.find(
      (topic) => topic.id === "orbital-resonance"
    )
    expect(resonance).toBeDefined()
    expect(topicUsesSparseMoons(resonance!, jupiter!)).toBe(false)

    const outer = jupiter!.satellites.find(
      (satellite) => satellite.category === "outerMoon"
    )
    expect(outer).toBeDefined()
    expect(
      topicUsesSparseMoons(
        {
          ...resonance!,
          id: "tidal-locking",
          focusLocalIds: [satelliteLocalId(outer!)],
        },
        jupiter!
      )
    ).toBe(true)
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
