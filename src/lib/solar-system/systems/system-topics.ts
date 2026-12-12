import { formatStudentLength } from "@/lib/solar-system/size/size-lesson"
import {
  bodyRunningName,
  bodySentenceStartName,
} from "@/lib/solar-system/size/size-lesson"

import { factsForBody, type PlanetaryFactsCatalog } from "./system-facts"
import {
  formatEccentricity,
  formatTimes,
  lessonAngle,
  lessonPeriod,
  lessonSpeed,
} from "./system-format"
import {
  moonById,
  analyzeSystem,
  type AnalyzedMoon,
  type ResonanceChain,
  type SystemScience,
} from "./system-science"
import {
  HOST_LOCAL_ID,
  satelliteLocalId,
  type PlanetarySystemModel,
  type SystemSatellite,
} from "./system-model"

export const TOPIC_IDS = [
  "natural-satellites",
  "regular-irregular",
  "orbital-shapes",
  "orbital-periods",
  "tidal-locking",
  "barycenters",
  "prograde-retrograde",
  "inner-outer",
  "rings-moons",
  "orbital-speed",
] as const

export type TopicId = (typeof TOPIC_IDS)[number]

export function isTopicId(value: string): value is TopicId {
  return (TOPIC_IDS as readonly string[]).includes(value)
}

export type LessonScope = "object" | "system"

export type SystemLessonKeyword =
  | "natural satellite"
  | "artificial satellite"
  | "eccentricity"
  | "orbital period"
  | "resonance"
  | "tidal locking"
  | "barycenter"
  | "prograde"
  | "retrograde"
  | "shepherd moon"
  | "orbital speed"

export type SystemLessonPiece =
  | { kind: "text"; text: string }
  | { kind: "bold"; text: string }
  | { kind: "keyword"; word: SystemLessonKeyword; display: string }
  | { kind: "length"; km: number }
  | { kind: "speed"; kmPerSec: number }
  | { kind: "period"; seconds: number }
  | { kind: "angle"; degrees: number }

export type TopicViewHint = {
  /** Turn on the balance-point orbits when this topic opens. */
  barycenter: boolean
  /** Draw real oval paths when this topic opens. */
  kepler: boolean
}

export type TopicLesson = {
  id: TopicId
  title: string
  scope: LessonScope
  /** Local canvas ids. Includes "host" when the host belongs in the highlight. */
  focusLocalIds: string[]
  /** Body to select and center. */
  primaryLocalId: string
  paragraphs: SystemLessonPiece[][]
  /** Fragment used in the system introduction. No ending period. */
  overviewClause: SystemLessonPiece[]
  overviewRank: number
  /** Higher object lessons are shown first on a moon's card. */
  cardRank: number
  viewHint: TopicViewHint
  /** One sentence for a highlighted body when the full lesson is not on its card. */
  objectNotes: Record<string, string>
}

export type SystemLearning = {
  overview: SystemLessonPiece[][]
  topics: TopicLesson[]
}

const NO_HINT: TopicViewHint = { barycenter: false, kepler: false }
const CLOSE_CRAFT_PERIOD_SEC = 7 * 86_400
/** Host centered, moon at the edge of a 1080px-tall screen. */
const SCREEN_HALF_PX = 540
const SCREEN_HEIGHT_PX = 1080
const NEREID_ID = "802"

function pieces(
  strings: TemplateStringsArray,
  ...slots: Array<
    string | SystemLessonPiece | readonly SystemLessonPiece[] | undefined
  >
): SystemLessonPiece[] {
  const out: SystemLessonPiece[] = []
  for (let index = 0; index < strings.length; index += 1) {
    const chunk = strings[index]
    if (chunk) out.push({ kind: "text", text: chunk })
    const slot = slots[index]
    if (typeof slot === "string") {
      if (slot) out.push({ kind: "text", text: slot })
    } else if (isPieceList(slot)) {
      out.push(...slot)
    } else if (slot) {
      out.push(slot)
    }
  }
  return out
}

function isPieceList(
  value: string | SystemLessonPiece | readonly SystemLessonPiece[] | undefined
): value is readonly SystemLessonPiece[] {
  return Array.isArray(value)
}

function text(value: string): SystemLessonPiece {
  return { kind: "text", text: value }
}

function keyword(
  word: SystemLessonKeyword,
  display?: string
): SystemLessonPiece {
  return { kind: "keyword", word, display: display ?? word }
}

function length(km: number): SystemLessonPiece {
  return { kind: "length", km }
}

function speed(kmPerSec: number): SystemLessonPiece {
  return { kind: "speed", kmPerSec }
}

function period(seconds: number): SystemLessonPiece {
  return { kind: "period", seconds }
}

function angle(degrees: number): SystemLessonPiece {
  return { kind: "angle", degrees }
}

function startName(name: string): string {
  return bodySentenceStartName(name)
}

function runningName(name: string): string {
  return bodyRunningName(name)
}

function isCraftAcronym(name: string): boolean {
  return /^[A-Z0-9]{2,}$/.test(name.trim())
}

function craftStartName(name: string): string {
  return isCraftAcronym(name) ? `The ${name.trim()}` : startName(name)
}

function craftRunningName(name: string): string {
  return isCraftAcronym(name) ? `the ${name.trim()}` : runningName(name)
}

function worldKind(model: PlanetarySystemModel): "dwarf planet" | "planet" {
  return model.hostKind === "dwarf" ? "dwarf planet" : "planet"
}

