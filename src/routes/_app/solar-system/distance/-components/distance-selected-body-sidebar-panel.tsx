import { useId, useMemo, useState, type ReactNode } from "react"
import {
  ChevronUp,
  CircleDot,
  Crosshair,
  ExternalLink,
  Ruler,
  Scan,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { ReadingKeyword } from "@/components/reading/reading-keyword"
import { SwitchableReadingNumber } from "@/components/reading/switchable-reading-number"
import { formatLightTimeFromKm } from "@/lib/solar-system/distance/distance-units"
import { planetSymbolHrefForDisplayName } from "@/lib/solar-system/planet-symbol"
import {
  formatScaledDiameter,
  scaledDiameterMm,
  spokenScaledDiameterSentence,
  type ScaledDiameterUnitSystem,
} from "@/lib/solar-system/scale/scaled-diameter-format"
import {
  findDistanceRegionByCanvasId,
  formatDistanceRegionAuTitle,
  type DistanceRegion,
} from "@/lib/solar-system/distance-regions"
import { cn } from "@/lib/utils"

import {
  collectDistanceBodies,
  findDistanceBodyDetail,
  formatDistanceNumber,
  formatDistancePx,
  KM_PER_AU,
  spokenDistanceSentence,
  type DistanceBodyDetail,
  type SolarSystemJson,
  type SizePageModel,
} from "../-data"
import {
  bodyDiameterPositionIntro,
  findSizeBodyDetail,
  findSizeRowNameById,
} from "../../size/-data"

const QUICK_PICK_NAMES = [
  "Sun",
  "Earth",
  "Moon",
  "Mars",
  "Jupiter",
  "Neptune",
] as const

const ORBIT_KEYWORD_POPOVER_PROPS = {
  side: "bottom" as const,
  align: "start" as const,
  className:
    "border border-sidebar-border bg-sidebar/95 text-sidebar-foreground backdrop-blur-sm max-w-xs",
}

export function SidebarStatsDataCollapsible({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <Collapsible
      defaultOpen={false}
      className="group/sidebar-stats-dl rounded-xl border border-sidebar-border bg-sidebar/40 px-2 py-2"
    >
      <div className="flex w-full items-center gap-2">
        <CollapsibleTrigger
          className={cn(
            "w-fit shrink-0 rounded-xl px-1 py-1.5 text-left text-sm font-medium text-sidebar-foreground ring-sidebar-ring outline-none",
            "-mx-1 hover:bg-sidebar-accent/60 focus-visible:ring-2"
          )}
        >
          {title}
        </CollapsibleTrigger>
        <CollapsibleTrigger
          className={cn(
            "ml-auto flex size-8 shrink-0 items-center justify-center rounded-xl text-sidebar-foreground ring-sidebar-ring outline-none",
            "hover:bg-sidebar-accent/60 focus-visible:ring-2"
          )}
        >
          <ChevronUp
            aria-hidden
            className="size-4 text-sidebar-foreground/70 transition-transform duration-200 group-data-[state=open]/sidebar-stats-dl:rotate-180"
          />
          <span className="sr-only">Toggle {title} section</span>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent className="border-t border-sidebar-border/80 px-1 pt-3 pb-1">
        {children}
      </CollapsibleContent>
    </Collapsible>
  )
}

export function DistanceRegionSidebarPanel({
  region,
  pxPerKmDistance,
  pxPerMm,
  isCalibrated,
  onOpenCalibration,
}: {
  region: DistanceRegion
  pxPerKmDistance: number
  pxPerMm: number
  isCalibrated: boolean
  onOpenCalibration: () => void
}) {
  const [distanceUnit, setDistanceUnit] = useState<"km" | "mi">("km")
  const [scaledUnitSystem, setScaledUnitSystem] =
    useState<ScaledDiameterUnitSystem>("metric")

  const innerKm = region.innerKm
  const outerKm = region.outerKm
  const widthKm = outerKm - innerKm
  const innerAuTitle = formatDistanceRegionAuTitle(region.innerAu)
  const outerAuTitle = formatDistanceRegionAuTitle(region.outerAu)

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h2 className="font-heading text-lg font-semibold text-sidebar-foreground">
          {region.label}
        </h2>
        <p className="mt-2 text-base leading-snug text-sidebar-foreground/85">
          {region.description}
        </p>
      </div>
      <SidebarStatsDataCollapsible title="Region measurements">
        <dl className="space-y-2 text-base text-sidebar-foreground/90">
          <DistanceRow
            title={
              <span className="text-sidebar-foreground/60">
                Inner edge ({innerAuTitle})
              </span>
            }
            km={innerKm}
            pxPerKmDistance={pxPerKmDistance}
            pxPerMm={pxPerMm}
            isCalibrated={isCalibrated}
            onOpenCalibration={onOpenCalibration}
            distanceUnit={distanceUnit}
            onToggleUnit={() =>
              setDistanceUnit((u) => (u === "km" ? "mi" : "km"))
            }
            scaledUnitSystem={scaledUnitSystem}
            onToggleScaledUnit={() =>
              setScaledUnitSystem((s) =>
                s === "metric" ? "imperial" : "metric"
              )
            }
            sayThisTitle={`Say this ${region.label} inner edge distance`}
          />
          <DistanceRow
            title={
              <span className="text-sidebar-foreground/60">
                Outer edge ({outerAuTitle})
              </span>
            }
            km={outerKm}
            pxPerKmDistance={pxPerKmDistance}
            pxPerMm={pxPerMm}
            isCalibrated={isCalibrated}
            onOpenCalibration={onOpenCalibration}
            distanceUnit={distanceUnit}
            onToggleUnit={() =>
              setDistanceUnit((u) => (u === "km" ? "mi" : "km"))
            }
            scaledUnitSystem={scaledUnitSystem}
            onToggleScaledUnit={() =>
              setScaledUnitSystem((s) =>
                s === "metric" ? "imperial" : "metric"
              )
            }
            sayThisTitle={`Say this ${region.label} outer edge distance`}
          />
          <DistanceRow
            title={
              <span className="text-sidebar-foreground/60">
                Approximate width
              </span>
            }
            km={widthKm}
            pxPerKmDistance={pxPerKmDistance}
            pxPerMm={pxPerMm}
            isCalibrated={isCalibrated}
            onOpenCalibration={onOpenCalibration}
            distanceUnit={distanceUnit}
            onToggleUnit={() =>
              setDistanceUnit((u) => (u === "km" ? "mi" : "km"))
            }
            scaledUnitSystem={scaledUnitSystem}
            onToggleScaledUnit={() =>
              setScaledUnitSystem((s) =>
                s === "metric" ? "imperial" : "metric"
              )
            }
            sayThisTitle={`Say this ${region.label} width`}
          />
        </dl>
      </SidebarStatsDataCollapsible>
    </div>
  )
}

