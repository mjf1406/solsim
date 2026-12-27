import { spokenNumberEnUsFromEnUsDisplay } from "@/lib/reading/spoken-number-en-us"
import { fromAboveDiskSrc } from "@/lib/solar-system/placeholders"
import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import type { SpokenMeasure } from "@/lib/solar-system/systems/system-format"
import { rotationOmegaRadPerSimSec } from "@/lib/solar-system/systems/system-time"
import type {
  CatalogBody,
  SizeBodyKind,
  SolarSystemJson,
} from "@/routes/_app/concepts/size/-data"

/** Civil clock day. Noon to the next noon is split into this many hours. */
export const CLOCK_DAY_HOURS = 24

/**
 * Spins shorter than this stay in hours, minutes, and seconds.
 * Longer spins use Earth days of 24 hours, then hours and minutes.
 */
const ROTATION_DAY_SWITCH_H = 48

export type DayLengthKind = "planet" | "dwarf" | "moon"

export type DayLengthSort = "sun" | "rotation"

export type DayLengthBody = {
  id: string
  name: string
  kind: DayLengthKind
  /** Planet or dwarf planet this moon orbits. Null for planets and dwarf planets. */
  parentName: string | null
  /** Sidereal rotation period in hours. Negative means it spins the other way. */
  rotationPeriodH: number
  /** AU from the Sun. A moon uses its parent's distance. Missing data sorts last. */
  sunDistanceAu: number
  diskSrc: string
}

export type DayLengthKindCount = {
  total: number
  withSpin: number
}

export type DayLengthModel = {
  /** Worlds with a measured spin, in catalog order. */
  bodies: DayLengthBody[]
  counts: Record<DayLengthKind, DayLengthKindCount>
}

export type DayLengthVisibility = {
  planets: boolean
  dwarfs: boolean
  moons: boolean
}

const KIND_VISIBILITY_KEY: Record<DayLengthKind, keyof DayLengthVisibility> = {
  planet: "planets",
  dwarf: "dwarfs",
  moon: "moons",
}

function finiteNumber(value: number | null | undefined): number | null {
  if (value == null || !Number.isFinite(value)) return null
  return value
}

function diskKind(kind: DayLengthKind): SizeBodyKind {
  if (kind === "dwarf") return "dwarf"
  if (kind === "moon") return "moon"
  return "planet"
}

function measuredSpin(body: CatalogBody): number | null {
  const period = body.physical?.rotation_period_h
  if (period == null || !Number.isFinite(period) || period === 0) return null
  return period
}

function countKind(bodies: CatalogBody[]): DayLengthKindCount {
  let withSpin = 0
  for (const body of bodies) {
    if (measuredSpin(body) != null) withSpin += 1
  }
  return { total: bodies.length, withSpin }
}

function pushBodies(
  out: DayLengthBody[],
  bodies: CatalogBody[],
  kind: DayLengthKind,
  hostNames: ReadonlyMap<string, string>,
  sunDistanceById: ReadonlyMap<string, number>
) {
  for (const body of bodies) {
    const rotationPeriodH = measuredSpin(body)
    if (rotationPeriodH == null) continue
    const ownAu = finiteNumber(body.elements?.a_au ?? null)
    const parentAu =
      kind === "moon" ? sunDistanceById.get(body.parent_id ?? "") : undefined
    const sunDistanceAu = parentAu ?? ownAu ?? Number.POSITIVE_INFINITY
    const parentName =
      kind === "moon" ? (hostNames.get(body.parent_id ?? "") ?? null) : null
    out.push({
      id: body.id,
      name: body.name,
      kind,
      parentName,
      rotationPeriodH,
      sunDistanceAu,
      diskSrc: fromAboveDiskSrc(body.name, diskKind(kind)),
    })
  }
}

/** Planets, dwarf planets, and moons that have a measured spin. */
export function buildDayLengthModel(data: SolarSystemJson): DayLengthModel {
  const planets = data.categories.planets ?? []
  const dwarfs = data.categories.dwarf_planets ?? []
  const moons = data.categories.moons ?? []
  const hostNames = new Map<string, string>()
  const sunDistanceById = new Map<string, number>()
  for (const host of [...planets, ...dwarfs]) {
    hostNames.set(host.id, host.name)
    const au = finiteNumber(host.elements?.a_au ?? null)
    if (au != null) sunDistanceById.set(host.id, au)
  }

  const bodies: DayLengthBody[] = []
  pushBodies(bodies, planets, "planet", hostNames, sunDistanceById)
  pushBodies(bodies, dwarfs, "dwarf", hostNames, sunDistanceById)
  pushBodies(bodies, moons, "moon", hostNames, sunDistanceById)

  return {
    bodies,
    counts: {
      planet: countKind(planets),
      dwarf: countKind(dwarfs),
      moon: countKind(moons),
    },
  }
}

/** Closest to the Sun, or shortest rotation. Ties break by name. */
export function sortDayLengthBodies(
  bodies: readonly DayLengthBody[],
  sort: DayLengthSort
): DayLengthBody[] {
  return [...bodies].sort((a, b) => {
    if (sort === "sun") {
      const aMissing = !Number.isFinite(a.sunDistanceAu)
      const bMissing = !Number.isFinite(b.sunDistanceAu)
      if (aMissing !== bMissing) return aMissing ? 1 : -1
      if (!aMissing && a.sunDistanceAu !== b.sunDistanceAu) {
        return a.sunDistanceAu - b.sunDistanceAu
      }
      return a.name.localeCompare(b.name)
    }
    const period = Math.abs(a.rotationPeriodH) - Math.abs(b.rotationPeriodH)
    if (period !== 0) return period
    return a.name.localeCompare(b.name)
  })
}

