import { useState } from "react"
import { ChevronDown } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useSidebarHorizontalInsetPx } from "@/hooks/use-sidebar-horizontal-inset-px"
import {
  findTravelSpeedPreset,
  formatTravelSpeed,
  type TravelSpeedUnit,
} from "@/lib/solar-system/distance/light-speed"
import { cn } from "@/lib/utils"

import { useTravelCraftImage } from "./use-travel-craft-image"

export function LightSpeedBanner({
  presetId,
  paused = false,
  pausedAtBodyName = null,
  pausedForStory = false,
}: {
  presetId: string
  paused?: boolean
  pausedAtBodyName?: string | null
  pausedForStory?: boolean
}) {
  const insets = useSidebarHorizontalInsetPx()
  const [open, setOpen] = useState(false)
  const [speedUnit, setSpeedUnit] = useState<TravelSpeedUnit>("km")
  const preset = findTravelSpeedPreset(presetId)
  const shipShowing = useTravelCraftImage(preset.craft.src) === "ready"
  const marker = shipShowing ? "ship" : "glowing disc"
  const title = paused
    ? pausedForStory
      ? "Paused for story"
      : pausedAtBodyName
        ? `Paused at ${pausedAtBodyName}`
        : "Travel paused"
    : preset.fasterThanLight
      ? `You are traveling at ${preset.shortLabel}`
      : preset.id === "c1"
        ? "You are now traveling at the speed of light"
        : `You are traveling at ${preset.label} speed`

  return (
    <div
      className="pointer-events-none fixed z-[25] px-3 pt-2"
      style={{
        top: "var(--app-header-h)",
        left: insets.left,
        right: insets.right,
      }}
      aria-live="polite"
    >
      <div className="mx-auto max-w-3xl rounded-2xl border border-border/60 bg-background/80 px-3 py-2 text-center shadow-lg backdrop-blur-md sm:px-4">
        <div className="flex items-center justify-center gap-2">
          <h2 className="font-heading text-lg leading-snug tracking-tight text-balance text-foreground sm:text-2xl">
            {title}
          </h2>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="pointer-events-auto size-7 shrink-0 rounded-full"
            aria-expanded={open}
            aria-label={open ? "Hide travel details" : "Show travel details"}
            onClick={() => setOpen((value) => !value)}
          >
            <ChevronDown
              className={cn(
                "size-4 transition-transform",
                open && "rotate-180"
              )}
            />
          </Button>
        </div>
        {open ? (
          <div className="mt-2 space-y-2 text-sm leading-snug text-pretty text-foreground/90">
            <p className="text-foreground">
              Speed:{" "}
              <button
                type="button"
                className="font-inherit pointer-events-auto inline cursor-pointer border-0 bg-transparent p-0 font-medium text-inherit tabular-nums underline decoration-dotted underline-offset-4 hover:text-foreground/80"
                onClick={() =>
                  setSpeedUnit((unit) => (unit === "km" ? "mi" : "km"))
                }
                aria-label={
                  speedUnit === "km"
                    ? "Switch speed to miles per second"
                    : "Switch speed to kilometers per second"
                }
              >
                {formatTravelSpeed(preset.kmPerSecond, speedUnit)}
              </button>
            </p>
            {preset.fasterThanLight ? (
              <p className="font-medium text-amber-600 dark:text-amber-400">
                You&apos;re breaking the laws of physics! In reality, nothing
                can travel faster than light. This simulation is just speeding
                up the map so you can get places more quickly.
              </p>
            ) : null}
            {preset.id === "c1" ? (
              <p>
                Light is special because it is both a particle and a wave. The
                particle is called the{" "}
                <span className="font-medium text-foreground">photon</span>,
                which you can see as the {marker} below.
              </p>
            ) : preset.fasterThanLight ? (
              <p>
                The {marker} marks your place on the map. A real photon would be
                this bright spot only at 1× light.
              </p>
            ) : (
              <p>
                {preset.label} is much slower than light. The {marker} marks
                where you are. A real light beam would be far ahead of you.
              </p>
            )}
            {shipShowing ? null : (
              <p className="text-xs text-muted-foreground italic">
                The disc is drawn larger than a real photon so you can see it.
              </p>
            )}
          </div>
        ) : null}
      </div>
    </div>
  )
}
