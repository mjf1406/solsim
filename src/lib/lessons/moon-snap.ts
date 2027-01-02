import { wrapMoonDay } from "@/lib/solar-system/moon/moon-phase-model"

export const NEW_MOON_SNAP_DAY = 0
export const FULL_MOON_SNAP_DAY = 15

export function nearMoonAlign(day: number, phase: "new" | "full"): boolean {
  const wrapped = wrapMoonDay(day)
  if (phase === "new") return wrapped <= 1.4 || wrapped >= 28.6
  return wrapped >= 13.6 && wrapped <= 16.4
}

export function snapMoonDay(day: number, phase: "new" | "full"): number {
  void day
  return phase === "new" ? NEW_MOON_SNAP_DAY : FULL_MOON_SNAP_DAY
}