type DistanceFromSunSidebarSectionProps = {
  detailSize: NonNullable<ReturnType<typeof findSizeBodyDetail>>
  detailDistance: DistanceBodyDetail
  model: SizePageModel
  distanceKmById: Map<string, number>
  pxPerKmDistance: number
  pxPerMm: number
  isCalibrated: boolean
  onOpenCalibration: () => void
  /** When true, add how long light takes to travel from the Sun. */
  showLightTravelFromSun?: boolean
}

/** "Distance from the Sun" (or parent) prose + orbit distances collapsible — shared with orbits page. */
export function DistanceFromSunSidebarSection({
  detailSize,
  detailDistance,
  model,
  distanceKmById,
  pxPerKmDistance,
  pxPerMm,
  isCalibrated,
  onOpenCalibration,
  showLightTravelFromSun = false,
}: DistanceFromSunSidebarSectionProps) {
  const [distanceUnit, setDistanceUnit] = useState<"km" | "mi">("km")
  const [scaledUnitSystem, setScaledUnitSystem] =
    useState<ScaledDiameterUnitSystem>("metric")

  const kmFromSun = detailDistance.distanceFromSunKm

  const prevKm = detailDistance.prevSunOrbiterId
    ? (distanceKmById.get(detailDistance.prevSunOrbiterId) ?? null)
    : null
  const nextKm = detailDistance.nextSunOrbiterId
    ? (distanceKmById.get(detailDistance.nextSunOrbiterId) ?? null)
    : null

  const dPrevKm =
    prevKm != null && Number.isFinite(prevKm) && Number.isFinite(kmFromSun)
      ? Math.abs(kmFromSun - prevKm)
      : null
  const dNextKm =
    nextKm != null && Number.isFinite(nextKm) && Number.isFinite(kmFromSun)
      ? Math.abs(nextKm - kmFromSun)
      : null

  const prevName = detailDistance.prevSunOrbiterId
    ? findSizeRowNameById(model, detailDistance.prevSunOrbiterId)
    : null
  const nextName = detailDistance.nextSunOrbiterId
    ? findSizeRowNameById(model, detailDistance.nextSunOrbiterId)
    : null

  const isMoon = detailDistance.kind === "moon"
  const parentLabel = detailDistance.parentPlanetName ?? "its parent"

  const semiKm = detailDistance.semiMajorAxisKm
  const semiKmOk = semiKm != null && Number.isFinite(semiKm)
  const periKm = detailDistance.perihelionKm
  const periKmOk = periKm != null && Number.isFinite(periKm)
  const apKm = detailDistance.aphelionKm
  const apKmOk = apKm != null && Number.isFinite(apKm)

  const toggleDistanceUnit = () =>
    setDistanceUnit((u) => (u === "km" ? "mi" : "km"))

  const distanceSectionHeadingId = useId()
  const distanceSectionTitle = isMoon
    ? `Distance from ${parentLabel}`
    : "Distance from the Sun"

  return (
    <section
      aria-labelledby={distanceSectionHeadingId}
      className="flex flex-col gap-3"
    >
      <h2
        id={distanceSectionHeadingId}
        className="font-heading text-lg font-semibold text-sidebar-foreground"
      >
        {distanceSectionTitle}
      </h2>
      {isMoon ? (
        <>
          <p className="text-base leading-snug text-sidebar-foreground/90">
            {detailSize.name}&apos;s average distance from {parentLabel} is{" "}
            {semiKmOk ? (
              <>
                <InlineOrbitDistanceNumber
                  km={semiKm}
                  distanceUnit={distanceUnit}
                  onToggleUnit={toggleDistanceUnit}
                  sayThisTitle="Say this semi-major axis distance"
                />
                . The average distance from {parentLabel} is also called
                the{" "}
              </>
            ) : (
              <>described by the </>
            )}
            <ReadingKeyword
              variant="inline"
              popoverContent={<SemiMajorAxisExplainer />}
              popoverContentProps={ORBIT_KEYWORD_POPOVER_PROPS}
            >
              semi-major axis
            </ReadingKeyword>
            {semiKmOk
              ? "."
              : `: the mean distance from ${parentLabel} along its orbit.`}
          </p>
          <p className="text-base leading-snug text-sidebar-foreground/90">
            {detailSize.name}&apos;s orbit has two special spots. The first is
            when {detailSize.name} is farthest from {parentLabel} in its orbit.
            {apKmOk ? (
              <>
                {" "}
                That distance is{" "}
                <InlineOrbitDistanceNumber
                  km={apKm}
                  distanceUnit={distanceUnit}
                  onToggleUnit={toggleDistanceUnit}
                  sayThisTitle="Say this apoapsis distance"
                />{" "}
                for {detailSize.name}, and it is called the{" "}
              </>
            ) : (
              <> That point is called the </>
            )}
            <ReadingKeyword
              variant="inline"
              popoverContent={<ApoapsisExplainer />}
              popoverContentProps={ORBIT_KEYWORD_POPOVER_PROPS}
            >
              apoapsis
            </ReadingKeyword>
            .
          </p>
          <p className="text-base leading-snug text-sidebar-foreground/90">
            The second is when {detailSize.name} is closest to {parentLabel} in
            its orbit.
            {periKmOk ? (
              <>
                {" "}
                That distance is{" "}
                <InlineOrbitDistanceNumber
                  km={periKm}
                  distanceUnit={distanceUnit}
                  onToggleUnit={toggleDistanceUnit}
                  sayThisTitle="Say this periapsis distance"
                />{" "}
                for {detailSize.name}, and it&apos;s called the{" "}
              </>
            ) : (
              <> That point is called the </>
            )}
            <ReadingKeyword
              variant="inline"
              popoverContent={<PeriapsisExplainer />}
              popoverContentProps={ORBIT_KEYWORD_POPOVER_PROPS}
            >
              periapsis
            </ReadingKeyword>
            .
          </p>
          <p className="text-base leading-snug text-sidebar-foreground/90">
            {`You can remember it this way: the "A" in apoapsis is for "Away" (the farthest point), and the "P" in periapsis is for "Passes close" (the closest point).`}
          </p>
        </>
      ) : (
        <>
          <p className="text-base leading-snug text-sidebar-foreground/90">
            {detailSize.name}&apos;s average distance from the Sun is{" "}
            {semiKmOk ? (
              <>
                <InlineOrbitDistanceNumber
                  km={semiKm}
                  distanceUnit={distanceUnit}
                  onToggleUnit={toggleDistanceUnit}
                  sayThisTitle="Say this semi-major axis distance"
                />
                . The average distance from the Sun is also called the{" "}
              </>
            ) : (
              <>captured by the </>
            )}
            <ReadingKeyword
              variant="inline"
              popoverContent={<SemiMajorAxisExplainer />}
              popoverContentProps={ORBIT_KEYWORD_POPOVER_PROPS}
            >
              semi-major axis
            </ReadingKeyword>
            {semiKmOk
              ? "."
              : `: the mean distance from the Sun along its orbit.`}
          </p>
          {showLightTravelFromSun && Number.isFinite(kmFromSun) ? (
            <p className="text-base leading-snug text-sidebar-foreground/90">
              Light from the Sun takes {formatLightTimeFromKm(kmFromSun)} to
              reach {detailSize.name}.
            </p>
          ) : null}
          <p className="text-base leading-snug text-sidebar-foreground/90">
            {detailSize.name}&apos;s orbit has two special spots. The first is
            when {detailSize.name} is farthest from the Sun in its orbit.
            {apKmOk ? (
              <>
                {" "}
                That distance is{" "}
                <InlineOrbitDistanceNumber
                  km={apKm}
                  distanceUnit={distanceUnit}
                  onToggleUnit={toggleDistanceUnit}
                  sayThisTitle="Say this aphelion distance"
                />{" "}
                for {detailSize.name}, and it is called the{" "}
              </>
            ) : (
              <> That point is called the </>
            )}
            <ReadingKeyword
              variant="inline"
              popoverContent={<AphelionExplainer />}
              popoverContentProps={ORBIT_KEYWORD_POPOVER_PROPS}
            >
              aphelion
            </ReadingKeyword>
            .
          </p>
          <p className="text-base leading-snug text-sidebar-foreground/90">
            The second is when {detailSize.name} is closest to the Sun in its
            orbit.
            {periKmOk ? (
              <>
                {" "}
                That distance is{" "}
                <InlineOrbitDistanceNumber
                  km={periKm}
                  distanceUnit={distanceUnit}
                  onToggleUnit={toggleDistanceUnit}
                  sayThisTitle="Say this perihelion distance"
                />{" "}
                for {detailSize.name}, and it&apos;s called the{" "}
              </>
            ) : (
              <> That point is called the </>
            )}
            <ReadingKeyword
              variant="inline"
              popoverContent={<PerihelionExplainer />}
              popoverContentProps={ORBIT_KEYWORD_POPOVER_PROPS}
            >
              perihelion
            </ReadingKeyword>
            .
          </p>
          <p className="text-base leading-snug text-sidebar-foreground/90">
            {`You can remember it this way: the "A" in aphelion is for "Away" (the farthest point), and the "P" in perihelion is for "Passes close" (the closest point).`}
          </p>
        </>
      )}

      <SidebarStatsDataCollapsible title="Orbit distances">
        <dl className="space-y-2 text-base text-sidebar-foreground/90">
          <DistanceRow
            title={
              isMoon ? (
                <span className="text-sidebar-foreground/60">
                  Semi-major axis{` (around ${parentLabel})`}
                </span>
              ) : (
                <span className="text-sidebar-foreground/60">
                  Semi-major axis
                </span>
              )
            }
            km={detailDistance.semiMajorAxisKm}
            pxPerKmDistance={pxPerKmDistance}
            pxPerMm={pxPerMm}
            isCalibrated={isCalibrated}
            onOpenCalibration={onOpenCalibration}
            distanceUnit={distanceUnit}
            onToggleUnit={() =>
              setDistanceUnit((u) => (u === "km" ? "mi" : "km"))
            }
            scaledUnitSystem={scaledUnitSystem}
            onToggleScaledUnit={() =>
              setScaledUnitSystem((s) =>
                s === "metric" ? "imperial" : "metric"
              )
            }
            sayThisTitle="Say this semi-major axis distance"
          />
          <DistanceRow
            title={
              isMoon ? (
                <span className="text-sidebar-foreground/60">
                  Periapsis{` (around ${parentLabel})`}
                </span>
              ) : (
                <span className="text-sidebar-foreground/60">
                  Periapsis / Perihelion
                </span>
              )
            }
            km={detailDistance.perihelionKm}
            pxPerKmDistance={pxPerKmDistance}
            pxPerMm={pxPerMm}
            isCalibrated={isCalibrated}
            onOpenCalibration={onOpenCalibration}
            distanceUnit={distanceUnit}
            onToggleUnit={() =>
              setDistanceUnit((u) => (u === "km" ? "mi" : "km"))
            }
            scaledUnitSystem={scaledUnitSystem}
            onToggleScaledUnit={() =>
              setScaledUnitSystem((s) =>
                s === "metric" ? "imperial" : "metric"
              )
            }
            sayThisTitle={
              isMoon
                ? "Say this periapsis distance"
                : "Say this perihelion distance"
            }
          />
          <DistanceRow
            title={
              isMoon ? (
                <span className="text-sidebar-foreground/60">
                  Apoapsis{` (around ${parentLabel})`}
                </span>
              ) : (
                <span className="text-sidebar-foreground/60">
                  Apoapsis / Aphelion
                </span>
              )
            }
            km={detailDistance.aphelionKm}
            pxPerKmDistance={pxPerKmDistance}
            pxPerMm={pxPerMm}
            isCalibrated={isCalibrated}
            onOpenCalibration={onOpenCalibration}
            distanceUnit={distanceUnit}
            onToggleUnit={() =>
              setDistanceUnit((u) => (u === "km" ? "mi" : "km"))
            }
            scaledUnitSystem={scaledUnitSystem}
            onToggleScaledUnit={() =>
              setScaledUnitSystem((s) =>
                s === "metric" ? "imperial" : "metric"
              )
            }
            sayThisTitle={
              isMoon
                ? "Say this apoapsis distance"
                : "Say this aphelion distance"
            }
          />
          {!isMoon && detailDistance.prevSunOrbiterId ? (
            <DistanceRow
              title={
                prevName
                  ? `Distance to ${prevName}`
                  : "Distance to previous body"
              }
              km={dPrevKm}
              pxPerKmDistance={pxPerKmDistance}
              pxPerMm={pxPerMm}
              isCalibrated={isCalibrated}
              onOpenCalibration={onOpenCalibration}
              distanceUnit={distanceUnit}
              onToggleUnit={() =>
                setDistanceUnit((u) => (u === "km" ? "mi" : "km"))
              }
              scaledUnitSystem={scaledUnitSystem}
              onToggleScaledUnit={() =>
                setScaledUnitSystem((s) =>
                  s === "metric" ? "imperial" : "metric"
                )
              }
              sayThisTitle={
                prevName
                  ? `Say this distance to ${prevName}`
                  : "Say this distance to the previous body"
              }
            />
          ) : null}
          {!isMoon && detailDistance.nextSunOrbiterId ? (
            <DistanceRow
              title={
                nextName ? `Distance to ${nextName}` : "Distance to next body"
              }
              km={dNextKm}
              pxPerKmDistance={pxPerKmDistance}
              pxPerMm={pxPerMm}
              isCalibrated={isCalibrated}
              onOpenCalibration={onOpenCalibration}
              distanceUnit={distanceUnit}
              onToggleUnit={() =>
                setDistanceUnit((u) => (u === "km" ? "mi" : "km"))
              }
              scaledUnitSystem={scaledUnitSystem}
              onToggleScaledUnit={() =>
                setScaledUnitSystem((s) =>
                  s === "metric" ? "imperial" : "metric"
                )
              }
              sayThisTitle={
                nextName
                  ? `Say this distance to ${nextName}`
                  : "Say this distance to the next body"
              }
            />
          ) : null}
        </dl>
      </SidebarStatsDataCollapsible>
    </section>
  )
}