function byDiameter(moons: readonly AnalyzedMoon[]): AnalyzedMoon[] {
  return [...moons].sort((a, b) => b.diameterKm - a.diameterKm)
}

function largest(moons: readonly AnalyzedMoon[]): AnalyzedMoon | null {
  return byDiameter(moons)[0] ?? null
}

function joinNames(names: readonly string[]): string {
  const running = names.map((name) => runningName(name))
  if (running.length <= 1) return running[0] ?? ""
  if (running.length === 2) return `${running[0]} and ${running[1]}`
  return `${running.slice(0, -1).join(", ")}, and ${running[running.length - 1]}`
}

function hostOrbitingCraft(
  satellites: readonly SystemSatellite[]
): SystemSatellite[] {
  return satellites.filter(
    (satellite) =>
      satellite.category === "artificial" &&
      satellite.periodSec > 0 &&
      satellite.periodSec < CLOSE_CRAFT_PERIOD_SEC &&
      satellite.semiMajorAxisKm > 0
  )
}

function preferredCraft(
  satellites: readonly SystemSatellite[]
): SystemSatellite | null {
  const craft = hostOrbitingCraft(satellites)
  return craft.find((satellite) => satellite.id === "iss") ?? craft[0] ?? null
}

function emptyLesson(
  partial: Omit<TopicLesson, "objectNotes" | "viewHint" | "cardRank"> &
    Partial<Pick<TopicLesson, "objectNotes" | "viewHint" | "cardRank">>
): TopicLesson {
  return {
    objectNotes: {},
    viewHint: NO_HINT,
    cardRank: 0,
    ...partial,
  }
}

function naturalSatelliteLesson(
  model: PlanetarySystemModel,
  science: SystemScience
): TopicLesson | null {
  const moons = science.naturalMoons
  if (moons.length === 0) return null
  const featured = largest(science.usableMoons) ?? largest(moons)
  if (!featured) return null
  const host = model.host.name
  const craft = preferredCraft(science.artificial)

  if (craft) {
    return emptyLesson({
      id: "natural-satellites",
      title: "Natural satellites",
      scope: "system",
      focusLocalIds: [featured.localId, satelliteLocalId(craft)],
      primaryLocalId: featured.localId,
      overviewRank: 58,
      cardRank: 40,
      overviewClause: pieces`how ${runningName(featured.name)} differs from a spacecraft such as ${craftRunningName(craft.name)}`,
      objectNotes: {
        [featured.localId]: `${startName(featured.name)} is a natural satellite of ${host}.`,
        [satelliteLocalId(craft)]:
          `${craftStartName(craft.name)} is an artificial satellite, a machine in orbit around ${host}.`,
      },
      paragraphs: [
        pieces`${startName(featured.name)} is a ${keyword("natural satellite")}: a moon that orbits ${host}, not the Sun. ${craftStartName(craft.name)} is an ${keyword("artificial satellite")}: a machine people put in orbit.`,
        pieces`Both travel around ${host}. ${startName(featured.name)} takes ${period(featured.periodSec)} to go around once. ${craftStartName(craft.name)} takes ${period(craft.periodSec)}.`,
        pieces`Click each highlighted object and compare their sizes and their paths.`,
      ],
    })
  }

  if (moons.length === 1) {
    return emptyLesson({
      id: "natural-satellites",
      title: "Natural satellites",
      scope: "object",
      focusLocalIds: [featured.localId],
      primaryLocalId: featured.localId,
      overviewRank: 35,
      cardRank: 40,
      overviewClause: pieces`how ${runningName(featured.name)} orbits ${host}`,
      paragraphs: [
        pieces`${startName(featured.name)} is a ${keyword("natural satellite")} of ${host}. A moon orbits its ${worldKind(model)}, not the Sun.`,
        pieces`It travels with ${host} around the Sun. Click ${runningName(featured.name)} and notice how far it sits from ${host}.`,
      ],
    })
  }

  const ranked = byDiameter(moons)
  const sample = model.slug === "pluto" ? ranked : ranked.slice(0, 3)
  return emptyLesson({
    id: "natural-satellites",
    title: "Natural satellites",
    scope: "system",
    focusLocalIds: sample.map((moon) => moon.localId),
    primaryLocalId: featured.localId,
    overviewRank: 35,
    overviewClause: pieces`what the moons of ${host} are`,
    objectNotes: Object.fromEntries(
      sample.map((moon) => [
        moon.localId,
        `${startName(moon.name)} is a natural satellite of ${host}.`,
      ])
    ),
    paragraphs: [
      pieces`A ${keyword("natural satellite")} is a moon: a natural object that orbits a planet or dwarf planet. ${host} has ${moons.length.toLocaleString("en-US")} moons on this page.`,
      pieces`${joinNames(sample.map((moon) => moon.name))} orbit ${host}. They travel with ${host} instead of orbiting the Sun on their own.`,
      pieces`Click one of the highlighted moons and see how long its trip around ${host} takes.`,
    ],
  })
}

