import { createPortal } from "react-dom"
import { Link } from "@tanstack/react-router"

import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { SEASONS_LESSON_DEFAULT_LINK_SEARCH } from "@/routes/_app/lessons/seasons/-url-search"
import { formatTiltNumber } from "@/lib/solar-system/tilt/tilt-lesson"
import {
  SEASONS_3D_MARKERS,
  SEASONS_3D_TILT_MAX,
  SEASONS_3D_TILT_MIN,
  type Seasons3dView,
} from "@/lib/solar-system/tilt/seasons-3d-math"

const TILT_PRESETS = [0, 23.4, 45, 90] as const

const VIEWS: { id: Seasons3dView; label: string }[] = [
  { id: "orbit", label: "Orbit" },
  { id: "earth", label: "Earth" },
  { id: "pole", label: "North Pole" },
]

export function Seasons3dControlsSidebar({
  tiltDeg,
  view,
  showRays,
  showHeat,
  showRings,
  spinEarth,
  onTilt,
  onView,
  onDay,
  onShowRays,
  onShowHeat,
  onShowRings,
  onSpinEarth,
}: {
  tiltDeg: number
  view: Seasons3dView
  showRays: boolean
  showHeat: boolean
  showRings: boolean
  spinEarth: boolean
  onTilt: (degrees: number) => void
  onView: (view: Seasons3dView) => void
  onDay: (day: number) => void
  onShowRays: (show: boolean) => void
  onShowHeat: (show: boolean) => void
  onShowRings: (show: boolean) => void
  onSpinEarth: (spin: boolean) => void
}) {
  const { rightSidebarContentMount } = useAppHeaderSlots()
  if (!rightSidebarContentMount) return null

  const toggles = [
    { label: "Sunlight rays", on: showRays, set: onShowRays },
    { label: "Direct / indirect color", on: showHeat, set: onShowHeat },
    { label: "Latitude rings", on: showRings, set: onShowRings },
    { label: "Earth spin", on: spinEarth, set: onSpinEarth },
  ] as const

  return createPortal(
    <div className="flex flex-col gap-4 px-1">
      <Button asChild size="sm" variant="outline" className="self-start">
        <Link to="/lessons/seasons" search={SEASONS_LESSON_DEFAULT_LINK_SEARCH}>
          Back to interactive lesson
        </Link>
      </Button>
      <div className="flex flex-col gap-2">
        <p className="text-sm text-sidebar-foreground">Camera</p>
        <div className="grid grid-cols-3 gap-1">
          {VIEWS.map((item) => (
            <Button
              key={item.id}
              type="button"
              size="sm"
              variant={view === item.id ? "default" : "outline"}
              aria-pressed={view === item.id}
              onClick={() => onView(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm text-sidebar-foreground">Jump to</p>
        <div className="flex flex-wrap gap-1">
          {SEASONS_3D_MARKERS.map((marker) => (
            <Button
              key={marker.label}
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onDay(marker.day)}
            >
              {marker.label}
            </Button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 text-sm text-sidebar-foreground">
          <span>Axial tilt</span>
          <span className="tabular-nums">{formatTiltNumber(tiltDeg)}°</span>
        </div>
        <Slider
          aria-label="Earth axial tilt in degrees"
          min={SEASONS_3D_TILT_MIN}
          max={SEASONS_3D_TILT_MAX}
          step={0.1}
          value={[tiltDeg]}
          onValueChange={(value) => {
            const next = value[0]
            if (next == null) return
            onTilt(next)
          }}
        />
        <div className="grid grid-cols-4 gap-1">
          {TILT_PRESETS.map((preset) => (
            <Button
              key={preset}
              type="button"
              size="sm"
              variant={
                Math.abs(tiltDeg - preset) < 0.05 ? "default" : "outline"
              }
              onClick={() => onTilt(preset)}
            >
              {preset}°
            </Button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm text-sidebar-foreground">Show</p>
        {toggles.map((toggle) => (
          <Button
            key={toggle.label}
            type="button"
            size="sm"
            variant={toggle.on ? "default" : "outline"}
            aria-pressed={toggle.on}
            className="justify-start"
            onClick={() => toggle.set(!toggle.on)}
          >
            {toggle.label}
          </Button>
        ))}
      </div>
      <p className="text-xs leading-snug text-sidebar-foreground/70">
        Drag to look around. Scroll to zoom. The axis keeps pointing the same
        way while Earth goes around the Sun.
      </p>
    </div>,
    rightSidebarContentMount
  )
}
