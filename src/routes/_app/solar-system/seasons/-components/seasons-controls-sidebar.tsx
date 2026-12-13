import { createPortal } from "react-dom"

import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import {
  TILT_SLIDER_MAX,
  TILT_SLIDER_MIN,
  sliderTiltDeg,
  type TiltBody,
  type TiltOverrides,
} from "@/lib/solar-system/tilt/tilt-model"

export function SeasonsControlsSidebar({
  bodies,
  selected,
  overrides,
  mode,
  onSelect,
  onTilt,
  onReset,
  onOpenSandbox,
  onBackToLesson,
}: {
  bodies: TiltBody[]
  selected: TiltBody | null
  overrides: TiltOverrides
  mode: "wizard" | "sandbox"
  onSelect: (catalogId: string) => void
  onTilt: (degrees: number) => void
  onReset: () => void
  onOpenSandbox: () => void
  onBackToLesson: () => void
}) {
  const { rightSidebarContentMount } = useAppHeaderSlots()
  if (!rightSidebarContentMount) return null

  if (mode === "wizard") {
    return createPortal(
      <div className="flex flex-col gap-3 px-1">
        <h2 className="font-heading text-lg text-sidebar-foreground">
          Sandbox
        </h2>
        <p className="text-sm leading-snug text-sidebar-foreground/85">
          World and tilt controls stay locked during the lesson. Open the
          sandbox to pick a world and change its tilt.
        </p>
        <Button type="button" size="sm" onClick={onOpenSandbox}>
          Open sandbox
        </Button>
      </div>,
      rightSidebarContentMount
    )
  }

  if (!selected) return null

  const custom = overrides[selected.catalogId] != null
  const slider = sliderTiltDeg(
    selected.obliquityDeg,
    overrides[selected.catalogId]
  )

  return createPortal(
    <div className="flex flex-col gap-4 px-1">
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="self-start"
        onClick={onBackToLesson}
      >
        Back to guided lesson
      </Button>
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
            {slider}°{custom ? " set" : ""}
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
      <p className="text-xs leading-snug text-sidebar-foreground/70">
        Press play on the diagram, or drag the world around the Sun.
      </p>
    </div>,
    rightSidebarContentMount
  )
}