type DistanceSelectedBodySidebarProps = {
  model: SizePageModel
  json: SolarSystemJson
  selectedBodyId: string | null
  /** Size scale (disk diameter): CSS pixels per real-world km. */
  pxPerKmSize: number
  /** Distance scale (x-axis): CSS pixels per real-world km. */
  pxPerKmDistance: number
  /** Display calibration (CSS pixels per real-world mm). */
  pxPerMm: number
  isCalibrated: boolean
  onOpenCalibration: () => void
  onSelectBody?: (bodyId: string) => void
}

export function DistanceSelectedBodySidebarContent({
  model,
  json,
  selectedBodyId,
  pxPerKmSize,
  pxPerKmDistance,
  pxPerMm,
  isCalibrated,
  onOpenCalibration,
  onSelectBody,
}: DistanceSelectedBodySidebarProps) {
  const bodies = useMemo(
    () => collectDistanceBodies(model, json),
    [model, json]
  )
  const distanceKmById = useMemo(() => {
    const m = new Map<string, number>()
    for (const b of bodies) {
      m.set(b.canvasId, b.distanceFromSunKm)
    }
    return m
  }, [bodies])

  const distanceRegion = findDistanceRegionByCanvasId(selectedBodyId)
  if (distanceRegion) {
    return (
      <DistanceRegionSidebarPanel
        region={distanceRegion}
        pxPerKmDistance={pxPerKmDistance}
        pxPerMm={pxPerMm}
        isCalibrated={isCalibrated}
        onOpenCalibration={onOpenCalibration}
      />
    )
  }

  const detailSize = findSizeBodyDetail(model, selectedBodyId, pxPerKmSize)
  const detailDistance = findDistanceBodyDetail(model, json, selectedBodyId)

  if (!detailSize || !detailDistance) {
    const picks = onSelectBody
      ? QUICK_PICK_NAMES.flatMap((name) => {
          const body = bodies.find((item) => item.row.name === name)
          return body ? [body] : []
        })
      : []
    return (
      <div className="flex flex-col gap-3">
        <p className="text-base leading-snug text-sidebar-foreground/90">
          Select a body to see how far it is from the Sun.
        </p>
        {picks.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {picks.map((body) => (
              <Button
                key={body.canvasId}
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => onSelectBody?.(body.canvasId)}
              >
                {body.row.name}
              </Button>
            ))}
          </div>
        ) : null}
      </div>
    )
  }

  const positionIntro = bodyDiameterPositionIntro(model, detailSize)
  const isMoon = detailDistance.kind === "moon"
  const isStar = detailDistance.kind === "star"

  return (
    <div className="flex flex-col gap-3">
      <DistanceBodyHeader
        name={detailSize.name}
        kindLabel={detailDistance.kindLabel}
      />
      <p className="text-base leading-snug text-sidebar-foreground/90">
        {positionIntro}
      </p>
      {isStar ? <SunDistanceFromSunSection /> : null}
      {isMoon ? (
        <MoonDistanceFromSunSummary
          name={detailSize.name}
          parentName={detailDistance.parentPlanetName}
          distanceFromSunKm={detailDistance.distanceFromSunKm}
        />
      ) : null}
      {!isStar ? (
        <DistanceFromSunSidebarSection
          detailSize={detailSize}
          detailDistance={detailDistance}
          model={model}
          distanceKmById={distanceKmById}
          pxPerKmDistance={pxPerKmDistance}
          pxPerMm={pxPerMm}
          isCalibrated={isCalibrated}
          onOpenCalibration={onOpenCalibration}
          showLightTravelFromSun={!isMoon}
        />
      ) : null}
    </div>
  )
}

