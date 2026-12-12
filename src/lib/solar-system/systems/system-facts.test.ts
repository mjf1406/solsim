import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../../public/data/solar_system_data.json?raw"
import factsText from "../../../../public/data/planetary_facts.json?raw"
import type { SolarSystemJson } from "@/routes/_app/solar-system/size/-data"
import { buildSizePageModel } from "@/routes/_app/solar-system/size/-data"

import { factsForBody, type PlanetaryFactsCatalog } from "./system-facts"

const json = JSON.parse(solarText) as SolarSystemJson
const facts = JSON.parse(factsText) as PlanetaryFactsCatalog

/** Saturn's Mimas is taught with the major moons but is not in the size-page slice. */
const EXTRA_MOON_IDS = ["601"]

function expectThreeFacts(catalogId: string, label: string) {
  const rows = factsForBody(facts, catalogId)
  expect(rows, label).toHaveLength(3)
  for (const fact of rows) {
    expect(fact.trim(), label).not.toBe("")
  }
}

describe("planetary facts catalog", () => {
  it("has three facts for every size-page planet, dwarf planet, and their moons", () => {
    const page = buildSizePageModel(json)
    const sections = [...page.planets, ...page.dwarfPlanets]
    expect(sections.length).toBeGreaterThan(8)
    for (const section of sections) {
      expectThreeFacts(section.body.id, section.body.name)
      for (const moon of section.moons) {
        expectThreeFacts(moon.id, `${section.body.name} / ${moon.name}`)
      }
    }
    for (const id of EXTRA_MOON_IDS) {
      expectThreeFacts(id, `extra moon ${id}`)
    }
  })
})
