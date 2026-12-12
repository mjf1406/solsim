import { useState } from "react"

import { BodySymbolBarTrack } from "@/components/solar-system/body-symbol-bar-shell"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { kindIsVisible } from "@/lib/solar-system/systems/satellite-filter"
import type { SatelliteDisplayFilter } from "@/lib/solar-system/systems/satellite-filter"
import {
  HOST_LOCAL_ID,
  satelliteLocalId,
  systemBodyId,
  type PlanetarySystemModel,
} from "@/lib/solar-system/systems/system-model"
import { cn } from "@/lib/utils"

function SymbolChip({
  label,
  href,
  selected,
  onSelect,
}: {
  label: string
  href: string | null
  selected: boolean
  onSelect: () => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <Tooltip
      open={href ? undefined : open}
      onOpenChange={href ? undefined : setOpen}
    >
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size={href ? "icon" : "sm"}
          className={cn(
            href ? "size-9 rounded-full p-0" : "h-9 rounded-full px-2 text-xs",
            selected &&
              "ring-2 ring-primary ring-offset-2 ring-offset-background"
          )}
          aria-label={label}
          aria-pressed={selected}
          onClick={onSelect}
        >
          {href ? (
            <img
              src={href}
              alt=""
              className="size-7 dark:filter-[invert(1)_brightness(1.1)]"
              draggable={false}
            />
          ) : (
            label
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

export function SystemSymbolBar({
  primary,
  systems,
  filter,
  selectedBodyId,
  onSelectBody,
}: {
  primary: PlanetarySystemModel
  systems: readonly PlanetarySystemModel[]
  filter: SatelliteDisplayFilter
  selectedBodyId: string | null
  onSelectBody: (bodyId: string) => void
}) {
  const chips: { id: string; label: string; href: string | null }[] = []

  if (kindIsVisible(filter, "host")) {
    chips.push({
      id: systemBodyId(primary.slug, HOST_LOCAL_ID),
      label: primary.name,
      href: primary.symbolHref ?? primary.diskSrc,
    })
  }

  if (kindIsVisible(filter, "majorMoon")) {
    for (const satellite of primary.satellites) {
      if (satellite.category !== "majorMoon") continue
      chips.push({
        id: systemBodyId(primary.slug, satelliteLocalId(satellite)),
        label: satellite.name,
        href: satellite.diskSrc,
      })
    }
  }

  if (kindIsVisible(filter, "artificial")) {
    for (const satellite of primary.satellites) {
      if (satellite.category !== "artificial") continue
      chips.push({
        id: systemBodyId(primary.slug, satelliteLocalId(satellite)),
        label: satellite.name,
        href: null,
      })
    }
  }

  for (const system of systems) {
    if (system.slug === primary.slug) continue
    chips.push({
      id: systemBodyId(system.slug, HOST_LOCAL_ID),
      label: system.name,
      href: system.symbolHref ?? system.diskSrc,
    })
  }

  if (chips.length === 0) return null

  return (
    <BodySymbolBarTrack>
      {chips.map((chip) => (
        <SymbolChip
          key={chip.id}
          label={chip.label}
          href={chip.href}
          selected={selectedBodyId === chip.id}
          onSelect={() => onSelectBody(chip.id)}
        />
      ))}
    </BodySymbolBarTrack>
  )
}
