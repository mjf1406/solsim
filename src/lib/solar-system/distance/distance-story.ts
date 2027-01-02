import { worldKmToScreenX } from "@/lib/solar-system/distance/distance-camera"
import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"
import type { LightSpeedMultiplier } from "@/lib/solar-system/distance/light-speed"

/** 1 shows first when notes would overlap. 3 only shows when you are zoomed in. */
export type DistanceStoryPriority = 1 | 2 | 3

export type DistanceStoryBeat = {
  id: string
  au: number
  km: number
  text: string
  priority: DistanceStoryPriority
  /**
   * Exact light multiples (1, 2, 4, …) this note shows at.
   * Null means it always shows, including when travel is off.
   * An empty list never shows.
   */
  lightSpeeds: readonly LightSpeedMultiplier[] | null
}

export const STORY_NOTE_MAX_WIDTH_PX = 280
export const STORY_NOTE_MIN_WIDTH_PX = 96
export const STORY_NOTE_GAP_PX = 28
export const STORY_NOTE_FONT = "500 14px ui-sans-serif, system-ui, sans-serif"

type StoryBeatSeed = {
  id: string
  au: number
  priority: DistanceStoryPriority
  text: string
  /** Omit or null to always show. Example: `[8, 16]` shows only at those multiples. */
  lightSpeeds?: readonly LightSpeedMultiplier[] | null
}

/**
 * Short notes parked in the gaps, not on the planets.
 * Distances are AU from the Sun. Outer gaps, Eris to the Oort Cloud,
 * and the cloud itself get the most lines.
 */
