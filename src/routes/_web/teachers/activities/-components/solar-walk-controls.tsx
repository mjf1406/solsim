import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import {
  DEFAULT_WALK_LENGTH_M,
  WALK_LAST_STOPS,
  WALK_LENGTH_UNIT,
  WALK_SPACE_PRESETS,
  WALK_SUN_PRESETS,
  inputFromMeters,
  metersFromInput,
  sunMmForWalkPreset,
  type WalkArtMode,
  type WalkLastStop,
  type WalkModel,
  type WalkPaperId,
  type WalkSizeMode,
  type WalkSpaceId,
  type WalkUnitSystem,
} from "../-walk-math"

export function SolarWalkControls({
  spaceId,
  onSpaceId,
  customLengthM,
  onCustomLengthM,
  lastStop,
  onLastStop,
  sizeMode,
  onSizeMode,
  sunPreset,
  onSunPreset,
  separateSunMm,
  onSeparateSunMm,
  art,
  onArt,
  system,
  onSystem,
  paperId,
  onPaperId,
  stepLengthM,
  onStepLengthM,
  model,
  onPrint,
}: {
  spaceId: WalkSpaceId
  onSpaceId: (id: WalkSpaceId) => void
  customLengthM: number
  onCustomLengthM: (meters: number) => void
  lastStop: WalkLastStop
  onLastStop: (stop: WalkLastStop) => void
  sizeMode: WalkSizeMode
  onSizeMode: (mode: WalkSizeMode) => void
  sunPreset: string
  onSunPreset: (mode: string) => void
  separateSunMm: number
  onSeparateSunMm: (mm: number) => void
  art: WalkArtMode
  onArt: (art: WalkArtMode) => void
  system: WalkUnitSystem
  onSystem: (system: WalkUnitSystem) => void
  paperId: WalkPaperId
  onPaperId: (id: WalkPaperId) => void
  stepLengthM: number
  onStepLengthM: (meters: number) => void
  model: WalkModel
  onPrint: () => void
}) {
  const lengthUnit = WALK_LENGTH_UNIT[system]
  const customDisplay = inputFromMeters(customLengthM, system)
  const stepDisplay = inputFromMeters(stepLengthM, system)
  const sunDisplay =
    system === "metric" ? separateSunMm / 10 : separateSunMm / 25.4

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-4 text-card-foreground shadow-sm">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="walk-space">Walking space</Label>
          <Select
            value={spaceId}
            onValueChange={(value) => onSpaceId(value as WalkSpaceId)}
          >
            <SelectTrigger id="walk-space" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {WALK_SPACE_PRESETS.map((preset) => (
                <SelectItem key={preset.id} value={preset.id}>
                  {preset.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {spaceId === "custom" ? (
            <label className="flex items-center gap-2 text-sm">
              Length
              <Input
                className="w-28"
                inputMode="decimal"
                value={
                  Number.isFinite(customDisplay) ? String(customDisplay) : ""
                }
                onChange={(event) => {
                  const meters = metersFromInput(
                    Number(event.target.value),
                    system
                  )
                  if (meters > 0) onCustomLengthM(meters)
                }}
              />
              {lengthUnit}
            </label>
          ) : (
            <p className="text-xs text-muted-foreground">
              Measure your own space. If it is not this length, choose Custom.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="walk-last-stop">Last stop</Label>
          <Select
            value={lastStop}
            onValueChange={(value) => onLastStop(value as WalkLastStop)}
          >
            <SelectTrigger id="walk-last-stop" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {WALK_LAST_STOPS.map((stop) => (
                <SelectItem key={stop} value={stop}>
                  {stop}
                  {stop === "Pluto" ? " (dwarf planet)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            The Sun-to-last-stop distance fills the walking space.
          </p>
        </div>

        <div className="space-y-2">
          <Label>Body sizes</Label>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={sizeMode === "match" ? "default" : "outline"}
              onClick={() => onSizeMode("match")}
            >
              Match the distance scale
            </Button>
            <Button
              type="button"
              size="sm"
              variant={sizeMode === "separate" ? "default" : "outline"}
              onClick={() => onSizeMode("separate")}
            >
              Choose separately
            </Button>
          </div>
          {sizeMode === "separate" ? (
            <>
              <Select
                value={sunPreset}
                onValueChange={(value) => {
                  onSunPreset(value)
                  const mm = sunMmForWalkPreset(value)
                  if (Number.isFinite(mm) && mm > 0) onSeparateSunMm(mm)
                }}
              >
                <SelectTrigger className="w-full" aria-label="Sun object">
                  <SelectValue placeholder="Sun as a real-world object…" />
                </SelectTrigger>
                <SelectContent>
                  {WALK_SUN_PRESETS.map((preset) => (
                    <SelectItem key={preset.id} value={preset.id}>
                      {preset.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <label className="flex items-center gap-2 text-sm">
                Sun diameter
                <Input
                  className="w-24"
                  inputMode="decimal"
                  value={
                    Number.isFinite(sunDisplay)
                      ? String(Math.round(sunDisplay * 1000) / 1000)
                      : ""
                  }
                  onChange={(event) => {
                    const n = Number(event.target.value)
                    if (!(n > 0)) return
                    onSeparateSunMm(system === "metric" ? n * 10 : n * 25.4)
                    onSunPreset("")
                  }}
                />
                {system === "metric" ? "cm" : "in"}
              </label>
            </>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label>Art and paper</Label>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={art === "outline" ? "default" : "outline"}
              onClick={() => onArt("outline")}
            >
              Outline
            </Button>
            <Button
              type="button"
              size="sm"
              variant={art === "full" ? "default" : "outline"}
              onClick={() => onArt("full")}
            >
              Art
            </Button>
            <Button
              type="button"
              size="sm"
              variant={paperId === "letter" ? "default" : "outline"}
              onClick={() => onPaperId("letter")}
            >
              Letter
            </Button>
            <Button
              type="button"
              size="sm"
              variant={paperId === "a4" ? "default" : "outline"}
              onClick={() => onPaperId("a4")}
            >
              A4
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Units and steps</Label>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={system === "metric" ? "default" : "outline"}
              onClick={() => onSystem("metric")}
            >
              Metric
            </Button>
            <Button
              type="button"
              size="sm"
              variant={system === "imperial" ? "default" : "outline"}
              onClick={() => onSystem("imperial")}
            >
              Imperial
            </Button>
          </div>
          <label className="flex items-center gap-2 text-sm">
            Step length
            <Input
              className="w-24"
              inputMode="decimal"
              value={
                Number.isFinite(stepDisplay)
                  ? String(Math.round(stepDisplay * 100) / 100)
                  : ""
              }
              onChange={(event) => {
                const meters = metersFromInput(
                  Number(event.target.value),
                  system
                )
                if (meters > 0) onStepLengthM(meters)
              }}
            />
            {lengthUnit}
          </label>
        </div>
      </div>

      <div className="space-y-1 border-t border-border/60 pt-3 text-sm">
        <p>{model.scale.text}</p>
        {model.sunReachesPastMercury ? (
          <p className="text-amber-700 dark:text-amber-400">
            At this size the Sun would reach past Mercury&apos;s stop.
          </p>
        ) : null}
        <p className="text-muted-foreground">
          Print portrait at 100%, not “fit to page”. Default space is{" "}
          {DEFAULT_WALK_LENGTH_M} m.
        </p>
      </div>

      <div>
        <Button type="button" onClick={onPrint}>
          Print walk guide and stop cards
        </Button>
      </div>
    </section>
  )
}
