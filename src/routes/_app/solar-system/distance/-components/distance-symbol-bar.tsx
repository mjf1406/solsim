import { useMemo } from "react"

import { BodySymbolBarTrack } from "@/components/solar-system/body-symbol-bar-shell"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  useDistanceCameraKm,
  type DistanceCameraKmStore,
} from "@/lib/solar-system/distance/distance-camera-km"
import {
  DISTANCE_REGIONS,
  type DistanceRegion,
} from "@/lib/solar-system/distance-regions"
import {
  isSizeBodyIdVisibleUnderFilter,
  type SizeBodyDisplayFilter,
} from "@/lib/solar-system/body-type-display"
import { planetSymbolHrefForDisplayName } from "@/lib/solar-system/planet-symbol"
import { cn } from "@/lib/utils"

import {
  collectDistanceBodies,
  type DistanceBody,
  type SolarSystemJson,
  type SizePageModel,
} from "../-data"

function symbolHref(body: DistanceBody): string | null {
  return planetSymbolHrefForDisplayName(body.row.name)
}

function isSymbolBarBody(body: DistanceBody): boolean {
  if (body.kind === "star") return body.row.name === "Sun"
  if (body.kind === "planet" || body.kind === "dwarf") {
    return planetSymbolHrefForDisplayName(body.row.name) != null
  }
  return false
}

type SymbolBarRow =
  | { kind: "body"; body: DistanceBody; href: string; sortKm: number }
  | { kind: "region"; region: DistanceRegion; sortKm: number }

function rowKey(row: SymbolBarRow): string {
  return row.kind === "body" ? row.body.canvasId : row.region.canvasId
}

export function DistanceSymbolBar({
  model,
  json,
  bodyDisplayFilter,
  pxPerKmSize,
  cameraKmStore,
  selectedBodyId,
  onSelectBody,
}: {
  model: SizePageModel
  json: SolarSystemJson
  bodyDisplayFilter: SizeBodyDisplayFilter
  pxPerKmSize: number
  /** Km at the map center. The closest symbol gets a soft ring. */
  cameraKmStore: DistanceCameraKmStore
  selectedBodyId: string | null
  onSelectBody: (bodyId: string) => void
}) {
  const centerKmFromSun = useDistanceCameraKm(cameraKmStore)
  const distanceBodies = useMemo(
    () => collectDistanceBodies(model, json),
    [model, json]
  )

  const rows = useMemo(() => {
    const filtered = distanceBodies.filter(
      (body) =>
        isSymbolBarBody(body) &&
        isSizeBodyIdVisibleUnderFilter(
          model,
          bodyDisplayFilter,
          body.canvasId,
          pxPerKmSize,
          0
        )
    )
    const sun = filtered.find((body) => body.kind === "star")
    const nonSun = filtered
      .filter((body) => body.kind !== "star")
      .slice()
      .sort((a, b) => a.distanceFromSunKm - b.distanceFromSunKm)

    const merged: SymbolBarRow[] = []
    for (const body of nonSun) {
      const href = symbolHref(body)
      if (!href) continue
      merged.push({
        kind: "body",
        body,
        href,
        sortKm: body.distanceFromSunKm,
      })
    }
    for (const region of DISTANCE_REGIONS) {
      merged.push({
        kind: "region",
        region,
        sortKm: (region.innerKm + region.outerKm) / 2,
      })
    }
    merged.sort((a, b) => a.sortKm - b.sortKm)

    const out: SymbolBarRow[] = []
    if (sun) {
      const href = symbolHref(sun)
      if (href) out.push({ kind: "body", body: sun, href, sortKm: 0 })
    }
    out.push(...merged)
    return out
  }, [distanceBodies, model, bodyDisplayFilter, pxPerKmSize])

  const nearestKey = useMemo(() => {
    if (centerKmFromSun == null || rows.length === 0) return null
    let bestKey: string | null = null
    let bestDist = Infinity
    for (const row of rows) {
      const dist = Math.abs(row.sortKm - centerKmFromSun)
      if (dist < bestDist) {
        bestDist = dist
        bestKey = rowKey(row)
      }
    }
    return bestKey
  }, [centerKmFromSun, rows])

  if (rows.length === 0) return null

  return (
    <BodySymbolBarTrack>
      {rows.map((row) => {
        const key = rowKey(row)
        const selected =
          row.kind === "body"
            ? row.body.canvasId === selectedBodyId
            : row.region.canvasId === selectedBodyId
        const nearest = key === nearestKey && !selected
        const label = row.kind === "body" ? row.body.row.name : row.region.label
        const href = row.kind === "body" ? row.href : row.region.iconSrc
        const keepColors = row.kind === "region" && row.region.iconKeepColors
        return (
          <Tooltip key={key}>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={cn(
                  "size-9 shrink-0 rounded-full p-0",
                  selected &&
                    "ring-2 ring-primary ring-offset-2 ring-offset-background",
                  nearest &&
                    "ring-1 ring-sky-300/80 ring-offset-1 ring-offset-background"
                )}
                aria-label={
                  nearest ? `${label}, closest to the map center` : label
                }
                aria-pressed={selected}
                onClick={() =>
                  onSelectBody(
                    row.kind === "body"
                      ? row.body.canvasId
                      : row.region.canvasId
                  )
                }
              >
                <img
                  src={href}
                  alt=""
                  className={cn(
                    "size-7",
                    !keepColors && "dark:filter-[invert(1)_brightness(1.1)]"
                  )}
                  draggable={false}
                />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={6}>
              {nearest ? `${label} · in view` : label}
            </TooltipContent>
          </Tooltip>
        )
      })}
    </BodySymbolBarTrack>
  )
}