function DistanceBodyHeader({
  name,
  kindLabel,
}: {
  name: string
  kindLabel: string
}) {
  const titleSymbolHref = planetSymbolHrefForDisplayName(name)
  return (
    <h1 className="flex items-center justify-between gap-2 font-heading text-2xl font-semibold tracking-tight text-sidebar-foreground">
      <span className="flex min-w-0 items-center gap-2">
        {titleSymbolHref ? (
          <img
            src={titleSymbolHref}
            alt=""
            aria-hidden
            className="size-9 shrink-0 dark:filter-[invert(1)_brightness(1.1)]"
            draggable={false}
          />
        ) : null}
        <span className="min-w-0">{name}</span>
      </span>
      <Badge variant="secondary" className="w-fit shrink-0">
        {kindLabel}
      </Badge>
    </h1>
  )
}

function SunDistanceFromSunSection() {
  const [distanceUnit, setDistanceUnit] = useState<"km" | "mi">("km")
  const earthLightTime = formatLightTimeFromKm(KM_PER_AU)
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-heading text-lg font-semibold text-sidebar-foreground">
        Distance from the Sun
      </h2>
      <p className="text-base leading-snug text-sidebar-foreground/90">
        This map measures every distance from the Sun. The Sun is the starting
        point, so its distance from itself is 0 km (0 AU).
      </p>
      <p className="text-base leading-snug text-sidebar-foreground/90">
        One astronomical unit (AU) is Earth&apos;s average distance from the
        Sun:{" "}
        <InlineOrbitDistanceNumber
          km={KM_PER_AU}
          distanceUnit={distanceUnit}
          onToggleUnit={() =>
            setDistanceUnit((unit) => (unit === "km" ? "mi" : "km"))
          }
          sayThisTitle="Say this Earth distance from the Sun"
        />
        . Light from the Sun takes {earthLightTime} to reach Earth.
      </p>
    </section>
  )
}

