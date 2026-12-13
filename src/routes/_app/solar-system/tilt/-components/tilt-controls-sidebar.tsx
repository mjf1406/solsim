import { createPortal } from "react-dom"

import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { formatTiltNumber } from "@/lib/solar-system/tilt/tilt-lesson"
import {
  TILT_SLIDER_MAX,
  TILT_SLIDER_MIN,
  shownTiltDeg,
  sliderTiltDeg,
  type TiltBody,
  type TiltOverrides,
  type TiltSort,
} from "@/lib/solar-system/tilt/tilt-model"

export function TiltControlsSidebar({
  bodies,
  selected,
  overrides,
  sort,
  onSelect,
  onSort,
  onTilt,
  onReset,
}: {
  bodies: TiltBody[]
  selected: TiltBody | null
  overrides: TiltOverrides
  sort: TiltSort
  onSelect: (catalogId: string) => void
  onSort: (sort: TiltSort) => void
  onTilt: (degrees: number) => void
  onReset: () => void
}) {
  const { rightSidebarContentMount } = useAppHeaderSlots()
  if (!rightSidebarContentMount || !selected) return null

  const custom = overrides[selected.catalogId] != null
  const override = overrides[selected.catalogId]
  const slider = sliderTiltDeg(selected.obliquityDeg, override)
  const shown = shownTiltDeg(selected.obliquityDeg, override)

  return createPortal(
    <div className="flex flex-col gap-4 px-1">
      <label className="flex flex-col gap-1 text-sm text-sidebar-foreground">
        World
        <select
          className="h-9 rounded-md border border-sidebar-border bg-background px-2 text-sm"
          value={selected.catalogId}
          onChange={(event) => onSelect(event.target.value)}
        >
          {bodies.map((body) => (
            <option key={body.catalogId} value={body.catalogId}>
              {body.name}
            </option>
          ))}
        </select>
      </label>
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 text-sm text-sidebar-foreground">
          <span>Tilt</span>
          <span className="tabular-nums">
            {formatTiltNumber(shown)}°{custom ? " set" : ""}
          </span>
        </div>
        <Slider
          aria-label={`Tilt of ${selected.name} in degrees`}
          min={TILT_SLIDER_MIN}
          max={TILT_SLIDER_MAX}
          step={1}
          value={[slider]}
          onValueChange={(value) => {
            const next = value[0]
            if (next == null) return
            onTilt(next)
          }}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!custom}
          onClick={onReset}
        >
          Reset to real tilt
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          size="sm"
          variant={sort === "tilt" ? "default" : "outline"}
          onClick={() => onSort("tilt")}
        >
          By angle
        </Button>
        <Button
          type="button"
          size="sm"
          variant={sort === "sun" ? "default" : "outline"}
          onClick={() => onSort("sun")}
        >
          From the Sun
        </Button>
      </div>
    </div>,
    rightSidebarContentMount
  )
}