function regularIrregularLesson(
  model: PlanetarySystemModel,
  science: SystemScience
): TopicLesson | null {
  const regulars = science.usableMoons.filter(
    (moon) => moon.moonClass === "regular"
  )
  const irregulars = science.usableMoons.filter(
    (moon) => moon.moonClass === "irregular"
  )
  const round = largest(regulars)
  const odd = largest(irregulars)
  if (
    !round ||
    !odd ||
    odd.mutualInclinationDeg == null ||
    round.mutualInclinationDeg == null
  ) {
    return null
  }
  const host = model.host.name
  const reason =
    odd.mutualInclinationDeg >= 20 && odd.eccentricity >= 0.1
      ? "tilted and stretched"
      : odd.mutualInclinationDeg >= 20
        ? "tilted"
        : "stretched"
  return emptyLesson({
    id: "regular-irregular",
    title: "Regular and irregular moons",
    scope: "system",
    focusLocalIds: [round.localId, odd.localId],
    primaryLocalId: odd.localId,
    overviewRank: 75,
    overviewClause: pieces`how ${runningName(round.name)} and ${runningName(odd.name)} follow different kinds of orbits`,
    objectNotes: {
      [round.localId]: `${startName(round.name)} is a regular moon. Its path is rounder and closer to the other inner moons. Size is not what makes it regular.`,
      [odd.localId]: `${startName(odd.name)} is an irregular moon because its path is ${reason}. Size is not what makes it irregular.`,
    },
    paragraphs: [
      pieces`Regular and irregular moons are not sorted by size. A regular moon stays near ${host}'s equator on a rounder path. An irregular moon's path is tilted, stretched, or both.`,
      pieces`${startName(round.name)} is regular. Its ${keyword("eccentricity")} is ${formatEccentricity(round.eccentricity)}, and its orbit is ${round.mutualInclinationDeg < 1 ? "almost level with the other inner moons" : "only a little tilted from the other inner moons"}.`,
      pieces`${startName(odd.name)} is irregular because its path is ${reason}. The tilt from the inner moons is about ${angle(odd.mutualInclinationDeg)}, and the eccentricity is ${formatEccentricity(odd.eccentricity)}.`,
      pieces`Find both highlighted moons. The rounder path is the regular one.`,
    ],
  })
}

function orbitalShapeLesson(
  model: PlanetarySystemModel,
  science: SystemScience
): TopicLesson | null {
  const candidates = science.usableMoons.filter(
    (moon) => moon.periapsisKm != null && moon.apoapsisKm != null
  )
  const visible = candidates.filter((moon) => moon.diameterKm >= 30)
  const pool = visible.length > 0 ? visible : candidates
  const oval = [...pool].sort((a, b) => b.eccentricity - a.eccentricity)[0]
  if (
    !oval ||
    oval.eccentricity < 0.04 ||
    oval.periapsisKm == null ||
    oval.apoapsisKm == null
  ) {
    return null
  }
  const round = [...candidates]
    .filter(
      (moon) =>
        moon.id !== oval.id &&
        moon.eccentricity <= Math.min(0.08, oval.eccentricity * 0.5)
    )
    .sort((a, b) => a.eccentricity - b.eccentricity)[0]
  const host = model.host.name
  const shared = {
    id: "orbital-shapes" as const,
    title: "Orbital shapes",
    viewHint: { barycenter: false, kepler: true },
    cardRank: 80,
    overviewRank: oval.eccentricity >= 0.2 ? 70 : 50,
  }
  if (!round) {
    return emptyLesson({
      ...shared,
      scope: "object",
      focusLocalIds: [oval.localId],
      primaryLocalId: oval.localId,
      overviewClause: pieces`how stretched ${runningName(oval.name)}'s path is`,
      paragraphs: [
        pieces`${keyword("eccentricity", "Eccentricity")} describes how round or stretched an orbit is. An eccentricity of 0 is a perfect circle. ${startName(oval.name)} has an eccentricity of ${formatEccentricity(oval.eccentricity)}.`,
        pieces`That oval changes the distance from ${host}, from about ${length(oval.periapsisKm)} at the closest point to about ${length(oval.apoapsisKm)} at the farthest.`,
        pieces`The path is drawn as a real oval. Look for where ${runningName(oval.name)} comes closest to ${host}.`,
      ],
    })
  }
  return emptyLesson({
    ...shared,
    scope: "system",
    focusLocalIds: [round.localId, oval.localId],
    primaryLocalId: oval.localId,
    overviewClause: pieces`how round ${runningName(round.name)}'s path is next to ${runningName(oval.name)}'s oval`,
    objectNotes: {
      [round.localId]: `${startName(round.name)} has a nearly circular orbit. An eccentricity of ${formatEccentricity(round.eccentricity)} is close to a perfect circle.`,
      [oval.localId]: `${startName(oval.name)} has a stretched orbit. An eccentricity of ${formatEccentricity(oval.eccentricity)} means the distance from ${host} changes.`,
    },
    paragraphs: [
      pieces`${keyword("eccentricity", "Eccentricity")} describes how round or stretched an orbit is. An eccentricity of 0 is a perfect circle.`,
      pieces`${startName(round.name)} is close to a circle, with an eccentricity of ${formatEccentricity(round.eccentricity)}. ${startName(oval.name)} has an eccentricity of ${formatEccentricity(oval.eccentricity)}. It comes as close as ${length(oval.periapsisKm)} and swings out to ${length(oval.apoapsisKm)}.`,
      pieces`The paths are drawn as real ovals. Look for where ${runningName(oval.name)} comes closest to ${host}.`,
    ],
  })
}

function periodListSentence(
  moons: readonly AnalyzedMoon[]
): SystemLessonPiece[] {
  const first = moons[0]
  if (!first) return []
  if (moons.length === 1) {
    return pieces`${startName(first.name)} orbits in ${period(first.periodSec)}.`
  }
  const out: SystemLessonPiece[] = [
    text(`${startName(first.name)} orbits in `),
    period(first.periodSec),
  ]
  moons.slice(1).forEach((moon, index) => {
    const last = index === moons.length - 2
    out.push(
      text(
        last
          ? `, and ${runningName(moon.name)} in `
          : `, ${runningName(moon.name)} in `
      ),
      period(moon.periodSec)
    )
  })
  out.push(text("."))
  return out
}