function MoonDistanceFromSunSummary({
  name,
  parentName,
  distanceFromSunKm,
}: {
  name: string
  parentName: string | null
  distanceFromSunKm: number
}) {
  const [distanceUnit, setDistanceUnit] = useState<"km" | "mi">("km")
  const parent = parentName ?? "its parent"
  const lead = name.trim().toLowerCase() === "moon" ? "The Moon" : name
  const kmOk = Number.isFinite(distanceFromSunKm) && distanceFromSunKm >= 0
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-heading text-lg font-semibold text-sidebar-foreground">
        Distance from the Sun
      </h2>
      <p className="text-base leading-snug text-sidebar-foreground/90">
        {lead} orbits {parent}, so on this map it sits about as far from the Sun
        as {parent}.
        {kmOk ? (
          <>
            {" "}
            That distance is{" "}
            <InlineOrbitDistanceNumber
              km={distanceFromSunKm}
              distanceUnit={distanceUnit}
              onToggleUnit={() =>
                setDistanceUnit((unit) => (unit === "km" ? "mi" : "km"))
              }
              sayThisTitle={`Say this distance from the Sun to ${name}`}
            />
            . Light from the Sun takes{" "}
            {formatLightTimeFromKm(distanceFromSunKm)} to reach {name}.
          </>
        ) : (
          " The catalog does not list a distance from the Sun for this moon."
        )}
      </p>
    </section>
  )
}

