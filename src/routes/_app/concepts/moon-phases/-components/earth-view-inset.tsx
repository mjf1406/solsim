import {
  illuminatedFraction,
  moonPhaseFromDay,
  moonWaxingWaningLabel,
  phaseAngleFromDay,
  type MoonSkyView,
} from "@/lib/solar-system/moon/moon-phase-model"
import type { MoonPhasesTypeScale } from "@/lib/solar-system/moon/moon-phases-layout"

import { EarthViewMoons } from "./earth-view-moons"

export function EarthViewInset({
  day,
  sizePx = 88,
  compact = false,
  showPhaseName = true,
  showLitPercent = true,
  showWaxingWaning = true,
  skyView = "both",
  shortLabels = false,
  type,
}: {
  day: number
  sizePx?: number
  compact?: boolean
  showPhaseName?: boolean
  showLitPercent?: boolean
  showWaxingWaning?: boolean
  skyView?: MoonSkyView
  shortLabels?: boolean
  type?: Pick<
    MoonPhasesTypeScale,
    "hemispherePx" | "insetKickerPx" | "insetTitlePx" | "insetBodyPx"
  >
}) {
  const phase = moonPhaseFromDay(day)
  const angleDeg = phaseAngleFromDay(day)
  const lit = Math.round(illuminatedFraction(angleDeg) * 100)
  const waxingWaning = showWaxingWaning ? moonWaxingWaningLabel(angleDeg) : null
  const large = sizePx >= 120
  const kicker = type?.insetKickerPx ?? (large ? 14 : 11)
  const title = type?.insetTitlePx ?? (large ? 20 : 14)
  const body = type?.insetBodyPx ?? (large ? 15 : 12)

  return (
    <div
      className={
        compact
          ? "flex items-center gap-2 rounded-xl border border-white/15 bg-[#0f172a]/90 px-2 py-1.5 text-white shadow-lg backdrop-blur-sm in-data-[export-transparent=true]:border-transparent in-data-[export-transparent=true]:bg-transparent in-data-[export-transparent=true]:shadow-none"
          : large
            ? "flex flex-col items-center gap-3 rounded-2xl border border-white/15 bg-[#0f172a]/90 px-4 py-4 text-white shadow-lg backdrop-blur-sm in-data-[export-transparent=true]:border-transparent in-data-[export-transparent=true]:bg-transparent in-data-[export-transparent=true]:shadow-none"
            : "flex flex-col items-center gap-2 rounded-2xl border border-white/15 bg-[#0f172a]/90 px-3 py-3 text-white shadow-lg backdrop-blur-sm in-data-[export-transparent=true]:border-transparent in-data-[export-transparent=true]:bg-transparent in-data-[export-transparent=true]:shadow-none"
      }
    >
      <EarthViewMoons
        sizePx={sizePx}
        phaseAngleDeg={phaseAngleFromDay(day)}
        skyView={skyView}
        showLabel
        title={showPhaseName ? phase.name : undefined}
        labelPx={type?.hemispherePx}
        shortLabels={shortLabels}
      />
      <div className={compact ? "min-w-0" : "text-center"}>
        <p
          className="font-medium tracking-wide text-white/70 uppercase"
          style={{ fontSize: kicker }}
        >
          From Earth
        </p>
        {showPhaseName ? (
          <p
            className="font-semibold whitespace-nowrap"
            style={{ fontSize: title }}
          >
            <span className="inline-grid">
              <span className="invisible col-start-1 row-start-1" aria-hidden>
                Waning Crescent
              </span>
              <span className="col-start-1 row-start-1 justify-self-center">
                {phase.name}
              </span>
            </span>
          </p>
        ) : null}
        {showWaxingWaning ? (
          <p
            className="font-medium whitespace-nowrap text-white/80"
            style={{ fontSize: body }}
            aria-hidden={waxingWaning ? undefined : true}
          >
            {waxingWaning ?? "\u00a0"}
          </p>
        ) : null}
        {compact || !showLitPercent ? null : (
          <p className="text-white/70" style={{ fontSize: body }}>
            {lit}% lit
          </p>
        )}
      </div>
    </div>
  )
}
