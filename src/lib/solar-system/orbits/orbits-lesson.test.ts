import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../../public/data/solar_system_data.json?raw"

import type { SolarSystemJson } from "@/routes/_app/solar-system/size/-data"

import {
  eccentricityComparisonParagraphs,
  orbitPeriodSentence,
  sednaOrbitLessonBody,
  venusOrbitLessonBody,
} from "./orbits-lesson"

const json = JSON.parse(solarText) as SolarSystemJson

describe("orbits lesson", () => {
  it("uses Venus as the nearly circular example", () => {
    const venus = venusOrbitLessonBody(json)
    expect(venus?.eccentricity).toBeCloseTo(0.0068, 3)
    expect(venus?.periodDays).toBeCloseTo(224.7, 1)
  })

  it("uses Sedna as the stretched example", () => {
    const sedna = sednaOrbitLessonBody(json)
    expect(sedna?.eccentricity).toBeCloseTo(0.86, 2)
    expect(sedna?.perihelionAu).toBeCloseTo(76.2, 1)
    expect(sedna?.aphelionAu).toBeCloseTo(1014, 0)
  })

  it("compares Venus and Sedna in the empty-selection lesson", () => {
    const text = eccentricityComparisonParagraphs(json).join(" ")
    expect(text).toContain("Venus has an eccentricity of")
    expect(text).toContain("almost a circle")
    expect(text).toContain("Sedna has an eccentricity of")
    expect(text).toContain("long oval")
    expect(text).toContain("Venus finishes a year")
    expect(text).toContain("Sedna needs")
  })

  it("names a planet year from the orbital period", () => {
    expect(orbitPeriodSentence("Venus", 224.7005)).toContain("225 days")
  })
})