export function DistanceSelectedBodySidebarFooter({
  selectedBodyId,
  isRegion,
  orbitOn,
  orbitDisabled,
  onCenter,
  onFit,
  onToggleOrbit,
  onMeasure,
}: {
  selectedBodyId: string | null
  isRegion: boolean
  orbitOn: boolean
  orbitDisabled: boolean
  onCenter: () => void
  onFit: () => void
  onToggleOrbit: () => void
  onMeasure: () => void
}) {
  if (!selectedBodyId) return null
  return (
    <div className="flex flex-wrap items-center gap-1 border-t border-sidebar-border p-2">
      <FooterIconButton label="Center on map" onClick={onCenter}>
        <Crosshair />
      </FooterIconButton>
      <FooterIconButton label="Fit from the Sun" onClick={onFit}>
        <Scan />
      </FooterIconButton>
      <FooterIconButton
        label={orbitOn ? "Hide orbit range" : "Show orbit range"}
        pressed={orbitOn}
        disabled={orbitDisabled || isRegion}
        onClick={onToggleOrbit}
      >
        <CircleDot />
      </FooterIconButton>
      <FooterIconButton
        label="Measure distance from here"
        disabled={isRegion}
        onClick={onMeasure}
      >
        <Ruler />
      </FooterIconButton>
    </div>
  )
}