function ratioSentence(
  chain: ResonanceChain,
  members: readonly AnalyzedMoon[]
): SystemLessonPiece[] {
  const multiples = chain.label.split(":").map((part) => Number(part))
  const first = members[0]
  const last = members[members.length - 1]
  const firstMultiple = multiples[0]
  const lastMultiple = multiples[multiples.length - 1]
  if (!first || !last || firstMultiple == null || lastMultiple == null)
    return []
  if (firstMultiple === 1) {
    return pieces` While ${runningName(last.name)} orbits once, ${runningName(first.name)} orbits about ${String(lastMultiple)} times.`
  }
  return pieces` In the same stretch of time, ${runningName(first.name)} completes about ${String(firstMultiple)} orbits and ${runningName(last.name)} completes about ${String(lastMultiple)}.`
}

function orbitalPeriodLesson(
  model: PlanetarySystemModel,
  science: SystemScience
): TopicLesson | null {
  const listed = science.usableMoons.filter((moon) => moon.periodListed)
  if (listed.length < 2) return null
  const host = model.host.name
  const chains = science.resonances
    .map((chain) => ({
      chain,
      members: chain.memberIds
        .map((id) => moonById(science, id))
        .filter((moon): moon is AnalyzedMoon => moon != null),
    }))
    .filter((row) => row.members.length >= 2)
    .slice(0, 3)

  if (chains.length > 0) {
    const focus = chains.flatMap((row) => row.members)
    const lead = chains[0]
    if (!lead) return null
    const notes: Record<string, string> = {}
    for (const row of chains) {
      for (const moon of row.members) {
        notes[moon.localId] =
          `${startName(moon.name)} is part of a ${row.chain.label} orbital resonance around ${host}.`
      }
    }
    return emptyLesson({
      id: "orbital-periods",
      title: "Orbital periods and resonance",
      scope: "system",
      focusLocalIds: focus.map((moon) => moon.localId),
      primaryLocalId: lead.members[0]?.localId ?? focus[0]!.localId,
      overviewRank: 90,
      overviewClause: pieces`the repeating orbital times of ${joinNames(lead.members.map((moon) => moon.name))}`,
      objectNotes: notes,
      paragraphs: [
        pieces`An ${keyword("orbital period")} is the time one full trip around ${host} takes.`,
        ...chains.map((row, index) => {
          const sentence: SystemLessonPiece[] = [
            ...periodListSentence(row.members),
            text(` Those times stay near ${row.chain.label}.`),
          ]
          if (index === 0) {
            sentence.push(
              text(" That repeating pattern is an orbital "),
              keyword("resonance"),
              text(".")
            )
          }
          sentence.push(...ratioSentence(row.chain, row.members))
          return sentence
        }),
        pieces`Press play and watch the highlighted moons. Notice how often they line up.`,
      ],
    })
  }

  const ordered = [...listed].sort((a, b) => a.periodSec - b.periodSec)
  const short = ordered[0]
  const long = ordered[ordered.length - 1]
  if (!short || !long || long.periodSec / short.periodSec < 1.5) return null
  return emptyLesson({
    id: "orbital-periods",
    title: "Orbital periods",
    scope: "system",
    focusLocalIds: [short.localId, long.localId],
    primaryLocalId: short.localId,
    overviewRank: 40,
    overviewClause: pieces`how ${runningName(short.name)} and ${runningName(long.name)} take different amounts of time to orbit`,
    objectNotes: {
      [short.localId]: `${startName(short.name)} has one of the shortest orbits here.`,
      [long.localId]: `${startName(long.name)} takes much longer to orbit ${host}.`,
    },
    paragraphs: [
      pieces`An ${keyword("orbital period")} is the time one full trip around ${host} takes. ${startName(short.name)} finishes in ${period(short.periodSec)}. ${startName(long.name)} takes ${period(long.periodSec)}.`,
      pieces`A longer path usually takes more time. These two trips do not share a simple repeating pattern.`,
      pieces`Watch the highlighted moons and notice which trip around ${host} takes longer.`,
    ],
  })
}

