import {
  shownTiltDeg,
  type TiltBody,
  type TiltOverrides,
} from "@/lib/solar-system/tilt/tilt-model"
import { cn } from "@/lib/utils"

import { TiltBodyGraphic } from "./tilt-body-graphic"

export function TiltCompareCanvas({
  bodies,
  overrides,
  selectedId,
  onSelect,
}: {
  bodies: TiltBody[]
  overrides: TiltOverrides
  selectedId: string | null
  onSelect: (catalogId: string) => void
}) {
  return (
    <div>
      <p className="mb-3 text-sm text-muted-foreground">
        Gold is north. Blue is south. The dashed line is straight up from the
        orbit.
      </p>
      <ul className="flex flex-wrap justify-center gap-2">
        {bodies.map((body) => {
          const shown = shownTiltDeg(
            body.obliquityDeg,
            overrides[body.catalogId]
          )
          const custom = overrides[body.catalogId] != null
          const selected = body.catalogId === selectedId
          return (
            <li key={body.catalogId}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onSelect(body.catalogId)}
                className={cn(
                  "flex w-28 flex-col items-center gap-1 rounded-xl px-1 py-2 text-center ring-ring outline-none",
                  "hover:bg-muted/70 focus-visible:ring-2",
                  selected && "bg-primary/10 ring-2 ring-primary"
                )}
              >
                <TiltBodyGraphic
                  body={body}
                  shownTiltDeg={shown}
                  sizePx={96}
                  tone="light"
                  showUpright
                />
                <span className="text-sm leading-tight font-medium">
                  {body.name}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {Math.round(shown)}°{custom ? " set" : ""}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