const STORY_BEAT_SEEDS: readonly StoryBeatSeed[] = [
  {
    id: "story:left-the-sun",
    au: 0.18,
    priority: 1,
    text: "You just left the Sun. It still looks huge. That will not last long.",
  },
  {
    id: "story:mercury-venus",
    au: 0.55,
    priority: 2,
    text: "Mercury is behind you. Venus is ahead. This gap is still a short hop.",
  },
  {
    id: "story:venus-earth",
    au: 0.86,
    priority: 2,
    text: "Earth is the blue dot. If you live there, that tiny place is home.",
  },
  {
    id: "story:earth-mars",
    au: 1.26,
    priority: 2,
    text: "Mars is the last rocky planet. After this, the gaps between planets get huge.",
  },
  {
    id: "story:past-the-belt",
    au: 4.1,
    priority: 1,
    text: "The asteroid belt is behind you. Jupiter is next, and it is not close.",
  },
  {
    id: "story:leaving-jupiter",
    au: 6.2,
    priority: 2,
    text: "Jupiter is the giant with the big storm. You already passed it. Saturn is a long walk from here.",
  },
  {
    id: "story:jupiter-saturn-quiet",
    au: 7.1,
    priority: 1,
    text: "This gap could hold a lot of Earths. It holds none. Just you and the dark.",
  },
  {
    id: "story:jupiter-saturn-bus",
    au: 8.0,
    priority: 2,
    text: "A school bus feels slow. Out here, a school bus would feel like a parked rock.",
  },
  {
    id: "story:almost-saturn",
    au: 8.9,
    priority: 3,
    text: "Saturn's rings are ahead. They are made of ice and rock, not jewelry. Still pretty.",
  },
  {
    id: "story:past-saturn",
    au: 10.2,
    priority: 2,
    text: "You passed Saturn. Its bright rings are made of billions of chunks of ice and rock.",
  },
  {
    id: "story:saturn-uranus-start",
    au: 11.0,
    priority: 2,
    text: "Uranus is next. It spins on its side, like a rolling ball. Nobody is sure why.",
  },
  {
    id: "story:saturn-uranus-hallway",
    au: 12.4,
    priority: 1,
    text: "If this gap were a school hallway, the next planet would be in another town.",
  },
  {
    id: "story:saturn-uranus-snack",
    au: 13.8,
    priority: 2,
    text: "Your snack would be gone by now. The next planet would not even be close.",
  },
  {
    id: "story:saturn-uranus-middle",
    au: 15.2,
    priority: 2,
    text: "Still between Saturn and Uranus. The map is not broken. Space is just this empty.",
  },
  {
    id: "story:saturn-uranus-yell",
    au: 16.6,
    priority: 1,
    text: "You could yell. Nobody would hear it. Space does not carry sound.",
  },
  {
    id: "story:almost-uranus",
    au: 18.0,
    priority: 3,
    text: "Uranus is close, for a planet. Out here, close still means a huge trip.",
  },
  {
    id: "story:past-uranus",
    au: 20.8,
    priority: 2,
    text: "Uranus is behind you. Neptune is the last giant planet. It is not next door.",
  },
  {
    id: "story:uranus-neptune-blue",
    au: 22.2,
    priority: 1,
    text: "Neptune looks blue because of gas, not oceans. You will not swim there.",
  },
  {
    id: "story:uranus-neptune-recess",
    au: 23.6,
    priority: 2,
    text: "School would be over. Recess would be over. You would still be in this gap.",
  },
  {
    id: "story:uranus-neptune-middle",
    au: 25.0,
    priority: 2,
    text: "Still between Uranus and Neptune. The Sun looks smaller, and it still runs the neighborhood.",
  },
  {
    id: "story:uranus-neptune-quiet",
    au: 26.4,
    priority: 1,
    text: "Count the planets you can still call neighbors. You are running out of them.",
  },
  {
    id: "story:almost-neptune",
    au: 27.8,
    priority: 3,
    text: "Neptune is ahead. It is windy, cold, and the last of the giant planets.",
  },
  {
    id: "story:neptune-approach",
    au: 29.0,
    priority: 2,
    text: "Almost at Neptune. After this, the Sun is just a very bright star.",
  },
  {
    id: "story:past-neptune",
    au: 32.5,
    priority: 1,
    text: "Neptune is the last giant. Welcome to the ice. This zone is the Kuiper Belt.",
  },
  {
    id: "story:kuiper-ice",
    au: 35.5,
    priority: 2,
    text: "The Kuiper Belt is a ring of icy worlds. They sit far apart. This is not a crowded rink.",
  },
  {
    id: "story:before-pluto",
    au: 37.8,
    priority: 2,
    text: "Pluto is ahead. People used to call it a planet. It is a dwarf planet now. It is still real.",
  },
  {
    id: "story:past-pluto",
    au: 41.2,
    priority: 2,
    text: "You passed Pluto. It has a heart-shaped ice plain and a moon named Charon. Cute, and freezing.",
  },
  {
    id: "story:past-makemake",
    au: 47.5,
    priority: 1,
    text: "Haumea and Makemake orbit out here. Both are icy, freezing-cold dwarf planets.",
  },
  {
    id: "story:kuiper-thin",
    au: 53,
    priority: 2,
    text: "The Kuiper Belt is thinning out. There are still icy worlds here, just farther apart.",
  },
  {
    id: "story:before-eris",
    au: 58,
    priority: 2,
    text: "Eris is farther than Pluto. Finding it made scientists rethink what counts as a planet.",
  },
  {
    id: "story:eris-door",
    au: 64,
    priority: 1,
    text: "Eris is named after a Greek goddess of trouble, because finding it sparked a big debate about what counts as a planet.",
  },
  {
    id: "story:left-eris",
    au: 74,
    priority: 2,
    text: "Eris is behind you. The next famous stop is not a planet. It is a boundary.",
  },
  {
    id: "story:after-eris-quiet",
    au: 78,
    priority: 3,
    text: "No planets are hiding up ahead. Just wide, dark space for a very long way.",
  },
  {
    id: "story:sun-small",
    au: 86,
    priority: 3,
    text: "The Sun is still the brightest star in the sky. It is not warming a picnic, though.",
  },
  {
    id: "story:empty-yard",
    au: 98,
    priority: 2,
    text: "This is the part of the trip where you would want a lot of songs in a row.",
  },
  {
    id: "story:before-heliopause",
    au: 112,
    priority: 2,
    text: "You are near the edge of the Sun's wind. That wind is a stream of tiny bits, not air.",
  },
  {
    id: "story:heliopause",
    au: 120,
    priority: 1,
    text: "This is the heliopause. The Sun's wind stops pushing here. Past it, the wind comes from other stars.",
  },
  {
    id: "story:after-heliopause",
    au: 136,
    priority: 2,
    text: "You left the Sun's bubble. Earth is still home. A letter from here would take a long time.",
  },
  {
    id: "story:before-voyager",
    au: 152,
    priority: 2,
    text: "A robot ship from Earth is around here. People built it, launched it, and then waited.",
  },
  {
    id: "story:voyager",
    au: 166,
    priority: 1,
    text: "Voyager 1 is about here. We launched it in 1977. It is still flying, and still sending news.",
  },
  {
    id: "story:after-voyager",
    au: 188,
    priority: 2,
    text: "Voyager had a head start of many years. Light speed makes the same road look short.",
  },
  {
    id: "story:nothing-bump",
    au: 215,
    priority: 3,
    text: "Nothing has bumped you. Empty is the normal weather past the planets.",
  },
  {
    id: "story:water-bottle",
    au: 250,
    priority: 2,
    text: "This would be a bad place to forget your water bottle. There is no store. There is no town.",
  },
  {
    id: "story:spin",
    au: 290,
    priority: 2,
    text: "You could spin in a full circle out here and not point at a single planet.",
  },
  {
    id: "story:chapter-twelve",
    au: 320,
    priority: 3,
    text: "Still going. If you started a book at Eris, you might be on chapter twelve.",
  },
  {
    id: "story:mostly-room",
    au: 340,
    priority: 2,
    text: "The planets are a tiny pile behind you. Almost everything else is this: room.",
  },
  {
    id: "story:sedna-tease",
    au: 400,
    priority: 1,
    text: "Sedna's path is so stretched out that one trip around the Sun takes thousands of years.",
  },
  {
    id: "story:before-sedna",
    au: 460,
    priority: 2,
    text: "Sedna stays so far out that the Sun looks like a sharp star, not a lamp.",
  },
  {
    id: "story:sedna-door",
    au: 510,
    priority: 2,
    text: "Sedna's average distance is just ahead. On this map, that is the pin we use.",
  },
  {
    id: "story:past-sedna",
    au: 600,
    priority: 1,
    text: "You passed Sedna's pin. A lot of the ice out here still has no name we know.",
  },
  {
    id: "story:waiting-names",
    au: 700,
    priority: 2,
    text: "People named the planets. Out here, a lot of ice is still waiting for a name.",
  },
  {
    id: "story:comet-nursery",
    au: 810,
    priority: 2,
    text: "Some comets start as quiet ice out here. Then gravity tugs them in toward the Sun.",
  },
  {
    id: "story:comet-tail",
    au: 930,
    priority: 2,
    text: "A comet's tail is dust and gas lit by the Sun. Out here, that ice is still just ice.",
  },
  {
    id: "story:light-week",
    au: 1060,
    priority: 1,
    text: "Sunlight takes about a week to reach this far. At Earth, sunlight arrives in about eight minutes.",
  },
  {
    id: "story:week-of-light",
    au: 1200,
    priority: 2,
    text: "One light-week means sunlight takes a full seven days to travel this far.",
  },
  {
    id: "story:still-solar-system",
    au: 1350,
    priority: 2,
    text: "You are still in the Solar System. The Oort Cloud has not started yet.",
  },
  {
    id: "story:oort-soon",
    au: 1500,
    priority: 1,
    text: "The Oort Cloud starts around 2,000 AU from the Sun. That is still a long way, even from here.",
  },
  {
    id: "story:almost-cloud",
    au: 1650,
    priority: 2,
    text: "Picture a ball of icy bits around the whole Solar System. You are walking into that ball.",
  },
  {
    id: "story:cloud-not-a-wall",
    au: 1780,
    priority: 3,
    text: "No wall is coming. The cloud is not a wall. It is a huge neighborhood of ice with big yards.",
  },
  {
    id: "story:invisible-door",
    au: 1880,
    priority: 2,
    text: "Two thousand AU is the front door we use for the Oort Cloud. The door is invisible.",
  },
  {
    id: "story:oort-porch",
    au: 1960,
    priority: 1,
    text: "You are on the porch of the Oort Cloud. Knock if you want. The neighbors are ice so they won't answer you.",
  },
  {
    id: "story:oort-hello",
    au: 2200,
    priority: 1,
    text: "You are in the Oort Cloud. Scientists predict this giant shell of icy bodies from comets that visit from far away. Those icy bodies are very, very, very far apart.",
  },
  {
    id: "story:oort-not-packed",
    au: 3500,
    priority: 2,
    text: "Do not expect a snowstorm. The ice chunks are so spread out you could miss them for years.",
  },
  {
    id: "story:one-light-month",
    au: 5270,
    priority: 1,
    text: "One light-month from the Sun. Light from home takes about a month to get this far.",
  },
  {
    id: "story:oort-has-a-name",
    au: 7500,
    priority: 2,
    text: "Still in the Oort Cloud. Even though it has a name, almost all of it is empty space.",
  },
  {
    id: "story:two-light-months",
    au: 10500,
    priority: 1,
    text: "Two light-months out. A message home would take two months, even at the speed of light.",
  },
  {
    id: "story:miss-snacks",
    au: 14000,
    priority: 2,
    text: "If you sent 'I miss snacks' today, Earth would read it much later. Send it anyway.",
  },
  {
    id: "story:comet-fall",
    au: 18000,
    priority: 2,
    text: "If one of these ice chunks falls inward, it can become a comet. That fall can take thousands of years.",
  },
  {
    id: "story:comet-patience",
    au: 23000,
    priority: 3,
    text: "Comets are patient. They do not check the clock. They just follow a very long loop.",
  },
  {
    id: "story:old-sunlight",
    au: 28000,
    priority: 2,
    text: "Sunlight you would see from here left a long time ago. You would be looking at an old Sun.",
  },
  {
    id: "story:half-light-year",
    au: 31620,
    priority: 1,
    text: "Half a light-year from the Sun. Light takes six months to cross what you just crossed.",
  },
  {
    id: "story:flag",
    au: 38000,
    priority: 2,
    text: "You could plant a flag. It would not flap. There is no air here to push it.",
  },
  {
    id: "story:leftovers",
    au: 45000,
    priority: 2,
    text: "These bodies are mostly ice and rock. They are leftovers from when the planets formed.",
  },
  {
    id: "story:messy-room",
    au: 52000,
    priority: 3,
    text: "Planet leftovers sound messy. They are. The Solar System did not clean its room.",
  },
  {
    id: "story:almost-one-ly",
    au: 59000,
    priority: 2,
    text: "Almost one light-year from the Sun. The next star is still much farther than that.",
  },
  {
    id: "story:one-light-year",
    au: 63241,
    priority: 1,
    text: "One light-year. That is how far light travels in one year. Light is the fastest thing we know. It still needs the whole year to get here.",
  },
  {
    id: "story:proxima",
    au: 70000,
    priority: 2,
    text: "You passed one light-year. The next star, Proxima Centauri, is more than four light-years from the Sun—still over three light-years ahead.",
  },
  {
    id: "story:other-planets",
    au: 78000,
    priority: 2,
    text: "Other stars have planets too. None of them are on this map. This map sticks with our Sun.",
  },
  {
    id: "story:feeling-small",
    au: 86000,
    priority: 3,
    text: "It is normal to feel tiny out here. The Oort Cloud is unimaginably huge.",
  },
  {
    id: "story:one-and-a-half",
    au: 94862,
    priority: 1,
    text: "One and a half light-years. A birthday happened at home. Then half of another. You are still in the ice.",
  },
  {
    id: "story:birthdays",
    au: 104000,
    priority: 2,
    text: "Birthdays keep happening on Earth. Out here, the only calendar is how far you have come.",
  },
  {
    id: "story:no-fence",
    au: 113000,
    priority: 2,
    text: "Still the Oort Cloud. It does not end at a fence. It fades out, very slowly.",
  },
  {
    id: "story:patience",
    au: 122000,
    priority: 2,
    text: "Two light-years is close on this scale. Your eyes are fine. Your patience is doing the work.",
  },
  {
    id: "story:two-light-years",
    au: 126482,
    priority: 1,
    text: "Two light-years from the Sun. Light left home two years ago to get this far. That is two whole grades of school.",
  },
  {
    id: "story:homework",
    au: 135000,
    priority: 2,
    text: "You just crossed two school years of light. Your homework did not come with you. Lucky.",
  },
  {
    id: "story:no-lunch",
    au: 144000,
    priority: 3,
    text: "No homework in the Oort Cloud. Also no lunch room. The trade is not worth it.",
  },
  {
    id: "story:long-comets",
    au: 153000,
    priority: 2,
    text: "Some comets come from this cloud and pass the Sun once. Then we never see them again.",
  },
  {
    id: "story:two-and-a-half",
    au: 158103,
    priority: 1,
    text: "Two and a half light-years. The cloud is still going. So are you.",
  },
  {
    id: "story:not-the-end",
    au: 167000,
    priority: 2,
    text: "You might think you missed the end. You did not. The end is farther, and quieter.",
  },
  {
    id: "story:jokes-apart",
    au: 176000,
    priority: 3,
    text: "Out here, empty space takes up almost the whole story.",
  },
  {
    id: "story:three-soon",
    au: 185000,
    priority: 2,
    text: "Three light-years is ahead. That is still closer than the next star. Let that sit for a second.",
  },
  {
    id: "story:three-light-years",
    au: 189723,
    priority: 1,
    text: "Three light-years. If you started walking from Earth, you would not finish. Light barely does.",
  },
  {
    id: "story:between-stars",
    au: 195000,
    priority: 2,
    text: "The outer edge we draw is 200,000 AU. Past it, you are between the stars. Really between them.",
  },
  {
    id: "story:oort-end",
    au: 199900,
    priority: 1,
    text: "This is the far side of the Oort Cloud. Our Sun is just one star behind you now. Ahead lie other stars, and their own worlds.",
  },
]