function tidalLesson(
  model: PlanetarySystemModel,
  science: SystemScience
): TopicLesson | null {
  const locked = science.usableMoons.filter((moon) => moon.tidalLocked)
  const lead = largest(locked)
  if (!lead) return null
  const host = model.host.name
  const unlocked = byDiameter(
    science.usableMoons.filter(
      (moon) => !moon.tidalLocked && moon.rotationPeriodH != null
    )
  )[0]

  if (science.hostMutuallyLocked) {
    return emptyLesson({
      id: "tidal-locking",
      title: "Tidal locking",
      scope: "system",
      focusLocalIds: [HOST_LOCAL_ID, lead.localId],
      primaryLocalId: lead.localId,
      overviewRank: 86,
      overviewClause: pieces`why ${host} and ${runningName(lead.name)} keep the same face toward each other`,
      objectNotes: {
        [HOST_LOCAL_ID]: `${host} spins once in the same time ${runningName(lead.name)} takes to orbit.`,
        [lead.localId]: `${startName(lead.name)} keeps the same face toward ${host}, and ${host} does the same back.`,
      },
      paragraphs: [
        pieces`${keyword("tidal locking", "Tidal locking")} means a spin takes the same time as an orbit, so the same side keeps facing its partner.`,
        pieces`${host} and ${runningName(lead.name)} are locked to each other. ${host} spins once in about the same time ${runningName(lead.name)} takes to orbit, and ${runningName(lead.name)} spins once in that same time.`,
        pieces`Each one has a small pointer line aimed at the other. Press play with rotation on and watch them keep the same face toward each other.`,
      ],
    })
  }

  if (unlocked) {
    return emptyLesson({
      id: "tidal-locking",
      title: "Tidal locking",
      scope: "system",
      focusLocalIds: [lead.localId, unlocked.localId],
      primaryLocalId: lead.localId,
      overviewRank: 60,
      overviewClause: pieces`why ${runningName(lead.name)} keeps one face toward ${host}`,
      objectNotes: {
        [lead.localId]: `${startName(lead.name)} is tidally locked, so the same side faces ${host}.`,
        [unlocked.localId]: `${startName(unlocked.name)} spins at a different rate from its orbit, so it is not tidally locked.`,
      },
      paragraphs: [
        pieces`${keyword("tidal locking", "Tidal locking")} means one spin takes as long as one orbit. The same side keeps facing ${host}.`,
        pieces`${startName(lead.name)} is tidally locked to ${host}. ${startName(unlocked.name)} is not. Its spin does not match its orbit, so different sides face ${host}.`,
        pieces`A locked moon draws a small pointer line toward ${host}. Look for it on ${runningName(lead.name)}.`,
      ],
    })
  }

  const extras = byDiameter(locked.filter((moon) => moon.id !== lead.id)).slice(
    0,
    2
  )
  return emptyLesson({
    id: "tidal-locking",
    title: "Tidal locking",
    scope: "object",
    focusLocalIds: [lead.localId, ...extras.map((moon) => moon.localId)],
    primaryLocalId: lead.localId,
    overviewRank: 55,
    cardRank: 100,
    overviewClause: pieces`why ${runningName(lead.name)} always shows ${host} the same side`,
    objectNotes: Object.fromEntries(
      extras.map((moon) => [
        moon.localId,
        `${startName(moon.name)} is tidally locked too. The same side faces ${host}.`,
      ])
    ),
    paragraphs: [
      pieces`${startName(lead.name)} is tidally locked. ${keyword("tidal locking", "Tidal locking")} means one spin takes as long as one orbit, so the same side always faces ${host}.`,
      extras.length > 0
        ? pieces`${joinNames(extras.map((moon) => moon.name))} ${extras.length === 1 ? "does" : "do"} this too.`
        : pieces`The small pointer line on ${runningName(lead.name)} points at ${host}.`,
      pieces`Press play with rotation on and watch the pointer line. That is why ${runningName(lead.name)} keeps the same face toward ${host}.`,
    ],
  })
}

function barycenterLesson(
  model: PlanetarySystemModel,
  science: SystemScience
): TopicLesson | null {
  const offset = model.barycenter.offsetKm
  const fraction = model.barycenter.fractionOfHostRadius
  const primary = moonById(science, model.barycenter.primaryMoonId)
  if (offset == null || fraction == null || !primary) return null
  const host = model.host.name
  const outside = model.barycenter.isOutsideHost
  const share =
    fraction * 100 < 0.1
      ? "only a tiny fraction of its radius"
      : `about ${fraction * 100 >= 10 ? Math.round(fraction * 100).toLocaleString("en-US") : (fraction * 100).toFixed(1)}% of its radius`
  const source =
    model.barycenter.source === "calculated"
      ? pieces`That distance is calculated from their masses and the gap between them.`
      : pieces`That distance is a measured balance point for ${host}.`
  return emptyLesson({
    id: "barycenters",
    title: "Barycenters",
    scope: "system",
    focusLocalIds: [HOST_LOCAL_ID, primary.localId],
    primaryLocalId: HOST_LOCAL_ID,
    overviewRank: outside ? 100 : 25,
    viewHint: { barycenter: true, kepler: false },
    overviewClause: outside
      ? pieces`why ${host} and ${runningName(primary.name)} orbit a point outside ${host}`
      : pieces`the balance point ${host} shares with ${runningName(primary.name)}`,
    objectNotes: {
      [HOST_LOCAL_ID]: outside
        ? `${host} orbits a balance point that sits outside itself.`
        : `${host} wobbles around a balance point inside itself.`,
      [primary.localId]: `${startName(primary.name)} and ${host} orbit their shared balance point on opposite sides.`,
    },
    paragraphs: [
      pieces`A ${keyword("barycenter")} is the balance point, the center of mass. ${host} and ${runningName(primary.name)} both orbit that point, on opposite sides.`,
      pieces`The balance point is ${length(offset)} from the center of ${host}. That is ${share}, so it sits ${outside ? `outside ${host}` : `inside ${host}`}.`,
      source,
      outside
        ? pieces`Barycenter orbits are on. Watch ${host} and ${runningName(primary.name)} swing on opposite sides of the crosshair. That is why ${host} moves around a point outside itself.`
        : fraction < 0.01
          ? pieces`Barycenter orbits are on. The wobble is tiny because ${runningName(primary.name)} is very light compared with ${host}.`
          : pieces`Barycenter orbits are on. Watch ${host} wobble. The wobble stays inside ${host} because ${runningName(primary.name)} is much lighter.`,
    ],
  })
}

