import { createPortal } from "react-dom"
import { ChevronUp } from "lucide-react"

import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import type { OrbitPathModel } from "@/lib/solar-system/orbits/orbit-path-sample"
import { cn } from "@/lib/utils"

const WIDTH_REF = "Keplerian"

export function SystemOrbitModelSidebarPortal({
  orbitModel,
  onOrbitModelChange,
}: {
  orbitModel: OrbitPathModel
  onOrbitModelChange: (model: OrbitPathModel) => void
}) {
  const { rightSidebarContentMount } = useAppHeaderSlots()
  if (!rightSidebarContentMount) return null
  const label = orbitModel === "kepler" ? "Keplerian" : "Circular"
  const next: OrbitPathModel = orbitModel === "kepler" ? "circle" : "kepler"

  return createPortal(
    <div className="mb-2">
      <Collapsible
        defaultOpen={false}
        className="group/orbit-model-collapsible rounded-xl border border-sidebar-border bg-sidebar/40 px-2 py-2"
      >
        <div className="flex w-full items-center gap-2">
          <CollapsibleTrigger className="-mx-1 w-fit shrink-0 rounded-xl px-1 py-1.5 text-left text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent/60 focus-visible:ring-2">
            Orbits
          </CollapsibleTrigger>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="default"
              size="sm"
              aria-label={`Orbit shape, currently ${label}. Click to switch.`}
              onClick={(event) => {
                event.preventDefault()
                onOrbitModelChange(next)
              }}
            >
              <span className="inline-grid justify-items-center">
                <span className="invisible col-start-1 row-start-1" aria-hidden>
                  {WIDTH_REF}
                </span>
                <span className="col-start-1 row-start-1">{label}</span>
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
                className="size-4 text-sidebar-foreground/70 transition-transform duration-200 group-data-[state=open]/orbit-model-collapsible:rotate-180"
              />
              <span className="sr-only">Toggle orbit shape explainer</span>
            </CollapsibleTrigger>
          </div>
        </div>
        <CollapsibleContent>
          <div className="space-y-2 border-t border-sidebar-border/80 px-1 pt-3 pb-1 text-xs leading-snug text-sidebar-foreground/85">
            <p>
              <span className="font-medium text-sidebar-foreground">
                Circular
              </span>{" "}
              draws every path as a ring at the average distance. That is easier
              to read, and it is not the real shape.
            </p>
            <p>
              <span className="font-medium text-sidebar-foreground">
                Keplerian
              </span>{" "}
              draws the oval from the snapshot. Bodies move faster when they are
              closer to the host.
            </p>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>,
    rightSidebarContentMount
  )
}
