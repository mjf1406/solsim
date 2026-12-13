import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../../public/data/solar_system_data.json?raw"

import { formatStudentLength } from "@/lib/solar-system/size/size-lesson"
import {
  buildSizePageModel,
  collectDistanceBodies,
  findDistanceBodyDetail,
  type SolarSystemJson,
} from "@/routes/_app/solar-system/distance/-data"

import {
  distanceLesson,
  distanceLessonText,
  type DistanceLesson,
  type DistanceLessonInput,
  type DistanceLessonPiece,
} from "./distance-lesson"

const json = JSON.parse(solarText) as SolarSystemJson
const model = buildSizePageModel(json)

function lessonFor(name: string): DistanceLesson {
  const bodies = collectDistanceBodies(model, json)
  const body = bodies.find((item) => item.row.name === name)
  expect(body, name).toBeTruthy()
  const detail = findDistanceBodyDetail(model, json, body!.canvasId)
  expect(detail, name).not.toBeNull()
  return distanceLesson({
    name: detail!.name,
    kind: detail!.kind,
    parentPlanetName: detail!.parentPlanetName,
    distanceFromSunKm: detail!.distanceFromSunKm,
    semiMajorAxisKm: detail!.semiMajorAxisKm,
    perihelionKm: detail!.perihelionKm,
    aphelionKm: detail!.aphelionKm,
  })
}

function textFor(name: string): string {
  return distanceLessonText(lessonFor(name))
}

function pieceKinds(lesson: DistanceLesson): DistanceLessonPiece["kind"][] {
  return lesson.paragraphs.flat().map((part) => part.kind)
}

describe("distanceLesson", () => {
  it("explains the Sun as the zero point, without the Sun's own orbit", () => {
    const lesson = lessonFor("Sun")
    const text = distanceLessonText(lesson)
    expect(text).toContain("0 kilometers")
    expect(text).toContain("0 AU")
    expect(text).toContain("astronomical unit")
    expect(text).toContain("about 8 minutes and 19 seconds")
    expect(text).toContain("semi-major axis")
    expect(text.toLowerCase()).not.toContain("aphelion")
    expect(text.toLowerCase()).not.toContain("perihelion")
    expect(text).not.toContain("starts with A")
    expect(pieceKinds(lesson)).toContain("keyword")
    expect(pieceKinds(lesson)).toContain("lightTime")
  })

  it("teaches Mercury from its average distance, not its current place", () => {
    const text = textFor("Mercury")
    expect(text).toContain("Mercury is a planet.")
    expect(text).toContain("average distance from the Sun")
    expect(text).toContain("semi-major axis")
    expect(text).toContain(
      "Light from the Sun takes about 3 minutes and 13 seconds to reach Mercury when it is at its average distance from the Sun."
    )
    expect(text).toContain(
      "It is not the time for Mercury's current distance, or for its closest or farthest point."
    )
    expect(text).toContain("The farthest point is called aphelion.")
    expect(text).toContain("The closest point is called perihelion.")
    expect(text).toContain(
      "Remember: Aphelion starts with A, just like Away! Aphelion is the point where an object is farthest from the Sun. Perihelion is the point where it is closest."
    )
  })

  it("keeps a moon's orbit around its planet and skips light-travel time", () => {
    const bodies = collectDistanceBodies(model, json)
    const moon = bodies.find((item) => item.row.name === "Moon")
    expect(moon).toBeTruthy()
    const lesson = lessonFor("Moon")
    const text = distanceLessonText(lesson)
    expect(text).toContain(
      "The Moon orbits Earth. It does not orbit the Sun. Earth does."
    )
    expect(text).toContain(
      "On this page, the Moon is about as far from the Sun as Earth:"
    )
    expect(text).toContain(formatStudentLength(moon!.distanceFromSunKm))
    expect(text).toContain(
      "The Moon's own orbit stays around Earth. Its average distance from Earth is"
    )
    expect(text).toContain(formatStudentLength(moon!.semiMajorAxisKm!))
    expect(moon!.distanceFromSunKm).toBeGreaterThan(moon!.semiMajorAxisKm!)
    expect(text).not.toContain("Light from the Sun")
    expect(text).not.toContain("Light takes")
    expect(text.toLowerCase()).not.toContain("aphelion")
    expect(text.toLowerCase()).not.toContain("perihelion")
    expect(text).toContain("The farthest point is called apoapsis.")
    expect(text).toContain("The closest point is called periapsis.")
    expect(text).toContain("from Earth")
    expect(pieceKinds(lesson)).not.toContain("lightTime")
  })

  it("uses the same orbit lesson for an asteroid", () => {
    const text = textFor("Vesta")
    expect(text).toContain("Vesta is an asteroid.")
    expect(text).toContain("Light from the Sun takes about")
    expect(text).toContain("when it is at its average distance from the Sun")
    expect(text).toContain("aphelion")
    expect(text).toContain("perihelion")
    expect(text).toContain("starts with A, just like Away")
  })

  it("describes a comet's light time in hours", () => {
    const text = textFor("Halley")
    expect(text).toContain("Halley is a comet.")
    expect(text).toContain("aphelion")
    expect(text).toContain("perihelion")
    expect(text).toMatch(/Light from the Sun takes about \d+ hours/)
    expect(text).not.toMatch(/about \d{3,} minutes/)
  })

  it("omits distance paragraphs when orbit numbers are missing", () => {
    const input: DistanceLessonInput = {
      name: "Sedna",
      kind: "asteroid",
      parentPlanetName: null,
      distanceFromSunKm: Number.NaN,
      semiMajorAxisKm: null,
      perihelionKm: null,
      aphelionKm: null,
    }
    const text = distanceLessonText(distanceLesson(input))
    expect(text).toBe("Sedna is an asteroid.")
  })
})