function directionLesson(
  model: PlanetarySystemModel,
  science: SystemScience
): TopicLesson | null {
  if (!science.canClassifyDirection || model.host.obliquityDeg == null)
    return null
  const prograde = largest(
    science.usableMoons.filter((moon) => moon.direction === "prograde")
  )
  const retrograde = largest(
    science.usableMoons.filter((moon) => moon.direction === "retrograde")
  )
  if (!prograde || !retrograde || retrograde.mutualInclinationDeg == null)
    return null
  const host = model.host.name
  return emptyLesson({
    id: "prograde-retrograde",
    title: "Prograde and retrograde motion",
    scope: "system",
    focusLocalIds: [prograde.localId, retrograde.localId],
    primaryLocalId: retrograde.localId,
    overviewRank: 88,
    overviewClause: pieces`backward orbits such as ${runningName(retrograde.name)}'s`,
    objectNotes: {
      [prograde.localId]: `${startName(prograde.name)} is prograde. It orbits in the same direction ${host} spins.`,
      [retrograde.localId]: `${startName(retrograde.name)} is retrograde. It orbits opposite ${host}'s spin.`,
    },
    paragraphs: [
      pieces`${keyword("prograde", "Prograde")} means a moon orbits in the same direction ${host} spins. ${keyword("retrograde", "Retrograde")} means it orbits the other way.`,
      pieces`${host}'s equator is tilted ${angle(model.host.obliquityDeg)} from the plane of Earth's orbit, and the inner moons follow that equator. A moon tilted past 90 degrees from those inner moons goes backward.`,
      pieces`${startName(prograde.name)} is prograde. ${startName(retrograde.name)} is retrograde, and its orbit is tilted about ${angle(retrograde.mutualInclinationDeg)} from the inner moons.`,
      pieces`Look for ${runningName(retrograde.name)}. That highlighted path is the backward one.`,
    ],
  })
}

function innerOuterLesson(
  model: PlanetarySystemModel,
  science: SystemScience
): TopicLesson | null {
  const ordered = [...science.usableMoons].sort(
    (a, b) => a.semiMajorAxisKm - b.semiMajorAxisKm
  )
  const inner = ordered[0]
  const roomy = ordered.filter((moon) => moon.diameterKm >= 10)
  const outer = roomy[roomy.length - 1] ?? ordered[ordered.length - 1]
  if (!inner || !outer || inner.id === outer.id) return null
  if (outer.semiMajorAxisKm / inner.semiMajorAxisKm < 1.8) return null
  const host = model.host.name
  const times = formatTimes(outer.semiMajorAxisKm / inner.semiMajorAxisKm)
  const paragraphs: SystemLessonPiece[][] = [
    pieces`Inner moons stay close to ${host}. Outer moons travel much farther out.`,
    pieces`${startName(inner.name)} orbits about ${length(inner.semiMajorAxisKm)} from the center of ${host}. ${startName(outer.name)} orbits about ${length(outer.semiMajorAxisKm)}, about ${times} times farther.`,
  ]
  if (inner.periodListed && outer.periodListed) {
    paragraphs.push(
      pieces`${startName(inner.name)} takes ${period(inner.periodSec)}, while ${runningName(outer.name)} takes ${period(outer.periodSec)}. Farther out usually means a longer trip.`
    )
  }
  paragraphs.push(
    pieces`Zoom out until ${runningName(outer.name)} fits on the canvas. The other highlighted moon stays much closer to ${host}.`
  )
  return emptyLesson({
    id: "inner-outer",
    title: "Inner and outer moons",
    scope: "system",
    focusLocalIds: [inner.localId, outer.localId],
    primaryLocalId: outer.localId,
    overviewRank: 45,
    overviewClause: pieces`how close ${runningName(inner.name)} is compared with ${runningName(outer.name)}`,
    objectNotes: {
      [inner.localId]: `${startName(inner.name)} is one of the inner moons. It stays closer to ${host}.`,
      [outer.localId]: `${startName(outer.name)} is one of the outer moons. It orbits much farther from ${host}.`,
    },
    paragraphs,
  })
}

function ringsLesson(
  model: PlanetarySystemModel,
  science: SystemScience
): TopicLesson | null {
  const ring = science.rings[0]
  if (!ring) return null
  const host = model.host.name
  const shepherds = ring.shepherdMoonIds
    .map((id) => moonById(science, id))
    .filter((moon): moon is AnalyzedMoon => moon != null)
  const notes: Record<string, string> = {
    [HOST_LOCAL_ID]: `${host}'s ${ring.name} is a ring around the planet.`,
  }
  for (const moon of shepherds) {
    notes[moon.localId] =
      `${startName(moon.name)} orbits near the ${ring.name} and can act as a shepherd moon.`
  }
  const paragraphs: SystemLessonPiece[][] = [
    pieces`${host} has a ring called the ${ring.name}. It stretches from about ${length(ring.innerRadiusKm)} to about ${length(ring.outerRadiusKm)} from the center of ${host}.`,
  ]
  if (science.rings.length > 1) {
    paragraphs.push(
      pieces`${host} has ${String(science.rings.length)} rings. This lesson follows the ${ring.name}.`
    )
  }
  if (shepherds.length === 1) {
    paragraphs.push(
      pieces`${joinNames(shepherds.map((moon) => moon.name))} is a ${keyword("shepherd moon")}. A shepherd moon orbits near a ring, and its gravity helps hold the ring's edge in place.`
    )
  } else if (shepherds.length > 1) {
    paragraphs.push(
      pieces`${joinNames(shepherds.map((moon) => moon.name))} are ${keyword("shepherd moon", "shepherd moons")}. A shepherd moon orbits near a ring, and its gravity helps hold the ring's edge in place.`
    )
  } else if (ring.description) {
    paragraphs.push([text(ring.description)])
  }
  paragraphs.push(
    shepherds.length === 0
      ? pieces`Look near ${host} for the ring.`
      : shepherds.length === 1
        ? pieces`Look near ${host} for the ring, then find the highlighted moon.`
        : pieces`Look near ${host} for the ring, then find the highlighted moons.`
  )
  return emptyLesson({
    id: "rings-moons",
    title: "Rings and moons",
    scope: "system",
    focusLocalIds: [HOST_LOCAL_ID, ...shepherds.map((moon) => moon.localId)],
    primaryLocalId: shepherds[0]?.localId ?? HOST_LOCAL_ID,
    overviewRank: 80,
    overviewClause: pieces`how the ${ring.name} relates to nearby moons`,
    objectNotes: notes,
    paragraphs,
  })
}