function FooterIconButton({
  label,
  pressed,
  disabled,
  onClick,
  children,
}: {
  label: string
  pressed?: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant={pressed ? "default" : "outline"}
          aria-label={label}
          aria-pressed={pressed}
          disabled={disabled}
          onClick={onClick}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

function orbitExplainerLink(href: string, label: string) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary underline underline-offset-2 hover:text-primary/90"
    >
      {label}
      <ExternalLink aria-hidden className="size-3.5 shrink-0 text-primary" />
      <span className="sr-only">(opens in new tab)</span>
    </a>
  )
}

function SemiMajorAxisExplainer() {
  return (
    <section className="rounded-xl px-0.5 py-0.5">
      <h3 className="font-heading text-sm font-semibold text-sidebar-foreground">
        Semi-major axis
      </h3>
      <p className="mt-2 text-sm leading-snug text-sidebar-foreground/85">
        For an elliptical orbit, the semi-major axis is half of the longest
        diameter of the ellipse. It is usually written as{" "}
        <span className="font-mono">a</span>. It is close to the average
        distance between the orbiting body and the body it goes around.
      </p>
      {orbitExplainerLink(
        "https://en.wikipedia.org/wiki/Semi-major_and_semi-minor_axes",
        "Wikipedia — semi-major axis"
      )}
    </section>
  )
}

function PeriapsisExplainer() {
  return (
    <section className="rounded-xl px-0.5 py-0.5">
      <h3 className="font-heading text-sm font-semibold text-sidebar-foreground">
        Periapsis
      </h3>
      <p className="mt-2 text-sm leading-snug text-sidebar-foreground/85">
        <strong>Periapsis</strong> is the point in an orbit where the orbiting
        body is closest to the thing it orbits (the central body).
      </p>
      {orbitExplainerLink(
        "https://en.wikipedia.org/wiki/Apsis",
        "Wikipedia — periapsis"
      )}
    </section>
  )
}

function PerihelionExplainer() {
  return (
    <section className="rounded-xl px-0.5 py-0.5">
      <h3 className="font-heading text-sm font-semibold text-sidebar-foreground">
        Perihelion
      </h3>
      <p className="mt-2 text-sm leading-snug text-sidebar-foreground/85">
        <strong>Perihelion</strong> is periapsis for an orbit around the Sun:
        the closest the object gets to the Sun along its path.
      </p>
      {orbitExplainerLink(
        "https://en.wikipedia.org/wiki/Perihelion_and_aphelion",
        "Wikipedia — perihelion and aphelion"
      )}
    </section>
  )
}

function ApoapsisExplainer() {
  return (
    <section className="rounded-xl px-0.5 py-0.5">
      <h3 className="font-heading text-sm font-semibold text-sidebar-foreground">
        Apoapsis
      </h3>
      <p className="mt-2 text-sm leading-snug text-sidebar-foreground/85">
        <strong>Apoapsis</strong> is the point in an orbit where the orbiting
        body is farthest from the central body.
      </p>
      {orbitExplainerLink(
        "https://en.wikipedia.org/wiki/Apsis",
        "Wikipedia — apoapsis"
      )}
    </section>
  )
}

function AphelionExplainer() {
  return (
    <section className="rounded-xl px-0.5 py-0.5">
      <h3 className="font-heading text-sm font-semibold text-sidebar-foreground">
        Aphelion
      </h3>
      <p className="mt-2 text-sm leading-snug text-sidebar-foreground/85">
        <strong>Aphelion</strong> is apoapsis for an orbit around the Sun: the
        farthest the object gets from the Sun along its path.
      </p>
      {orbitExplainerLink(
        "https://en.wikipedia.org/wiki/Perihelion_and_aphelion",
        "Wikipedia — perihelion and aphelion"
      )}
    </section>
  )
}

function InlineOrbitDistanceNumber({
  km,
  distanceUnit,
  onToggleUnit,
  sayThisTitle,
}: {
  km: number
  distanceUnit: "km" | "mi"
  onToggleUnit: () => void
  sayThisTitle: string
}) {
  return (
    <SwitchableReadingNumber
      onToggleUnit={onToggleUnit}
      numberAriaLabel={
        distanceUnit === "km"
          ? "Showing kilometers. Switch to miles."
          : "Showing miles. Switch to kilometers."
      }
      explainerContent={
        <DistanceReadingExplainerSection
          title={sayThisTitle}
          km={km}
          unit={distanceUnit}
        />
      }
    >
      {formatDistanceNumber(km, distanceUnit)} {distanceUnit}
    </SwitchableReadingNumber>
  )
}

