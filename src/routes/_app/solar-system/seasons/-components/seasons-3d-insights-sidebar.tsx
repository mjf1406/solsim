import { createPortal } from "react-dom"

import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { formatTiltNumber } from "@/lib/solar-system/tilt/tilt-lesson"
import {
  seasons3dScene,
  type Seasons3dHemisphere,
} from "@/lib/solar-system/tilt/seasons-3d-math"

function sunlightClass(label: Seasons3dHemisphere["sunlightLabel"]): string {
  if (label === "Direct") return "text-orange-500"
  if (label === "Indirect") return "text-sky-500"
  return "text-sidebar-foreground"
}

function HemisphereCard({ data }: { data: Seasons3dHemisphere }) {
  const dayPct = Math.min(100, Math.max(0, (data.daylightHours / 24) * 100))
  const heatPct = Math.min(100, Math.max(0, data.heatAbsorbed))
  return (
    <section className="flex flex-col gap-2 rounded-xl border border-sidebar-border bg-sidebar p-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-heading text-base text-sidebar-foreground">
          {data.label}
        </h3>
        <span className="text-xs font-medium text-sidebar-foreground/70">
          {data.seasonLabel}
        </span>
      </div>
      <p className={`text-sm font-medium ${sunlightClass(data.sunlightLabel)}`}>
        {data.sunlightLabel} sunlight
        <span className="ml-1 font-normal text-sidebar-foreground/70">
          · {Math.round(data.incidenceDeg)}° from overhead
        </span>
      </p>
      <div className="flex flex-col gap-1">
        <div className="flex justify-between text-xs text-sidebar-foreground/80">
          <span>Daylight</span>
          <span className="tabular-nums">
            {data.daylightHours.toFixed(1)} h
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-800/80">
          <div
            className="h-full bg-amber-400"
            style={{ width: `${dayPct}%` }}
          />
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex justify-between text-xs text-sidebar-foreground/80">
          <span>Heat</span>
          <span className="tabular-nums">{data.heatAbsorbed}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className={
              data.seasonLabel === "Winter"
                ? "h-full bg-sky-500"
                : "h-full bg-orange-500"
            }
            style={{ width: `${heatPct}%` }}
          />
        </div>
      </div>
    </section>
  )
}

export function Seasons3dInsightsSidebar({
  day,
  tiltDeg,
}: {
  day: number
  tiltDeg: number
}) {
  const { leftSidebarContentMount } = useAppHeaderSlots()
  if (!leftSidebarContentMount) return null

  const scene = seasons3dScene(day, tiltDeg)
  const overhead =
    Math.abs(scene.subsolarLatitudeDeg) < 0.5
      ? "the equator"
      : `${formatTiltNumber(Math.abs(scene.subsolarLatitudeDeg))}° ${scene.subsolarLatitudeDeg > 0 ? "N" : "S"}`

  return createPortal(
    <div className="flex flex-col gap-3 px-1">
      <div>
        <h2 className="font-heading text-lg text-sidebar-foreground">Earth</h2>
        <p className="text-sm text-sidebar-foreground/80">
          Axial tilt {formatTiltNumber(scene.tiltDeg)}°. The Sun is overhead at{" "}
          {overhead}.
        </p>
      </div>
      <HemisphereCard data={scene.north} />
      <HemisphereCard data={scene.south} />
      <p className="text-sm leading-snug text-sidebar-foreground/85">
        {scene.takeaway}
      </p>
      <p className="text-xs leading-snug text-sidebar-foreground/65">
        100% heat is 45° N on the June solstice at 23.4°. The gold and blue
        rings on Earth are those two latitudes.
      </p>
    </div>,
    leftSidebarContentMount
  )
}
