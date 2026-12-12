import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { bodyDiskSrc } from "@/lib/solar-system/placeholders"
import { planetSymbolHrefForDisplayName } from "@/lib/solar-system/planet-symbol"
import { cn } from "@/lib/utils"
import type { SymbolBarIconMode } from "@/components/solar-system/symbol-bar-icon-mode"

/** Switches the toolbar between planet pictures and astronomical symbols. */
export function SymbolBarIconToggle({
  mode,
  onModeChange,
}: {
  mode: SymbolBarIconMode
  onModeChange: (mode: SymbolBarIconMode) => void
}) {
  const showingArt = mode === "art"
  const toggleLabel = showingArt
    ? "Show planet symbols"
    : "Show planet pictures"
  const togglePreview = showingArt
    ? planetSymbolHrefForDisplayName("Sun")
    : bodyDiskSrc("Sun", "star")

  return (
    <>
      <span aria-hidden className="mx-0.5 h-5 w-px shrink-0 bg-border/70" />
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9 shrink-0 rounded-full p-0"
            aria-label={toggleLabel}
            aria-pressed={!showingArt}
            onClick={() => onModeChange(showingArt ? "symbol" : "art")}
          >
            {togglePreview ? (
              <img
                src={togglePreview}
                alt=""
                className={cn(
                  "size-7",
                  showingArt && "dark:filter-[invert(1)_brightness(1.1)]"
                )}
                draggable={false}
              />
            ) : null}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={6}>
          {toggleLabel}
        </TooltipContent>
      </Tooltip>
    </>
  )
}
