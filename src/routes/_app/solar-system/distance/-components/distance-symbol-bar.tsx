import { useMemo } from "react"

import { BodySymbolBarTrack } from "@/components/solar-system/body-symbol-bar-shell"
import { useSymbolBarIconMode } from "@/components/solar-system/symbol-bar-icon-mode"
import { SymbolBarIconToggle } from "@/components/solar-system/symbol-bar-icon-toggle"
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
import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"
import {
  DISTANCE_REGIONS,
  type DistanceRegion,
} from "@/lib/solar-system/distance-regions"
import {
  isSizeBodyIdVisibleUnderFilter,
  type SizeBodyDisplayFilter,
} from "@/lib/solar-system/body-type-display"
import { bodyDiskSrc } from "@/lib/solar-system/placeholders"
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

/** Short AU label for toolbar tooltips. Earth is "1 AU". */
export function formatSymbolBarAu(km: number): string | null {
  if (!Number.isFinite(km) || km < 0) return null
  const au = km / KM_PER_AU
  if (au < 0.05) return "0 AU"
  const maximumFractionDigits = au >= 100 ? 0 : au >= 10 ? 1 : 2
  return `${au.toLocaleString("en-US", { maximumFractionDigits })} AU`
}

function rowTooltip(label: string, km: number, nearest: boolean): string {
  const au = formatSymbolBarAu(km)
  const parts = au ? [label, au] : [label]
  if (nearest) parts.push("in view")
  return parts.join(" · ")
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
  const [iconMode, setIconMode] = useSymbolBarIconMode()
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

  const showingArt = iconMode === "art"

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
        const href =
          row.kind === "region"
            ? row.region.iconSrc
            : showingArt
              ? bodyDiskSrc(row.body.row.name, row.body.kind)
              : row.href
        const invertForDark =
          row.kind === "region" ? !row.region.iconKeepColors : !showingArt
        const tip = rowTooltip(label, row.sortKm, nearest)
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
                aria-label={nearest ? `${tip}, closest to the map center` : tip}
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
                    invertForDark && "dark:filter-[invert(1)_brightness(1.1)]"
                  )}
                  draggable={false}
                />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={6}>
              {tip}
            </TooltipContent>
          </Tooltip>
        )
      })}
      <SymbolBarIconToggle mode={iconMode} onModeChange={setIconMode} />
    </BodySymbolBarTrack>
  )
}
