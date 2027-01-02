import type { DiagramEditorSearch } from "@/routes/_web/teachers/diagrams/-scene-state"

export type PageExportTarget = {
  itemId: string
  search?: DiagramEditorSearch
}

export function sizePageExportTarget(search: {
  layout?: string
  labels?: string
  body?: string
  preset?: string
  k?: string
  moon?: DiagramEditorSearch["moon"]
  zoom?: number
}): PageExportTarget {
  return {
    itemId: "size-default",
    search: {
      layout: search.layout as DiagramEditorSearch["layout"],
      labels: search.labels as DiagramEditorSearch["labels"],
      body: search.body,
      preset: search.preset,
      k: search.k,
      moon: search.moon,
      zoom: search.zoom,
    },
  }
}

export function distancePageExportTarget(opts: {
  travelOn: boolean
  travelPresetId?: string
  storyOn?: boolean
  orbitOn?: boolean
  body?: string
}): PageExportTarget {
  return {
    itemId: opts.travelOn ? "distance-travel" : "distance-default",
    search: {
      travel: opts.travelOn,
      travel_preset: opts.travelPresetId,
      story: opts.storyOn,
      orbit: opts.orbitOn,
      body: opts.body,
    },
  }
}

export function orbitsPageExportTarget(opts: {
  playing: boolean
  body?: string
}): PageExportTarget {
  return {
    itemId: opts.playing ? "orbits-motion" : "orbits-default",
    search: {
      playing: opts.playing,
      body: opts.body,
    },
  }
}

export function tiltPageExportTarget(opts: {
  body?: string
  sort?: string
  tilts?: string
}): PageExportTarget {
  return {
    itemId: "tilt-default",
    search: {
      body: opts.body,
      sort: opts.sort,
      tilts: opts.tilts,
    },
  }
}

export function seasonsPageExportTarget(opts: {
  orbit: boolean
  day: number
}): PageExportTarget {
  if (opts.orbit) {
    return {
      itemId: "seasons-year",
      search: { day: opts.day, playing: true },
    }
  }
  return { itemId: "seasons-earth" }
}

export function moonPhasesPageExportTarget(opts: {
  orbit: boolean
  day: number
  sky?: DiagramEditorSearch["sky"]
}): PageExportTarget {
  if (opts.orbit) {
    return {
      itemId: "moon-month",
      search: { day: opts.day, sky: opts.sky, playing: true },
    }
  }
  return {
    itemId: "moon-overview",
    search: { sky: opts.sky },
  }
}

export function dayLengthPageExportTarget(opts: {
  playing: boolean
}): PageExportTarget {
  return {
    itemId: opts.playing ? "day-length-spin" : "day-length-default",
    search: { playing: opts.playing },
  }
}

export function systemPageExportTarget(opts: {
  slug: string
  playing: boolean
}): PageExportTarget {
  return {
    itemId: opts.playing ? `system-${opts.slug}-motion` : `system-${opts.slug}`,
    search: { playing: opts.playing },
  }
}

export function seasonsLessonExportTarget(screen: string): PageExportTarget {
  if (screen === "four-seasons" || screen === "earth-tilt") {
    return { itemId: "seasons-earth" }
  }
  if (screen === "direct-indirect" || screen === "covers-more") {
    return { itemId: "seasons-sunlight-compare" }
  }
  if (screen === "change-angle" || screen === "heat-spread") {
    return { itemId: "seasons-sunlight-angle" }
  }
  if (screen === "daylight-hours" || screen === "daylight-question") {
    return { itemId: "seasons-day-length" }
  }
  if (screen === "indirect-ray") {
    return {
      itemId: "seasons-june-closeup",
      search: { ray_labels: true, spread: true },
    }
  }
  if (
    screen === "two-colors" ||
    screen === "june-hemisphere" ||
    screen === "direct-color"
  ) {
    return {
      itemId: "seasons-june-closeup",
      search: { color_beams: true, spread: true },
    }
  }
  if (screen === "december-hemisphere") {
    return {
      itemId: "seasons-december-closeup",
      search: { color_beams: true, spread: true },
    }
  }
  if (
    screen === "no-tilt" ||
    screen === "not-distance" ||
    screen === "summer-winter" ||
    screen === "summer-winter-question"
  ) {
    return { itemId: "seasons-june-january-pair" }
  }
  if (
    screen === "march-september" ||
    screen === "spring-fall" ||
    screen === "spring-fall-question"
  ) {
    return { itemId: "seasons-equinox-pair" }
  }
  return { itemId: "seasons-earth" }
}

export function dayAndNightLessonExportTarget(
  screen: string
): PageExportTarget | null {
  if (screen === "sunrise-yard") return { itemId: "diagram-sunrise-yard" }
  if (screen === "sunset-yard") return { itemId: "diagram-sunset-yard" }
  if (screen === "pole-pair" || screen === "day-pair") {
    return { itemId: "day-night-spin-pair" }
  }
  if (screen === "spin-teach") return { itemId: "day-night-spin" }
  return {
    itemId: "day-night-earth",
    search: { angle: 0 },
  }
}

export function axialTiltLessonExportTarget(
  screen: string
): PageExportTarget | null {
  if (screen === "axis-north-star") return { itemId: "diagram-axis-north-star" }
  if (screen === "earth-sun-sides") return { itemId: "tilt-sun-sides" }
  if (screen === "tilt-compare") return { itemId: "tilt-default" }
  if (screen === "earth-spin") return { itemId: "tilt-earth-spin" }
  return {
    itemId: "tilt-earth-axis",
    search: {
      tilt:
        screen === "earth-dashed" ||
        screen === "earth-tilted" ||
        screen === "earth-drag"
          ? 23.4
          : 0,
    },
  }
}

export function eclipsesLessonExportTarget(
  screen: string
): PageExportTarget | null {
  if (screen === "moon-space")
    return { itemId: "moon-space", search: { view: "space" } }
  if (
    screen === "moon-orbit-teach" ||
    screen === "moon-orbit-new" ||
    screen === "moon-orbit-full"
  ) {
    return { itemId: "moon-month", search: { playing: true } }
  }
  if (screen === "earth-and-moon-shadows") {
    return { itemId: "diagram-earth-and-moon-shadows" }
  }
  if (screen === "solar-eclipse-geometry") {
    return { itemId: "diagram-solar-eclipse-geometry" }
  }
  if (screen === "solar-eclipse-sky") {
    return { itemId: "diagram-solar-eclipse-sky" }
  }
  if (screen === "lunar-eclipse-geometry") {
    return { itemId: "diagram-lunar-eclipse-geometry" }
  }
  if (screen === "moon-orbit-tilt") {
    return { itemId: "diagram-moon-orbit-tilt" }
  }
  if (screen === "both-geometry") {
    return { itemId: "diagram-solar-eclipse-geometry" }
  }
  return null
}

export function moonLessonExportTarget(
  screen: string,
  sky?: DiagramEditorSearch["sky"]
): PageExportTarget {
  if (screen === "shape-teach")
    return { itemId: "moon-shape-teach", search: { sky } }
  if (screen === "compare-shadow") {
    return { itemId: "moon-compare-shadow", search: { sky } }
  }
  if (screen === "space") {
    return { itemId: "moon-space", search: { sky, view: "space" } }
  }
  if (screen === "direction-teach") {
    return { itemId: "moon-direction-teach", search: { sky } }
  }
  if (screen === "place") return { itemId: "moon-place", search: { sky } }
  return { itemId: "moon-month", search: { sky, playing: true } }
}
