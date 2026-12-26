import {
  illuminatedFraction,
  moonPhaseFromDay,
  moonWaxingWaningLabel,
  phaseAngleFromDay,
  type MoonSkyView,
} from "@/lib/solar-system/moon/moon-phase-model"

import { EarthViewMoons } from "./earth-view-moons"

export function EarthViewInset({
  day,
  sizePx = 88,
  compact = false,
  showPhaseName = true,
  showLitPercent = true,
  showWaxingWaning = true,
  skyView = "both",
}: {
  day: number
  sizePx?: number
  compact?: boolean
  showPhaseName?: boolean
  showLitPercent?: boolean
  showWaxingWaning?: boolean
  skyView?: MoonSkyView
}) {
  const phase = moonPhaseFromDay(day)
  const angleDeg = phaseAngleFromDay(day)
  const lit = Math.round(illuminatedFraction(angleDeg) * 100)
  const waxingWaning = showWaxingWaning ? moonWaxingWaningLabel(angleDeg) : null
  const large = sizePx >= 140

  return (
    <div
      className={
        compact
          ? "flex items-center gap-2 rounded-xl border border-white/15 bg-[#0f172a]/90 px-2 py-1.5 text-white shadow-lg backdrop-blur-sm"
          : large
            ? "flex flex-col items-center gap-3 rounded-2xl border border-white/15 bg-[#0f172a]/90 px-4 py-4 text-white shadow-lg backdrop-blur-sm"
            : "flex flex-col items-center gap-2 rounded-2xl border border-white/15 bg-[#0f172a]/90 px-3 py-3 text-white shadow-lg backdrop-blur-sm"
      }
    >
      <EarthViewMoons
        sizePx={sizePx}
        phaseAngleDeg={phaseAngleFromDay(day)}
        skyView={skyView}
        showLabel
        title={showPhaseName ? phase.name : undefined}
      />
      <div className={compact ? "min-w-0" : "text-center"}>
        <p
          className={
            large
              ? "text-sm font-medium tracking-wide text-white/70 uppercase"
              : "text-[10px] font-medium tracking-wide text-white/60 uppercase"
          }
        >
          From Earth
        </p>
        {showPhaseName ? (
          <p
            className={
              large ? "text-lg font-semibold" : "text-sm font-semibold"
            }
          >
            {phase.name}
          </p>
        ) : null}
        {waxingWaning ? (
          <p
            className={
              large
                ? "text-sm font-medium text-white/80"
                : "text-xs font-medium text-white/80"
            }
          >
            {waxingWaning}
          </p>
        ) : null}
        {compact || !showLitPercent ? null : (
          <p
            className={
              large ? "text-sm text-white/70" : "text-xs text-white/70"
            }
          >
            {lit}% lit
          </p>
        )}
      </div>
    </div>
  )
}