function DistanceRow({
  title,
  km,
  pxPerKmDistance,
  pxPerMm,
  isCalibrated,
  onOpenCalibration,
  distanceUnit,
  onToggleUnit,
  scaledUnitSystem,
  onToggleScaledUnit,
  sayThisTitle,
}: {
  title: ReactNode
  km: number | null
  pxPerKmDistance: number
  pxPerMm: number
  isCalibrated: boolean
  onOpenCalibration: () => void
  distanceUnit: "km" | "mi"
  onToggleUnit: () => void
  scaledUnitSystem: ScaledDiameterUnitSystem
  onToggleScaledUnit: () => void
  sayThisTitle: string
}) {
  const px =
    km != null && Number.isFinite(km) && pxPerKmDistance > 0
      ? km * pxPerKmDistance
      : null

  const kmOk = km != null && Number.isFinite(km)

  return (
    <div>
      <dt className="text-sidebar-foreground/60">{title}</dt>
      <dd className="mt-0.5 space-y-1 font-medium text-sidebar-foreground">
        <div>
          {kmOk ? (
            <SwitchableReadingNumber
              onToggleUnit={onToggleUnit}
              numberAriaLabel={
                distanceUnit === "km"
                  ? "Showing kilometers. Switch to miles."
                  : "Showing miles. Switch to kilometers."
              }
              explainerContent={
                <DistanceReadingExplainerSection
                  title={sayThisTitle}
                  km={km}
                  unit={distanceUnit}
                />
              }
            >
              {formatDistanceNumber(km, distanceUnit)} {distanceUnit}
            </SwitchableReadingNumber>
          ) : (
            <span className="tabular-nums">—</span>
          )}
        </div>
        <div className="text-sidebar-foreground/85 tabular-nums">
          {px != null ? formatDistancePx(px) : "—"}
        </div>
        <div>
          {(() => {
            if (!kmOk) {
              return (
                <span className="text-sidebar-foreground/85 tabular-nums">
                  —
                </span>
              )
            }
            const mm = scaledDiameterMm(km, pxPerKmDistance, pxPerMm)
            if (!Number.isFinite(mm)) {
              return (
                <span className="text-sidebar-foreground/85 tabular-nums">
                  —
                </span>
              )
            }
            if (!isCalibrated) {
              return (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="h-8 px-3 text-sm font-medium"
                  onClick={() => onOpenCalibration()}
                  aria-label="Open display calibration to see scaled distance on your screen"
                >
                  Calibrate to see
                </Button>
              )
            }
            const formatted = formatScaledDiameter(mm, scaledUnitSystem)
            const approxPrefix = "≈ "
            return (
              <SwitchableReadingNumber
                onToggleUnit={onToggleScaledUnit}
                numberAriaLabel={
                  scaledUnitSystem === "metric"
                    ? "Showing metric units. Switch to imperial."
                    : "Showing imperial units. Switch to metric."
                }
                explainerContent={
                  <ScaledDistanceExplainerSection
                    title={sayThisTitle.replace("Say this", "Say this scaled")}
                    mm={mm}
                    system={scaledUnitSystem}
                  />
                }
              >
                {approxPrefix}
                {formatted.display} {formatted.unit}
              </SwitchableReadingNumber>
            )
          })()}
        </div>
      </dd>
    </div>
  )
}

function DistanceReadingExplainerSection({
  title,
  km,
  unit,
}: {
  title: string
  km: number
  unit: "km" | "mi"
}) {
  const displayed = `${formatDistanceNumber(km, unit)} ${unit}`
  const spoken = spokenDistanceSentence(km, unit)
  return (
    <section
      aria-labelledby="distance-reading-heading"
      className="rounded-xl px-0.5 py-0.5"
    >
      <h3
        id="distance-reading-heading"
        className="font-heading text-sm font-semibold text-sidebar-foreground"
      >
        {title}
      </h3>
      <p className="mt-2 rounded-md bg-sidebar-accent/50 px-2 py-2 font-mono text-sm text-sidebar-foreground tabular-nums">
        {displayed}
      </p>
      <p className="mt-3 text-base leading-relaxed text-sidebar-foreground">
        {spoken}
      </p>
    </section>
  )
}

function ScaledDistanceExplainerSection({
  title,
  mm,
  system,
}: {
  title: string
  mm: number
  system: ScaledDiameterUnitSystem
}) {
  const formatted = formatScaledDiameter(mm, system)
  const displayed = `≈ ${formatted.display} ${formatted.unit}`
  const spoken = spokenScaledDiameterSentence(mm, system)
  return (
    <section
      aria-labelledby="scaled-distance-reading-heading"
      className="rounded-xl px-0.5 py-0.5"
    >
      <h3
        id="scaled-distance-reading-heading"
        className="font-heading text-sm font-semibold text-sidebar-foreground"
      >
        {title}
      </h3>
      <p className="mt-2 rounded-md bg-sidebar-accent/50 px-2 py-2 font-mono text-sm text-sidebar-foreground tabular-nums">
        {displayed}
      </p>
      <p className="mt-3 text-base leading-relaxed text-sidebar-foreground">
        {spoken}
      </p>
      <p className="mt-3 text-sm leading-snug text-accent-foreground/60">
        That is how far this distance is on your screen right now. Try the
        Distance scale slider on the right to make it bigger or smaller.
      </p>
    </section>
  )
}
