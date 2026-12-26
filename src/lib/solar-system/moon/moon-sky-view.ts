import type { MoonHemisphere, MoonSkyView } from "./moon-phase-model"

export const MOON_SKY_VIEW_STORAGE_KEY = "solsim:moon-sky-view:v1"

export const MOON_SKY_VIEWS: readonly MoonSkyView[] = ["both", "north", "south"]

/** URL stores only a single-hemisphere view. Omitted means Both. */
export function parseMoonSkyViewParam(
  value: unknown
): "north" | "south" | undefined {
  if (value === "north" || value === "south") return value
  return undefined
}

export function moonSkyViewFromParam(value: unknown): MoonSkyView {
  return parseMoonSkyViewParam(value) ?? "both"
}

export function hemispheresForSkyView(
  view: MoonSkyView
): readonly MoonHemisphere[] {
  if (view === "both") return ["north", "south"]
  return [view]
}

export function moonHemisphereLongLabel(hemisphere: MoonHemisphere): string {
  return hemisphere === "north" ? "Northern Hemisphere" : "Southern Hemisphere"
}

export function moonHemisphereShortLabel(hemisphere: MoonHemisphere): string {
  return hemisphere === "north" ? "North" : "South"
}

export function moonHemisphereCaption(
  hemisphere: MoonHemisphere,
  short = false
): string {
  return short
    ? moonHemisphereShortLabel(hemisphere)
    : moonHemisphereLongLabel(hemisphere)
}

export function moonSkyViewButtonLabel(
  view: MoonSkyView,
  short = false
): string {
  if (view === "both") return "Both"
  if (short) return view === "north" ? "North" : "South"
  if (view === "north") return "Northern Hemisphere"
  return "Southern Hemisphere"
}

export function moonSkyViewFooter(view: MoonSkyView): string {
  if (view === "both") {
    return "Views from the Northern and Southern Hemispheres"
  }
  if (view === "north") return "View from the Northern Hemisphere"
  return "View from the Southern Hemisphere"
}

export function readStoredMoonSkyView(): MoonSkyView {
  if (typeof window === "undefined") return "both"
  try {
    const raw = window.localStorage.getItem(MOON_SKY_VIEW_STORAGE_KEY)
    if (raw === "north" || raw === "south" || raw === "both") return raw
    return "both"
  } catch {
    return "both"
  }
}

export function writeStoredMoonSkyView(view: MoonSkyView): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(MOON_SKY_VIEW_STORAGE_KEY, view)
  } catch {
    /* localStorage unavailable; in-memory only */
  }
}