function diskPxAtScreenEdge(diameterKm: number, axisKm: number): number | null {
  if (!(diameterKm > 0) || !(axisKm > 0)) return null
  return (diameterKm / axisKm) * SCREEN_HALF_PX
}

/** Real disk is at least 1px, and the host disk still fits on a 1080p screen. */
function moonVisibleWithHost(
  moon: AnalyzedMoon,
  hostDiameterKm: number
): boolean {
  const moonPx = diskPxAtScreenEdge(moon.diameterKm, moon.semiMajorAxisKm)
  const hostPx = diskPxAtScreenEdge(hostDiameterKm, moon.semiMajorAxisKm)
  if (moonPx == null || hostPx == null) return false
  return moonPx >= 1 && hostPx >= 1 && hostPx < SCREEN_HEIGHT_PX
}

function nereidForSpeedLesson(science: SystemScience): AnalyzedMoon | null {
  const nereid = science.naturalMoons.find((moon) => moon.id === NEREID_ID)
  if (
    !nereid ||
    nereid.periSpeedKmS == null ||
    nereid.apoSpeedKmS == null ||
    nereid.periapsisKm == null ||
    nereid.apoapsisKm == null
  ) {
    return null
  }
  return nereid
}

function orbitalSpeedLesson(
  model: PlanetarySystemModel,
  science: SystemScience
): TopicLesson | null {
  const visible = science.usableMoons.filter(
    (moon) =>
      moon.circularSpeedKmS != null &&
      moonVisibleWithHost(moon, model.host.diameterKm)
  )
  const ordered = [...visible].sort(
    (a, b) => a.semiMajorAxisKm - b.semiMajorAxisKm
  )
  const inner = ordered[0]
  const outer = ordered[ordered.length - 1]
  const innerSpeed = inner?.circularSpeedKmS
  const outerSpeed = outer?.circularSpeedKmS
  if (
    !inner ||
    !outer ||
    inner.id === outer.id ||
    innerSpeed == null ||
    outerSpeed == null ||
    !(innerSpeed > outerSpeed)
  ) {
    return null
  }

  const nereid = model.slug === "neptune" ? nereidForSpeedLesson(science) : null
  const focus = [inner, outer]
  if (nereid && !focus.some((moon) => moon.id === nereid.id)) {
    focus.push(nereid)
  }
  const host = model.host.name
  const notes: Record<string, string> = {
    [inner.localId]: `${startName(inner.name)} has the smaller orbit, so it moves faster.`,
    [outer.localId]: `${startName(outer.name)} has the larger orbit, so it moves more slowly.`,
  }
  const paragraphs: SystemLessonPiece[][] = [
    pieces`${keyword("orbital speed", "Orbital speed")} is how fast a moon moves along its path. A moon on a larger orbit moves more slowly than a moon on a smaller orbit.`,
    pieces`${startName(inner.name)} orbits about ${length(inner.semiMajorAxisKm)} from ${host} and moves about ${speed(innerSpeed)}. ${startName(outer.name)} orbits about ${length(outer.semiMajorAxisKm)} and moves about ${speed(outerSpeed)}.`,
  ]
  if (
    nereid &&
    nereid.periSpeedKmS != null &&
    nereid.apoSpeedKmS != null &&
    nereid.periapsisKm != null &&
    nereid.apoapsisKm != null
  ) {
    notes[nereid.localId] =
      `${startName(nereid.name)} moves faster on the close side of its oval than on the far side.`
    paragraphs.push(
      pieces`${startName(nereid.name)} follows a long oval, with an eccentricity of ${formatEccentricity(nereid.eccentricity)}. At its closest, about ${length(nereid.periapsisKm)}, it moves about ${speed(nereid.periSpeedKmS)}. At its farthest, about ${length(nereid.apoapsisKm)}, it moves about ${speed(nereid.apoSpeedKmS)}.`,
      pieces`On that oval, ${runningName(nereid.name)} speeds up on the close side and slows down on the far side. The paths are drawn as real ovals, so press play and watch it speed up as it swings inward.`
    )
  } else {
    paragraphs.push(
      pieces`A closer moon feels a stronger pull, so it has to move faster to stay in orbit. Press play and watch the inner highlighted moon pull ahead.`
    )
  }

  return emptyLesson({
    id: "orbital-speed",
    title: "Orbital speed",
    scope: "system",
    focusLocalIds: focus.map((moon) => moon.localId),
    primaryLocalId: nereid?.localId ?? inner.localId,
    overviewRank: 65,
    cardRank: 70,
    viewHint: { barycenter: false, kepler: nereid != null },
    overviewClause: pieces`how ${runningName(inner.name)} moves faster than ${runningName(outer.name)}`,
    objectNotes: notes,
    paragraphs,
  })
}

