import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import {
  classifyTravelAutoPausePreset,
  TRAVEL_AUTO_PAUSE_PRESETS,
  travelAutoPauseIsActive,
  travelAutoPausePreset,
  type TravelAutoPauseConfig,
} from "@/lib/solar-system/distance/travel-auto-pause"
import { cn } from "@/lib/utils"

const KIND_TOGGLES: {
  key: keyof TravelAutoPauseConfig
  label: string
}[] = [
  { key: "planets", label: "Major planets" },
  { key: "dwarfs", label: "Dwarf planets" },
  { key: "moons", label: "Moons" },
  { key: "asteroids", label: "Asteroids" },
  { key: "comets", label: "Comets" },
  { key: "story", label: "Story notes" },
]

export function TravelAutoPauseControls({
  config,
  onConfigChange,
  idPrefix = "travel-auto-pause",
}: {
  config: TravelAutoPauseConfig
  onConfigChange: (next: TravelAutoPauseConfig) => void
  idPrefix?: string
}) {
  const activePreset = classifyTravelAutoPausePreset(config)

  return (
    <div className="space-y-3">
      <p className="text-xs leading-snug text-sidebar-foreground/80">
        Stop the trip when the map reaches a body or a story note. Turn kinds on
        together. Moons follow major planets, dwarf planets, or both.
      </p>
      <div className="flex flex-wrap gap-1.5">
        {TRAVEL_AUTO_PAUSE_PRESETS.map((preset) => (
          <Button
            key={preset.id}
            type="button"
            size="sm"
            variant={activePreset === preset.id ? "default" : "outline"}
            className="h-7 rounded-full px-2.5 text-[11px]"
            aria-pressed={activePreset === preset.id}
            onClick={() => onConfigChange(travelAutoPausePreset(preset.id))}
          >
            {preset.label}
          </Button>
        ))}
      </div>
      <ul className="space-y-2">
        {KIND_TOGGLES.map((row) => (
          <li key={row.key} className="flex items-center justify-between gap-3">
            <label
              htmlFor={`${idPrefix}-${row.key}`}
              className="text-xs text-sidebar-foreground"
            >
              {row.label}
            </label>
            <Switch
              id={`${idPrefix}-${row.key}`}
              checked={config[row.key]}
              onCheckedChange={(checked) =>
                onConfigChange({ ...config, [row.key]: checked === true })
              }
              aria-label={row.label}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}

export function TravelAutoPausePopover({
  config,
  onConfigChange,
}: {
  config: TravelAutoPauseConfig
  onConfigChange: (next: TravelAutoPauseConfig) => void
}) {
  const active = travelAutoPauseIsActive(config)
  const preset = classifyTravelAutoPausePreset(config)
  const presetLabel =
    preset === "custom"
      ? "Custom"
      : (TRAVEL_AUTO_PAUSE_PRESETS.find((item) => item.id === preset)?.label ??
        "Off")

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="sm"
          variant={active ? "default" : "secondary"}
          className={cn("h-7 shrink-0 rounded-full px-2 text-xs")}
          aria-label={`Auto-pause: ${presetLabel}`}
          aria-pressed={active}
        >
          Pause at
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        side="top"
        className="w-72 border border-border bg-background p-3 text-foreground"
      >
        <p className="mb-2 text-sm font-medium">Auto-pause at</p>
        <TravelAutoPauseControls
          config={config}
          onConfigChange={onConfigChange}
          idPrefix="travel-auto-pause-bar"
        />
      </PopoverContent>
    </Popover>
  )
}
