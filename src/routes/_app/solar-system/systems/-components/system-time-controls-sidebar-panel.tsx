import { createPortal } from "react-dom"
import { ChevronUp, Pause, Play } from "lucide-react"

import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Switch } from "@/components/ui/switch"
import {
  DEFAULT_SYSTEM_TIME_SPEED_INDEX,
  SYSTEM_TIME_SPEED_PRESETS,
  type SystemTimeSpeedPreset,
} from "@/lib/solar-system/systems/system-time"
import { cn } from "@/lib/utils"

const SPEED_WIDTH_REF = "Real time"

export function SystemTimeControlsSidebarPortal({
  paused,
  onPausedChange,
  speedIndex,
  onSpeedIndexChange,
  rotationEnabled,
  onRotationEnabledChange,
  revolutionEnabled,
  onRevolutionEnabledChange,
}: {
  paused: boolean
  onPausedChange: (paused: boolean) => void
  speedIndex: number
  onSpeedIndexChange: (index: number) => void
  rotationEnabled: boolean
  onRotationEnabledChange: (enabled: boolean) => void
  revolutionEnabled: boolean
  onRevolutionEnabledChange: (enabled: boolean) => void
}) {
  const { rightSidebarContentMount } = useAppHeaderSlots()
  if (!rightSidebarContentMount) return null
  const preset: SystemTimeSpeedPreset =
    SYSTEM_TIME_SPEED_PRESETS[speedIndex] ??
    SYSTEM_TIME_SPEED_PRESETS[DEFAULT_SYSTEM_TIME_SPEED_INDEX]!

  return createPortal(
    <div className="mb-2">
      <Collapsible
        defaultOpen={false}
        className="group/time-collapsible rounded-xl border border-sidebar-border bg-sidebar/40 px-2 py-2"
      >
        <div className="flex w-full items-center gap-2">
          <CollapsibleTrigger className="-mx-1 w-fit shrink-0 rounded-xl px-1 py-1.5 text-left text-sm font-medium text-sidebar-foreground ring-sidebar-ring outline-none hover:bg-sidebar-accent/60 focus-visible:ring-2">
            Time
          </CollapsibleTrigger>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="default"
              size="icon-sm"
              aria-label={paused ? "Play" : "Pause"}
              aria-pressed={!paused}
              onClick={(event) => {
                event.preventDefault()
                onPausedChange(!paused)
              }}
            >
              {paused ? (
                <Play aria-hidden className="size-4" />
              ) : (
                <Pause aria-hidden className="size-4" />
              )}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-label={`Cycle simulation speed (currently ${preset.label})`}
              onClick={(event) => {
                event.preventDefault()
                onSpeedIndexChange(
                  (speedIndex + 1) % SYSTEM_TIME_SPEED_PRESETS.length
                )
              }}
            >
              <span className="inline-grid justify-items-center">
                <span className="invisible col-start-1 row-start-1" aria-hidden>
                  {SPEED_WIDTH_REF}
                </span>
                <span className="col-start-1 row-start-1">{preset.label}</span>
              </span>
            </Button>
            <CollapsibleTrigger
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-xl text-sidebar-foreground",
                "hover:bg-sidebar-accent/60 focus-visible:ring-2"
              )}
            >
              <ChevronUp
                aria-hidden
                className="size-4 text-sidebar-foreground/70 transition-transform duration-200 group-data-[state=open]/time-collapsible:rotate-180"
              />
              <span className="sr-only">Toggle time options</span>
            </CollapsibleTrigger>
          </div>
        </div>
        <CollapsibleContent>
          <div className="space-y-3 border-t border-sidebar-border/80 px-1 pt-3 pb-1">
            <p className="text-xs leading-snug text-sidebar-foreground/80">
              One clock runs the whole system. Rotation spins the world and its
              moons. Revolution moves them along their orbits. A tidally locked
              moon keeps its pointer line aimed at the world while both are on.
            </p>
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-medium text-sidebar-foreground">
                Rotation
              </span>
              <Switch
                checked={rotationEnabled}
                onCheckedChange={onRotationEnabledChange}
                aria-label="Animate rotation"
              />
            </div>
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-medium text-sidebar-foreground">
                Revolution
              </span>
              <Switch
                checked={revolutionEnabled}
                onCheckedChange={onRevolutionEnabledChange}
                aria-label="Animate orbits"
              />
            </div>
            <div
              role="group"
              aria-label="Simulation speed presets"
              className="flex flex-wrap gap-1.5"
            >
              {SYSTEM_TIME_SPEED_PRESETS.map((speed, index) => (
                <Button
                  key={speed.key}
                  type="button"
                  variant={speedIndex === index ? "default" : "secondary"}
                  size="sm"
                  aria-pressed={speedIndex === index}
                  onClick={() => onSpeedIndexChange(index)}
                >
                  {speed.label}
                </Button>
              ))}
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>,
    rightSidebarContentMount
  )
}