function buildTopics(
  model: PlanetarySystemModel,
  science: SystemScience
): TopicLesson[] {
  return [
    naturalSatelliteLesson(model, science),
    regularIrregularLesson(model, science),
    orbitalShapeLesson(model, science),
    orbitalPeriodLesson(model, science),
    tidalLesson(model, science),
    barycenterLesson(model, science),
    directionLesson(model, science),
    innerOuterLesson(model, science),
    ringsLesson(model, science),
    orbitalSpeedLesson(model, science),
  ].filter((lesson): lesson is TopicLesson => lesson != null)
}

function clauseTextHasComma(clause: readonly SystemLessonPiece[]): boolean {
  return clause.some(
    (piece) => piece.kind === "text" && piece.text.includes(",")
  )
}

function clauseParagraph(clauses: SystemLessonPiece[][]): SystemLessonPiece[] {
  const first = clauses[0]
  if (!first) return []
  if (clauses.length === 1) {
    return pieces`Here you can explore ${first}.`
  }
  const rest = clauses.slice(1)
  if (rest.some(clauseTextHasComma)) {
    const out: SystemLessonPiece[] = pieces`Here you can explore ${first}.`
    rest.forEach((clause, index) => {
      const lead =
        index === rest.length - 1
          ? " You can also explore "
          : " You can explore "
      out.push(text(lead), ...clause, text("."))
    })
    return out
  }
  if (rest.length === 1) {
    const second = rest[0] ?? []
    return pieces`Here you can explore ${first}. You can also explore ${second}.`
  }
  const middle = rest[0] ?? []
  const last = rest[rest.length - 1] ?? []
  return pieces`Here you can explore ${first}. You can also explore ${middle}, and ${last}.`
}

function buildOverview(
  model: PlanetarySystemModel,
  topics: readonly TopicLesson[],
  facts: PlanetaryFactsCatalog
): SystemLessonPiece[][] {
  const host = model.host.name
  const fact = factsForBody(facts, model.host.catalogId)[0]
  const opening = fact
    ? [text(fact)]
    : [
        text(
          `${startName(host)} is the ${model.hostKind === "dwarf" ? "dwarf planet" : "planet"} at the center of this view.`
        ),
      ]
  if (topics.length === 0) {
    const knownMoons = facts.systems.find(
      (system) => system.id === model.host.catalogId
    )?.moons
    if (knownMoons && knownMoons.length > 0 && model.satellites.length === 0) {
      const count = knownMoons.length.toLocaleString("en-US")
      const one = knownMoons.length === 1
      return [
        opening,
        pieces`${host} has ${count} known ${one ? "moon" : "moons"}, but ${one ? "its orbit is" : "their orbits are"} not included in this view, so this page is about the ${worldKind(model)} itself. Click ${host} to see its size and spin.`,
      ]
    }
    return [
      opening,
      pieces`No moons travel with ${host}, so this page is about the ${worldKind(model)} itself. Click ${host} to see its size and spin.`,
    ]
  }
  const clauses = [...topics]
    .sort((a, b) => b.overviewRank - a.overviewRank)
    .slice(0, 3)
    .map((topic) => topic.overviewClause)
  return [
    opening,
    clauseParagraph(clauses),
    pieces`Click a moon to look closer, or open Explore topics and pick a topic to explore.`,
  ]
}

export function evaluateSystemLearning(
  model: PlanetarySystemModel,
  facts: PlanetaryFactsCatalog
): SystemLearning {
  const science = analyzeSystem(model)
  const topics = buildTopics(model, science)
  return {
    overview: buildOverview(model, topics, facts),
    topics,
  }
}

export function topicById(
  learning: SystemLearning,
  topicId: TopicId | null
): TopicLesson | null {
  if (!topicId) return null
  return learning.topics.find((topic) => topic.id === topicId) ?? null
}

/** Object-scope lessons that belong on this body's card, most useful first. */
export function objectLessonsFor(
  learning: SystemLearning,
  localId: string
): TopicLesson[] {
  return learning.topics
    .filter(
      (topic) => topic.scope === "object" && topic.primaryLocalId === localId
    )
    .sort((a, b) => b.cardRank - a.cardRank)
}

/** Topics that highlight this body, for jump links. */
export function relatedTopicsFor(
  learning: SystemLearning,
  localId: string
): TopicLesson[] {
  return learning.topics.filter((topic) =>
    topic.focusLocalIds.includes(localId)
  )
}

function piecePlainText(piece: SystemLessonPiece): string {
  switch (piece.kind) {
    case "text":
    case "bold":
      return piece.text
    case "keyword":
      return piece.display
    case "length":
      return formatStudentLength(piece.km)
    case "speed":
      return lessonSpeed(piece.kmPerSec).display
    case "period":
      return lessonPeriod(piece.seconds).display
    case "angle":
      return lessonAngle(piece.degrees).display
  }
}

/** Joined lesson text, for tests. Lengths use kilometers. */
export function systemLessonPlainText(
  paragraphs: SystemLessonPiece[][]
): string {
  return paragraphs
    .map((paragraph) => paragraph.map(piecePlainText).join(""))
    .join(" ")
}