export function visibleDayLengthBodies(
  model: DayLengthModel,
  visibility: DayLengthVisibility
): DayLengthBody[] {
  return model.bodies.filter(
    (body) => visibility[KIND_VISIBILITY_KEY[body.kind]]
  )
}

/** Earth when the link has no body. Unknown ids fall back to Earth, then the first world. */
export function resolveDayLengthBodyId(
  model: DayLengthModel,
  bodyId: string | undefined
): string | null {
  if (bodyId && model.bodies.some((body) => body.id === bodyId)) return bodyId
  if (model.bodies.some((body) => body.id === EARTH_CATALOG_ID)) {
    return EARTH_CATALOG_ID
  }
  return model.bodies[0]?.id ?? null
}

export function dayLengthKindLabel(body: DayLengthBody): string {
  if (body.kind === "planet") return "Planet"
  if (body.kind === "dwarf") return "Dwarf planet"
  if (body.parentName) return `Moon of ${body.parentName}`
  return "Moon"
}

type RotationPart = {
  value: number
  short: string
  singular: string
  plural: string
}

/** Days, hours, minutes, and seconds for one spin. Drops a zero unit. Uses the absolute period. */
function rotationParts(periodH: number): RotationPart[] | null {
  if (!Number.isFinite(periodH) || periodH === 0) return null
  const absH = Math.abs(periodH)
  let days = 0
  let hours = 0
  let minutes = 0
  let seconds = 0
  if (absH < ROTATION_DAY_SWITCH_H) {
    const totalSeconds = Math.round(absH * 3_600)
    hours = Math.floor(totalSeconds / 3_600)
    minutes = Math.floor((totalSeconds % 3_600) / 60)
    seconds = totalSeconds % 60
  } else {
    const totalMinutes = Math.round(absH * 60)
    const minutesPerDay = CLOCK_DAY_HOURS * 60
    days = Math.floor(totalMinutes / minutesPerDay)
    const minuteOfDay = totalMinutes % minutesPerDay
    hours = Math.floor(minuteOfDay / 60)
    minutes = minuteOfDay % 60
  }
  const parts: RotationPart[] = [
    {
      value: days,
      short: days === 1 ? "day" : "days",
      singular: "day",
      plural: "days",
    },
    { value: hours, short: "hr", singular: "hour", plural: "hours" },
    { value: minutes, short: "min", singular: "minute", plural: "minutes" },
    { value: seconds, short: "sec", singular: "second", plural: "seconds" },
  ]
  return parts.filter((part) => part.value > 0)
}

function joinList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? ""
  if (items.length === 2) return `${items[0]} and ${items[1]}`
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`
}

function capitalizeSentence(value: string): string {
  if (!value) return value
  return value.charAt(0).toUpperCase() + value.slice(1)
}

/** Short label under the name, such as "9 hr 55 min 30 sec" or "243 days 36 min". */
export function formatRotationPeriod(periodH: number): string {
  const parts = rotationParts(periodH)
  if (!parts || parts.length === 0) return "unknown"
  return parts
    .map((part) => `${part.value.toLocaleString("en-US")} ${part.short}`)
    .join(" ")
}

/** Lesson sentence, such as "9 hours, 55 minutes, and 30 seconds". */
export function formatRotationPeriodWords(periodH: number): SpokenMeasure {
  const parts = rotationParts(periodH)
  if (!parts || parts.length === 0) {
    return { display: "an unknown time", spoken: "an unknown time" }
  }
  const display = joinList(
    parts.map(
      (part) =>
        `${part.value.toLocaleString("en-US")} ${part.value === 1 ? part.singular : part.plural}`
    )
  )
  const spoken = joinList(
    parts.map((part) => {
      const words = spokenNumberEnUsFromEnUsDisplay(String(part.value))
      const unit = part.value === 1 ? part.singular : part.plural
      return `${words} ${unit}`
    })
  )
  return { display, spoken: capitalizeSentence(spoken) }
}

/** "23 hours, 56 minutes, and 4 seconds" from a sidereal period in hours. */
export function formatSiderealClock(periodH: number): string {
  return formatRotationPeriodWords(periodH).display
}

/**
 * Turns since the marks were lined up.
 * Positive is one spin direction. Negative spins the other way.
 */
export function spinTurns(
  rotationPeriodH: number,
  simulationTimeSec: number
): number {
  if (!Number.isFinite(simulationTimeSec) || simulationTimeSec === 0) return 0
  const omega = rotationOmegaRadPerSimSec(rotationPeriodH)
  return (omega * simulationTimeSec) / (2 * Math.PI)
}

/** How many times the mark has passed the top. */
export function completedSpins(
  rotationPeriodH: number,
  simulationTimeSec: number
): number {
  const turns = Math.abs(spinTurns(rotationPeriodH, simulationTimeSec))
  if (!Number.isFinite(turns) || turns <= 0) return 0
  return Math.floor(turns + 1e-8)
}
