import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../../public/data/solar_system_data.json?raw"

import {
  buildSizePageModel,
  collectDistanceBodies,
  findDistanceBodyDetail,
  type SolarSystemJson,
} from "@/routes/_app/concepts/distance/-data"

import { withOrbitsAsteroidExtras } from "./orbits-page-model"
import {
  evaluateOrbitsLearning,
  mercuryOrbitLessonBody,
  neptuneOrbitLessonBody,
  orbitsBodyLesson,
  orbitsLessonPlainText,
  sednaOrbitLessonBody,
  venusOrbitLessonBody,
  MERCURY_CANVAS_ID,
  NEPTUNE_CANVAS_ID,
  SEDNA_CANVAS_ID,
  VENUS_CANVAS_ID,
  type OrbitsBodyLessonInput,
} from "./orbits-lesson"

const json = JSON.parse(solarText) as SolarSystemJson
const model = withOrbitsAsteroidExtras(buildSizePageModel(json), json)
const learning = evaluateOrbitsLearning(json)

function bodyInput(name: string): OrbitsBodyLessonInput {
  const bodies = collectDistanceBodies(model, json)
  const body = bodies.find((item) => item.row.name === name)
  expect(body, name).toBeTruthy()
  const detail = findDistanceBodyDetail(model, json, body!.canvasId)
  expect(detail, name).not.toBeNull()
  const rawE = body!.raw?.elements?.e
  const rawPeriod = body!.raw?.elements?.period_days
  return {
    canvasId: body!.canvasId,
    name: detail!.name,
    kind: detail!.kind,
    parentPlanetName: detail!.parentPlanetName,
    eccentricity: rawE != null && Number.isFinite(rawE) ? rawE : null,
    periodDays:
      rawPeriod != null && Number.isFinite(rawPeriod) ? rawPeriod : null,
    perihelionKm: detail!.perihelionKm,
    aphelionKm: detail!.aphelionKm,
  }
}

function bodyText(name: string): string {
  return orbitsLessonPlainText(orbitsBodyLesson(bodyInput(name)))
}

function jargonFree(blob: string) {
  const text = blob.toLowerCase()
  expect(text).not.toContain("snapshot")
  expect(text).not.toContain("kepler")
  expect(text).not.toContain("precession")
  expect(text).not.toContain("diameter")
  expect(text).not.toContain("semi-major")
}

function withoutApsisNames(blob: string) {
  const text = blob.toLowerCase()
  jargonFree(blob)
  expect(text).not.toContain("perihelion")
  expect(text).not.toContain("aphelion")
  expect(text).not.toContain("periapsis")
  expect(text).not.toContain("apoapsis")
}