export const DISTANCE_STORY_BEATS: readonly DistanceStoryBeat[] =
  STORY_BEAT_SEEDS.map((seed) => ({
    id: seed.id,
    au: seed.au,
    km: seed.au * KM_PER_AU,
    text: seed.text,
    priority: seed.priority,
    lightSpeeds: seed.lightSpeeds ?? null,
  }))

const STORY_BEAT_BY_ID = new Map(
  DISTANCE_STORY_BEATS.map((beat) => [beat.id, beat] as const)
)

export function findDistanceStoryBeat(
  id: string | null | undefined
): DistanceStoryBeat | null {
  if (id == null) return null
  return STORY_BEAT_BY_ID.get(id) ?? null
}

/**
 * Null speeds always show. A list shows only when travel is at one of those
 * light multiples. `lightMultiple` is null when travel is off or the craft
 * is not a light multiple.
 */
export function storyBeatVisibleAtLightSpeed(
  lightSpeeds: readonly LightSpeedMultiplier[] | null,
  lightMultiple: LightSpeedMultiplier | null
): boolean {
  if (lightSpeeds == null) return true
  if (lightMultiple == null) return false
  return lightSpeeds.includes(lightMultiple)
}

export type StoryScreenSpan = {
  left: number
  right: number
}

export type LaidOutStoryBeat = {
  beat: DistanceStoryBeat
  centerX: number
  left: number
  width: number
  right: number
}

