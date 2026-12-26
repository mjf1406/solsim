import {
  formatEccentricity,
  lessonPeriod,
} from "@/lib/solar-system/systems/system-format"
import type { SolarSystemJson } from "@/routes/_app/solar-system/size/-data"

export const VENUS_CATALOG_ID = "299"
export const SEDNA_CATALOG_ID = "90377"

export type OrbitLessonBody = {
  id: string
  name: string
  eccentricity: number
  periodDays: number
  perihelionAu: number
  aphelionAu: number
}

function catalogBody(
  json: SolarSystemJson,
  id: string
): OrbitLessonBody | null {
  const pools = [
    ...(json.categories.planets ?? []),
    ...(json.categories.dwarf_planets ?? []),
  ]
  const body = pools.find((item) => item.id === id)
  const e = body?.elements?.e
  const periodDays = body?.elements?.period_days
  const peri = body?.elements?.q_au
  const apo = body?.elements?.apoapsis_au
  if (
    !body ||
    e == null ||
    !Number.isFinite(e) ||
    periodDays == null ||
    !Number.isFinite(periodDays) ||
    peri == null ||
    !Number.isFinite(peri) ||
    apo == null ||
    !Number.isFinite(apo)
  ) {
    return null
  }
  return {
    id: body.id,
    name: body.name,
    eccentricity: e,
    periodDays,
    perihelionAu: peri,
    aphelionAu: apo,
  }
}

export function venusOrbitLessonBody(
  json: SolarSystemJson
): OrbitLessonBody | null {
  return catalogBody(json, VENUS_CATALOG_ID)
}

export function sednaOrbitLessonBody(
  json: SolarSystemJson
): OrbitLessonBody | null {
  return catalogBody(json, SEDNA_CATALOG_ID)
}

export function orbitPeriodDisplay(periodDays: number): string {
  return lessonPeriod(periodDays * 86_400).display
}

function yearLengthText(periodDays: number): string {
  return orbitPeriodDisplay(periodDays)
}

function auText(au: number): string {
  if (au >= 100) return `${Math.round(au).toLocaleString("en-US")} AU`
  if (au >= 10) return `${au.toFixed(1)} AU`
  return `${au.toFixed(2)} AU`
}

/** Empty-selection lesson: Venus is nearly circular, Sedna is stretched. */
export function eccentricityComparisonParagraphs(
  json: SolarSystemJson
): string[] {
  const venus = venusOrbitLessonBody(json)
  const sedna = sednaOrbitLessonBody(json)
  if (!venus || !sedna) {
    return [
      "Eccentricity tells how round or stretched an orbit is. Zero is a perfect circle.",
    ]
  }
  return [
    "Eccentricity tells how round or stretched an orbit is. Zero is a perfect circle. A larger number means a longer oval, and the distance from the Sun changes more during one trip.",
    `${venus.name} has an eccentricity of ${formatEccentricity(venus.eccentricity)}. That path is almost a circle. ${venus.name} stays about ${auText(venus.perihelionAu)} to ${auText(venus.aphelionAu)} from the Sun.`,
    `${sedna.name} has an eccentricity of ${formatEccentricity(sedna.eccentricity)}. That path is a long oval. ${sedna.name} comes in to about ${auText(sedna.perihelionAu)} and swings out to about ${auText(sedna.aphelionAu)}.`,
    `A year is one trip around the Sun. ${venus.name} finishes a year in ${yearLengthText(venus.periodDays)}. ${sedna.name} needs ${yearLengthText(sedna.periodDays)}. Farther orbits take longer.`,
  ]
}

export function orbitPeriodSentence(
  bodyName: string,
  periodDays: number | null
): string | null {
  if (periodDays == null || !Number.isFinite(periodDays) || !(periodDays > 0)) {
    return null
  }
  return `${bodyName} takes ${yearLengthText(periodDays)} to go around the Sun. That is this world's year.`
}
