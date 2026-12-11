import { createPortal } from "react-dom"

import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { cn } from "@/lib/utils"
import { ChevronUp } from "lucide-react"

const STORY_TOGGLE_WIDTH_REF = "Hide"

export function DistanceStorySidebarPortal({
  storyOn,
  onStoryOnChange,
}: {
  storyOn: boolean
  onStoryOnChange: (next: boolean) => void
}) {
  const { rightSidebarContentMount } = useAppHeaderSlots()
  if (!rightSidebarContentMount) return null
  return createPortal(
    <DistanceStoryCollapsibleSection
      storyOn={storyOn}
      onStoryOnChange={onStoryOnChange}
    />,
    rightSidebarContentMount
  )
}

function DistanceStoryCollapsibleSection({
  storyOn,
  onStoryOnChange,
}: {
  storyOn: boolean
  onStoryOnChange: (next: boolean) => void
}) {
  const toggleLabel = storyOn ? "Hide" : "Show"

  return (
    <div className="mb-2">
      <Collapsible
        defaultOpen={false}
        className="group/story-collapsible rounded-xl border border-sidebar-border bg-sidebar/40 px-2 py-2"
      >
        <div className="flex w-full items-center gap-2">
          <CollapsibleTrigger
            className={cn(
              "w-fit shrink-0 rounded-xl px-1 py-1.5 text-left text-sm font-medium text-sidebar-foreground ring-sidebar-ring outline-none",
              "-mx-1 hover:bg-sidebar-accent/60 focus-visible:ring-2"
            )}
          >
            Story
          </CollapsibleTrigger>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="default"
              size="sm"
              className="shrink-0"
              aria-label={
                storyOn
                  ? "Hide story notes on the distance map"
                  : "Show story notes on the distance map"
              }
              aria-pressed={storyOn}
              onClick={(event) => {
                event.preventDefault()
                onStoryOnChange(!storyOn)
              }}
            >
              <span className="inline-grid justify-items-center">
                <span className="invisible col-start-1 row-start-1" aria-hidden>
                  {STORY_TOGGLE_WIDTH_REF}
                </span>
                <span className="col-start-1 row-start-1 flex justify-center">
                  {toggleLabel}
                </span>
              </span>
            </Button>
            <CollapsibleTrigger
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-xl text-sidebar-foreground ring-sidebar-ring outline-none",
                "hover:bg-sidebar-accent/60 focus-visible:ring-2"
              )}
            >
              <ChevronUp
                aria-hidden
                className="size-4 text-sidebar-foreground/70 transition-transform duration-200 group-data-[state=open]/story-collapsible:rotate-180"
              />
              <span className="sr-only">Toggle story notes explainer</span>
            </CollapsibleTrigger>
          </div>
        </div>
        <CollapsibleContent>
          <div className="border-t border-sidebar-border/80 px-1 pt-3 pb-1">
            <p className="text-xs leading-snug text-sidebar-foreground/80">
              Short notes sit in the empty gaps as you move away from the Sun.
              They stay on unless you hide them. In light speed, auto-pause can
              stop on each note so you can read it.
            </p>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}
