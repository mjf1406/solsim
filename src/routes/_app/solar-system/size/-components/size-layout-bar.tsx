import { memo } from "react"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { SizeLayoutMode } from "@/lib/solar-system/size/size-layout"

const MODES: { id: SizeLayoutMode; label: string }[] = [
  { id: "orbit", label: "Orbit" },
  { id: "size", label: "By size" },
  { id: "stack", label: "Stack" },
]

export const SizeLayoutBar = memo(function SizeLayoutBar({
  mode,
  canReset,
  onMode,
  onReset,
}: {
  mode: SizeLayoutMode
  canReset: boolean
  onMode: (mode: SizeLayoutMode) => void
  onReset: () => void
}) {
  return (
    <div className="pointer-events-auto flex w-fit max-w-full flex-wrap items-center justify-center gap-1 rounded-full border border-border/60 bg-background/95 px-1.5 py-1 shadow-lg">
      {MODES.map((item) => (
        <Button
          key={item.id}
          type="button"
          size="sm"
          variant={mode === item.id ? "default" : "ghost"}
          className={cn(
            "h-8 rounded-full px-3",
            mode !== item.id && "text-foreground/80"
          )}
          aria-pressed={mode === item.id}
          onClick={() => onMode(item.id)}
        >
          {item.label}
        </Button>
      ))}
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex">
            <Button
              type="button"
              size="sm"
              variant={canReset ? "secondary" : "ghost"}
              className="h-8 rounded-full px-3"
              disabled={!canReset}
              onClick={onReset}
            >
              Reset
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={6}>
          Reset layout (R)
        </TooltipContent>
      </Tooltip>
    </div>
  )
})
