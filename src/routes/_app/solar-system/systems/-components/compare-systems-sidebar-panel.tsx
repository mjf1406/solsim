import { createPortal } from "react-dom"
import { ChevronUp } from "lucide-react"

import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  SYSTEM_REGISTRY,
  type SystemSlug,
} from "@/lib/solar-system/systems/system-registry"
import { cn } from "@/lib/utils"

import type { CompareMode } from "./planetary-system-canvas"

const MODE_WIDTH_REF = "Side by side"

export function CompareSystemsSidebarPortal({
  pageSlug,
  compareSlugs,
  compareMode,
  onToggleSlug,
  onCompareModeChange,
}: {
  pageSlug: SystemSlug
  compareSlugs: readonly SystemSlug[]
  compareMode: CompareMode
  onToggleSlug: (slug: SystemSlug) => void
  onCompareModeChange: (mode: CompareMode) => void
}) {
  const { rightSidebarContentMount } = useAppHeaderSlots()
  if (!rightSidebarContentMount) return null
  const modeLabel = compareMode === "concentric" ? "Concentric" : "Side by side"
  const others = SYSTEM_REGISTRY.filter((entry) => entry.slug !== pageSlug)

  return createPortal(
    <div className="mb-2">
      <Collapsible
        defaultOpen={false}
        className="group/compare-collapsible rounded-xl border border-sidebar-border bg-sidebar/40 px-2 py-2"
      >
        <div className="flex w-full items-center gap-2">
          <CollapsibleTrigger className="-mx-1 w-fit shrink-0 rounded-xl px-1 py-1.5 text-left text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent/60 focus-visible:ring-2">
            Compare
          </CollapsibleTrigger>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-label={`Comparison layout, currently ${modeLabel}. Click to switch.`}
              onClick={(event) => {
                event.preventDefault()
                onCompareModeChange(
                  compareMode === "sideBySide" ? "concentric" : "sideBySide"
                )
              }}
            >
              <span className="inline-grid justify-items-center">
                <span className="invisible col-start-1 row-start-1" aria-hidden>
                  {MODE_WIDTH_REF}
                </span>
                <span className="col-start-1 row-start-1">{modeLabel}</span>
              </span>
            </Button>
            <CollapsibleTrigger
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-xl",
                "hover:bg-sidebar-accent/60 focus-visible:ring-2"
              )}
            >
              <ChevronUp
                aria-hidden
                className="size-4 text-sidebar-foreground/70 transition-transform duration-200 group-data-[state=open]/compare-collapsible:rotate-180"
              />
              <span className="sr-only">Toggle compare options</span>
            </CollapsibleTrigger>
          </div>
        </div>
        <CollapsibleContent>
          <div className="space-y-3 border-t border-sidebar-border/80 px-1 pt-3 pb-1">
            <p className="text-xs leading-snug text-sidebar-foreground/80">
              Add another system at the same size and distance scale. Side by
              side places them in a row. Drag a name on the canvas to move one.
              Concentric stacks them on one center so you can compare orbits.
              Added systems use a colored dashed ring.
            </p>
            <ul className="flex flex-wrap gap-1.5">
              {others.map((entry) => {
                const on = compareSlugs.includes(entry.slug)
                return (
                  <li key={entry.slug}>
                    <Button
                      type="button"
                      size="sm"
                      variant={on ? "default" : "secondary"}
                      aria-pressed={on}
                      onClick={() => onToggleSlug(entry.slug)}
                    >
                      {entry.name}
                    </Button>
                  </li>
                )
              })}
            </ul>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>,
    rightSidebarContentMount
  )
}
