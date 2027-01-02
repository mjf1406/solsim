import { describe, expect, it } from "vite-plus/test"

import factsText from "../../../public/data/planetary_facts.json?raw"
import { WORKSHEETS } from "@/routes/_web/teachers/worksheets/-catalog"
import {
  LESSON_GLOSSARY,
  type LessonGlossaryWord,
} from "@/lib/lessons/glossary"
import type { PlanetaryFactsCatalog } from "@/lib/solar-system/systems/system-facts"

import { CONCEPT_SOURCES } from "./concept-sources"
import { LESSON_GLOSSARY_SOURCES } from "./glossary-sources"
import { LESSON_SOURCES } from "./lesson-sources"
import { CITATIONS, citationHostAllowed } from "./registry"

const facts = JSON.parse(factsText) as PlanetaryFactsCatalog

function expectKnownIds(ids: readonly string[], label: string) {
  expect(ids.length, label).toBeGreaterThan(0)
  for (const id of ids) {
    expect(id in CITATIONS, `${label}: ${id}`).toBe(true)
  }
}

describe("citation registry", () => {
  it("uses https URLs on allowed hosts", () => {
    for (const citation of Object.values(CITATIONS)) {
      expect(citation.url.startsWith("https://"), citation.id).toBe(true)
      expect(citationHostAllowed(citation.url), citation.id).toBe(true)
    }
  })

  it("cites every guided lesson, glossary word, and concept page", () => {
    for (const [topic, bundle] of Object.entries(LESSON_SOURCES)) {
      expectKnownIds(bundle.citationIds, topic)
    }
    for (const word of Object.keys(LESSON_GLOSSARY) as LessonGlossaryWord[]) {
      expect(LESSON_GLOSSARY_SOURCES[word] in CITATIONS, word).toBe(true)
    }
    for (const [id, bundle] of Object.entries(CONCEPT_SOURCES)) {
      expectKnownIds(bundle.citationIds, id)
    }
  })

  it("gives every worksheet at least one known source", () => {
    for (const worksheet of WORKSHEETS) {
      expectKnownIds(worksheet.sourceIds, worksheet.id)
    }
  })

  it("gives planetary facts default sources and valid overrides", () => {
    expectKnownIds(facts.defaultSourceIds ?? [], "default facts")
    for (const system of facts.systems) {
      if (system.sourceIds) {
        expectKnownIds(system.sourceIds, system.name)
      }
      for (const moon of system.moons ?? []) {
        if (moon.sourceIds) {
          expectKnownIds(moon.sourceIds, moon.name)
        }
      }
    }
  })

  it("rejects Wikipedia and commercial tutoring hosts", () => {
    expect(citationHostAllowed("https://en.wikipedia.org/wiki/Orbit")).toBe(
      false
    )
    expect(
      citationHostAllowed("https://www.mathnasium.com/math-terms/diameter")
    ).toBe(false)
    expect(
      citationHostAllowed(
        "https://www.flightatlas.org/how-many-satellites-in-orbit"
      )
    ).toBe(false)
  })
})
