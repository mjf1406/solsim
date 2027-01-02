import {
  MOON_PHASES,
  type MoonPhaseId,
  type MoonSkyView,
} from "./moon-phase-model"

function waxingLitSideCopy(view: MoonSkyView): {
  waxing: string
  waning: string
} {
  if (view === "south") return { waxing: "left", waning: "right" }
  return { waxing: "right", waning: "left" }
}

/** Shuffled phase pictures for the orbit placement challenge. New Moon is not first. */
export const MOON_PHASE_PLACE_CHOICES: readonly MoonPhaseId[] = [
  "full",
  "waxing-crescent",
  "third-quarter",
  "new",
  "waning-gibbous",
  "first-quarter",
  "waning-crescent",
  "waxing-gibbous",
]

export function moonPhasePlaceMatches(
  phaseId: MoonPhaseId,
  slotId: MoonPhaseId
): boolean {
  return phaseId === slotId
}

/** Prefer the matching slot when the pointer or a moon disk overlaps it. */
export function moonPhaseDropSlot(
  draggedId: MoonPhaseId,
  overlapped: readonly MoonPhaseId[]
): MoonPhaseId | null {
  if (overlapped.includes(draggedId)) return draggedId
  return overlapped[0] ?? null
}

export function moonPhasePlacementDone(
  placed: readonly MoonPhaseId[]
): boolean {
  return MOON_PHASES.every((phase) => placed.includes(phase.id))
}

export function moonDirectionTeachCaptions(
  view: MoonSkyView,
  waxing: boolean
): string[] {
  const growing = waxing
    ? "The lit part is growing"
    : "The lit part is shrinking"
  if (view === "both") {
    return waxing
      ? [
          "Northern Hemisphere: lit on the right",
          "Southern Hemisphere: lit on the left",
          growing,
        ]
      : [
          "Northern Hemisphere: lit on the left",
          "Southern Hemisphere: lit on the right",
          growing,
        ]
  }
  const sides = waxingLitSideCopy(view)
  const side = waxing ? sides.waxing : sides.waning
  return [`Lit on the ${side}`, growing]
}