describe("orbits lesson", () => {
  it("uses Venus as the nearly circular example", () => {
    const venus = venusOrbitLessonBody(json)
    expect(venus?.eccentricity).toBeCloseTo(0.0068, 3)
    expect(venus?.periodDays).toBeCloseTo(224.7, 1)
    expect(venus?.canvasId).toBe(VENUS_CANVAS_ID)
  })

  it("uses Sedna as the stretched example", () => {
    const sedna = sednaOrbitLessonBody(json)
    expect(sedna?.eccentricity).toBeCloseTo(0.86, 2)
    expect(sedna?.canvasId).toBe(SEDNA_CANVAS_ID)
    expect(sedna?.aphelionKm).toBeGreaterThan(sedna!.perihelionKm)
  })

  it("uses Mercury and Neptune as the short and long year examples", () => {
    const mercury = mercuryOrbitLessonBody(json)
    const neptune = neptuneOrbitLessonBody(json)
    expect(mercury?.periodDays).toBeCloseTo(88, 0)
    expect(neptune?.periodDays).toBeGreaterThan(60_000)
    expect(mercury?.canvasId).toBe(MERCURY_CANVAS_ID)
    expect(neptune?.canvasId).toBe(NEPTUNE_CANVAS_ID)
  })

  it("opens with eccentricity and orbital period", () => {
    const text = orbitsLessonPlainText(learning.overview)
    expect(text).toContain("eccentricity")
    expect(text).toContain("orbital period")
    expect(text).toContain("Venus has a nearly circular path")
    expect(text).toContain("Sedna has a long oval")
    expect(text).toContain("Explore topics")
    withoutApsisNames(text)
  })

  it("teaches eccentricity with Venus and Sedna", () => {
    const topic = learning.topics.find((item) => item.id === "eccentricity")
    expect(topic?.title).toBe("Orbit shape (eccentricity)")
    expect(topic?.focusCanvasIds).toEqual([VENUS_CANVAS_ID, SEDNA_CANVAS_ID])
    expect(topic?.primaryCanvasId).toBe(SEDNA_CANVAS_ID)
    expect(topic?.viewHint.kepler).toBe(true)
    const text = orbitsLessonPlainText(topic?.paragraphs ?? [])
    expect(text).toContain(
      "Scientists measure that stretch with a number called eccentricity"
    )
    expect(text).toContain("perfect circle")
    expect(text).toContain("Venus is close to a circle")
    expect(text).toContain("Sedna has an eccentricity of")
    expect(text).toContain("perihelion")
    expect(text).toContain("aphelion")
    expect(text).toContain("real ovals")
    expect(text).toContain("labeled perihelion and aphelion marks")
    jargonFree(text)
    withoutApsisNames(Object.values(topic?.objectNotes ?? {}).join(" "))
  })

  it("teaches orbital period with Mercury and Neptune", () => {
    const topic = learning.topics.find((item) => item.id === "orbital-period")
    expect(topic?.title).toBe("One full trip (orbital period)")
    expect(topic?.focusCanvasIds).toEqual([
      MERCURY_CANVAS_ID,
      NEPTUNE_CANVAS_ID,
    ])
    expect(topic?.primaryCanvasId).toBe(MERCURY_CANVAS_ID)
    expect(topic?.viewHint.fitOuter).toBe(true)
    const text = orbitsLessonPlainText(topic?.paragraphs ?? [])
    expect(text).toContain("orbital period")
    expect(text).toContain("Mercury finishes in 88 days")
    expect(text).toContain("Neptune takes")
    expect(text).toContain("years")
    expect(text).toContain("A longer path usually takes more time")
    expect(text).toContain("Press play")
    withoutApsisNames(text)
  })

  it("teaches a selected planet from its own eccentricity and year", () => {
    const earth = bodyText("Earth")
    expect(earth).toContain("Earth's eccentricity is")
    expect(earth).toContain("orbital period")
    expect(earth).toContain("this world's year")
    expect(earth).toContain("The farthest point is called aphelion.")
    expect(earth).toContain("The closest point is called perihelion.")
    expect(earth).toContain("starts with A, just like Away")
    jargonFree(earth)

    const venus = bodyText("Venus")
    expect(venus).toContain("nearly circular orbit")
    expect(venus).toContain("perihelion")
    expect(venus).toContain("aphelion")
    jargonFree(venus)

    const sedna = bodyText("Sedna")
    expect(sedna).toContain("stretched orbit")
    expect(sedna).toContain("The closest point is called perihelion.")
    expect(sedna).toContain("The farthest point is called aphelion.")
    jargonFree(sedna)
  })

  it("teaches a moon around its planet", () => {
    const moon = bodyText("Moon")
    expect(moon).toContain("The Moon orbits Earth")
    expect(moon).toContain("travels with Earth around the Sun")
    expect(moon).toContain("eccentricity")
    expect(moon).toContain("trip around Earth")
    expect(moon).toContain("The farthest point is called apoapsis.")
    expect(moon).toContain("The closest point is called periapsis.")
    expect(moon.toLowerCase()).not.toContain("aphelion")
    expect(moon.toLowerCase()).not.toContain("perihelion")
    jargonFree(moon)
  })

  it("does not give the Sun an orbit lesson", () => {
    const sun = bodyText("Sun")
    expect(sun).toContain("The Sun is what the other worlds orbit")
    expect(sun.toLowerCase()).not.toContain("eccentricity")
    expect(sun.toLowerCase()).not.toContain("orbital period")
    withoutApsisNames(sun)
  })
})