export function storyNoteWidthPx(
  text: string,
  measureTextWidth: (text: string) => number
): number {
  const measured = measureTextWidth(text)
  const width =
    Number.isFinite(measured) && measured > 0
      ? measured
      : STORY_NOTE_MIN_WIDTH_PX
  return Math.min(
    STORY_NOTE_MAX_WIDTH_PX,
    Math.max(STORY_NOTE_MIN_WIDTH_PX, width)
  )
}

function spansOverlap(
  a: StoryScreenSpan,
  b: StoryScreenSpan,
  gapPx: number
): boolean {
  return a.left < b.right + gapPx && b.left < a.right + gapPx
}

/**
 * Story notes in the viewport, highest priority first.
 * A note whose light-speed list does not match is dropped first, even if paused.
 * A paused note that is still allowed always keeps its spot. Other notes
 * drop when they would cover a placed note or a body.
 */
export function layoutVisibleStoryBeats(opts: {
  beats?: readonly DistanceStoryBeat[]
  cameraCenterKm: number
  gutterCenterX: number
  pxPerKmDistance: number
  viewportW: number
  marginPx?: number
  measureTextWidth: (text: string) => number
  excludeSpans?: readonly StoryScreenSpan[]
  pausedStoryId?: string | null
  /** Null when travel is off or the preset is not a light multiple. */
  lightMultiple?: LightSpeedMultiplier | null
}): LaidOutStoryBeat[] {
  const {
    cameraCenterKm,
    gutterCenterX,
    pxPerKmDistance,
    viewportW,
    measureTextWidth,
    pausedStoryId = null,
    lightMultiple = null,
  } = opts
  const beats = opts.beats ?? DISTANCE_STORY_BEATS
  const margin = opts.marginPx ?? 0
  const exclude = opts.excludeSpans ?? []
  if (!(pxPerKmDistance > 0) || !(viewportW > 0)) return []

  const visible: LaidOutStoryBeat[] = []
  for (const beat of beats) {
    if (!storyBeatVisibleAtLightSpeed(beat.lightSpeeds, lightMultiple)) continue
    const centerX = worldKmToScreenX(
      beat.km,
      cameraCenterKm,
      gutterCenterX,
      pxPerKmDistance
    )
    if (!Number.isFinite(centerX)) continue
    const width = storyNoteWidthPx(beat.text, measureTextWidth)
    const left = centerX - width / 2
    const right = centerX + width / 2
    if (right < -margin || left > viewportW + margin) continue
    visible.push({ beat, centerX, left, width, right })
  }

  visible.sort((a, b) => {
    const aPaused = a.beat.id === pausedStoryId ? 0 : 1
    const bPaused = b.beat.id === pausedStoryId ? 0 : 1
    if (aPaused !== bPaused) return aPaused - bPaused
    if (a.beat.priority !== b.beat.priority) {
      return a.beat.priority - b.beat.priority
    }
    return a.beat.km - b.beat.km
  })

  const placed: LaidOutStoryBeat[] = []
  for (const candidate of visible) {
    const forced = candidate.beat.id === pausedStoryId
    if (!forced) {
      const hitsNote = placed.some((note) =>
        spansOverlap(note, candidate, STORY_NOTE_GAP_PX)
      )
      if (hitsNote) continue
      const hitsBody = exclude.some((span) =>
        spansOverlap(span, candidate, STORY_NOTE_GAP_PX)
      )
      if (hitsBody) continue
    }
    placed.push(candidate)
  }

  placed.sort((a, b) => a.beat.km - b.beat.km)
  return placed
}
