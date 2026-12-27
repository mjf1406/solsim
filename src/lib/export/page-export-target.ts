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

export function seasonsLessonExportTarget(step: number): PageExportTarget {
  if (step <= 2) return { itemId: "seasons-zero-tilt" }
  if (step === 4) return { itemId: "seasons-sunlight-compare" }
  if (step === 5) return { itemId: "seasons-sunlight-angle" }
  if (step === 6) {
    return {
      itemId: "seasons-june-closeup",
      search: { ray_labels: true, spread: true },
    }
  }
  if (step === 3 || step === 7 || step === 8) {
    return {
      itemId: step === 7 ? "seasons-december-closeup" : "seasons-june-closeup",
      search: { color_beams: true, spread: true },
    }
  }
  if (step === 9 || step === 10) return { itemId: "seasons-june-january-pair" }
  return { itemId: "seasons-equinox-pair" }
}

export function moonLessonExportTarget(
  step: number,
  sky?: DiagramEditorSearch["sky"]
): PageExportTarget {
  if (step === 1) return { itemId: "moon-shape-teach", search: { sky } }
  if (step === 2) return { itemId: "moon-compare-shadow", search: { sky } }
  if (step === 3)
    return { itemId: "moon-space", search: { sky, view: "space" } }
  if (step === 4) return { itemId: "moon-direction-teach", search: { sky } }
  if (step === 11) return { itemId: "moon-place", search: { sky } }
  return { itemId: "moon-month", search: { sky, playing: true } }
}
