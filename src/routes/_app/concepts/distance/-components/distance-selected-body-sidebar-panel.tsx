import { useId, useMemo, useState, type ReactNode } from "react"
import { ChevronUp, CircleDot, Crosshair, Ruler, Scan } from "lucide-react"

import {
  CitationInlineLink,
  SourcesSection,
} from "@/components/citations/sources-list"
import { CONCEPT_SOURCES } from "@/lib/citations/concept-sources"
import { CONCEPT_KEYWORD_SOURCES } from "@/lib/citations/glossary-sources"
import { EducationDiagramFigure } from "@/components/solar-system/body-diameter-stats-section"
import { DiskArtNote } from "@/components/solar-system/disk-art-note"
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
import { KeywordPopoverBody } from "@/components/reading/keyword-popover"
import { ReadingKeyword } from "@/components/reading/reading-keyword"
import { glossaryDiagram } from "@/lib/lessons/glossary-diagrams"
import {
  ReadingNumberButton,
  type ReadingUnitSystem,
} from "@/components/reading/reading-number-button"
import { SwitchableReadingNumber } from "@/components/reading/switchable-reading-number"
import { useReadingUnitSystem } from "@/hooks/use-reading-unit-system"
import {
  distanceLesson,
  formatLessonLength,
  formatStudentLightTime,
  spokenLessonLength,
  spokenStudentLightTime,
  type DistanceLessonKeyword,
  type DistanceLessonPiece,
} from "@/lib/solar-system/distance/distance-lesson"
import { sideDiskArtNote } from "@/lib/solar-system/disk-art-notes"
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
  spokenDistanceSentence,
  type DistanceBodyDetail,
  type SolarSystemJson,
  type SizePageModel,
} from "../-data"
import { findSizeBodyDetail, findSizeRowNameById } from "../../size/-data"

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
    "border border-sidebar-border bg-sidebar/95 text-sidebar-foreground backdrop-blur-sm",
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
      <SourcesSection
        citationIds={CONCEPT_SOURCES.distance.citationIds}
        simplifications={CONCEPT_SOURCES.distance.simplifications}
      />
    </div>
  )
}

export type OrbitRangeGuide = {
  orbitOn: boolean
  onOrbitOnChange: (next: boolean) => void
  onZoomToVisibleScale: () => void
  onResetScale: () => void
  canResetScale: boolean
  nearlyCircular: boolean
}

type DistanceFromSunSidebarSectionProps = {
  detailDistance: DistanceBodyDetail
  model: SizePageModel
  distanceKmById: Map<string, number>
  pxPerKmDistance: number
  pxPerMm: number
  isCalibrated: boolean
  onOpenCalibration: () => void
  /** Present on `/distance` only. The orbits page leaves this unset. */
  orbitGuide?: OrbitRangeGuide | null
}

/** Distance lesson plus orbit distances — shared with the orbits page. */
export function DistanceFromSunSidebarSection({
  detailDistance,
  model,
  distanceKmById,
  pxPerKmDistance,
  pxPerMm,
  isCalibrated,
  onOpenCalibration,
  orbitGuide = null,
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
  const isStar = detailDistance.kind === "star"
  const parentLabel = detailDistance.parentPlanetName ?? "its parent"

  const distanceSectionHeadingId = useId()

  return (
    <section
      aria-labelledby={distanceSectionHeadingId}
      className="flex flex-col gap-3"
    >
      <h2
        id={distanceSectionHeadingId}
        className="font-heading text-lg font-semibold text-sidebar-foreground"
      >
        Distance from the Sun
      </h2>
      <DistanceLessonParagraphs detail={detailDistance} />
      {orbitGuide && !isStar ? (
        <OrbitRangeGuideCard
          isMoon={isMoon}
          parentLabel={parentLabel}
          guide={orbitGuide}
        />
      ) : null}
      {isStar ? null : (
        <SidebarStatsDataCollapsible title="Orbit distances">
          <dl className="space-y-2 text-base text-sidebar-foreground/90">
            <DistanceRow
              title={
                isMoon ? (
                  <span className="text-sidebar-foreground/60">
                    Average distance (semi-major axis){` around ${parentLabel}`}
                  </span>
                ) : (
                  <span className="text-sidebar-foreground/60">
                    Average distance (semi-major axis)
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
                    Closest point (periapsis){` around ${parentLabel}`}
                  </span>
                ) : (
                  <span className="text-sidebar-foreground/60">
                    Closest point (perihelion)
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
                    Farthest point (apoapsis){` around ${parentLabel}`}
                  </span>
                ) : (
                  <span className="text-sidebar-foreground/60">
                    Farthest point (aphelion)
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
      )}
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
  orbitGuide?: OrbitRangeGuide | null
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
  orbitGuide = null,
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
        <SourcesSection
          citationIds={CONCEPT_SOURCES.distance.citationIds}
          simplifications={CONCEPT_SOURCES.distance.simplifications}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <DistanceBodyHeader
        name={detailSize.name}
        kindLabel={detailDistance.kindLabel}
      />
      <DiskArtNote
        note={sideDiskArtNote(detailSize.name, detailDistance.kind)}
      />
      <DistanceFromSunSidebarSection
        detailDistance={detailDistance}
        model={model}
        distanceKmById={distanceKmById}
        pxPerKmDistance={pxPerKmDistance}
        pxPerMm={pxPerMm}
        isCalibrated={isCalibrated}
        onOpenCalibration={onOpenCalibration}
        orbitGuide={orbitGuide}
      />
      <SourcesSection
        citationIds={CONCEPT_SOURCES.distance.citationIds}
        simplifications={CONCEPT_SOURCES.distance.simplifications}
      />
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

export function DistanceSelectedBodySidebarFooter({
  selectedBodyId,
  isRegion,
  orbitOn,
  orbitDisabled,
  onCenter,
  onFit,
  fitFromSunOn = false,
  fitDisabled = false,
  onToggleOrbit,
  onMeasure,
}: {
  selectedBodyId: string | null
  isRegion: boolean
  orbitOn: boolean
  orbitDisabled: boolean
  onCenter: () => void
  onFit: () => void
  fitFromSunOn?: boolean
  fitDisabled?: boolean
  onToggleOrbit: () => void
  onMeasure: () => void
}) {
  if (!selectedBodyId) return null
  return (
    <div className="flex flex-wrap items-center gap-1 border-t border-sidebar-border p-2">
      <FooterIconButton label="Center on map" onClick={onCenter}>
        <Crosshair />
      </FooterIconButton>
      <FooterIconButton
        label={
          fitFromSunOn
            ? "Exit Fit from the Sun (restore prior scale)"
            : "Fit from the Sun"
        }
        pressed={fitFromSunOn}
        disabled={fitDisabled}
        onClick={onFit}
      >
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

function orbitExplainerLink(
  citationId: (typeof CONCEPT_KEYWORD_SOURCES)[keyof typeof CONCEPT_KEYWORD_SOURCES],
  label: string
) {
  return <CitationInlineLink citationId={citationId} label={label} />
}

function DistanceLessonParagraphs({ detail }: { detail: DistanceBodyDetail }) {
  const { unitSystem, setUnitSystem } = useReadingUnitSystem()
  const lesson = distanceLesson(detail)
  return (
    <>
      {lesson.paragraphs.map((paragraph, index) => (
        <p
          key={index}
          className="text-base leading-snug break-words text-sidebar-foreground/90"
        >
          {paragraph.map((part, partIndex) => (
            <DistanceLessonPartView
              key={partIndex}
              part={part}
              unitSystem={unitSystem}
              onSystemChange={setUnitSystem}
            />
          ))}
        </p>
      ))}
    </>
  )
}

function DistanceLessonPartView({
  part,
  unitSystem,
  onSystemChange,
}: {
  part: DistanceLessonPiece
  unitSystem: ReadingUnitSystem
  onSystemChange: (system: ReadingUnitSystem) => void
}) {
  if (part.kind === "text") return part.text
  if (part.kind === "emphasis") return <em>{part.text}</em>
  if (part.kind === "bold") return <strong>{part.text}</strong>
  if (part.kind === "keyword") {
    return (
      <ReadingKeyword
        variant="inline"
        popoverContent={keywordExplainer(part.word)}
        popoverContentProps={ORBIT_KEYWORD_POPOVER_PROPS}
      >
        {part.word}
      </ReadingKeyword>
    )
  }
  if (part.kind === "length") {
    return (
      <ReadingNumberButton
        className="font-bold"
        spoken={spokenLessonLength(part.km, unitSystem)}
        system={unitSystem}
        onSystemChange={onSystemChange}
      >
        {formatLessonLength(part.km, unitSystem)}
      </ReadingNumberButton>
    )
  }
  return (
    <ReadingNumberButton
      className="font-bold"
      spoken={spokenStudentLightTime(part.km)}
    >
      {formatStudentLightTime(part.km)}
    </ReadingNumberButton>
  )
}

function keywordExplainer(word: DistanceLessonKeyword) {
  switch (word) {
    case "astronomical unit":
      return (
        <KeywordPopoverBody
          definition="Earth's average distance from the Sun."
          diagram={glossaryDiagram("astronomical unit")}
        />
      )
    case "semi-major axis":
      return <SemiMajorAxisExplainer />
    case "aphelion":
    case "Aphelion":
      return <AphelionExplainer />
    case "perihelion":
    case "Perihelion":
      return <PerihelionExplainer />
    case "apoapsis":
    case "Apoapsis":
      return <ApoapsisExplainer />
    case "periapsis":
    case "Periapsis":
      return <PeriapsisExplainer />
  }
}

function OrbitRangeGuideCard({
  isMoon,
  parentLabel,
  guide,
}: {
  isMoon: boolean
  parentLabel: string
  guide: OrbitRangeGuide
}) {
  const closeWord = isMoon ? "periapsis" : "perihelion"
  const farWord = isMoon ? "apoapsis" : "aphelion"
  const around = isMoon ? ` around ${parentLabel}` : ""
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-sidebar-border bg-sidebar/40 px-2 py-2">
      <p className="text-sm leading-snug text-sidebar-foreground/90">
        The map can mark this orbit&apos;s closest point ({closeWord}) and
        farthest point ({farWord}){around}. Use <strong>Show range</strong>{" "}
        here, or <strong>Show orbit range</strong> in the bar at the bottom of
        this sidebar.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant={guide.orbitOn ? "default" : "secondary"}
          aria-pressed={guide.orbitOn}
          onClick={() => guide.onOrbitOnChange(!guide.orbitOn)}
        >
          {guide.orbitOn ? "Hide range" : "Show range"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={guide.onZoomToVisibleScale}
        >
          Zoom to visible scale
        </Button>
        {guide.canResetScale ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={guide.onResetScale}
          >
            Reset scale
          </Button>
        ) : null}
      </div>
      {guide.canResetScale ? (
        <p className="text-xs leading-snug text-sidebar-foreground/70">
          Hiding the range also puts the scale back.
        </p>
      ) : null}
      {guide.nearlyCircular ? (
        <p className="text-xs leading-snug text-sidebar-foreground/70">
          This orbit is almost a circle, so the two points stay close together
          even at the largest zoom.
        </p>
      ) : null}
    </div>
  )
}

function SemiMajorAxisExplainer() {
  return (
    <section className="rounded-xl px-0.5 py-0.5">
      <h3 className="font-heading text-sm font-semibold text-sidebar-foreground">
        Semi-major axis
      </h3>
      <EducationDiagramFigure
        src="/assets/education/semi-major-axis.svg"
        alt="Diagram of an elliptical orbit showing the semi-major axis as half of the longest diameter"
        caption="Visual explanation of the semi-major axis as half of the longest diameter of an elliptical orbit."
      />
      <p className="mt-2 text-sm leading-snug text-sidebar-foreground/85">
        The average distance of an orbit is about halfway across its longest
        width. For an elliptical orbit, scientists call that half-width the
        semi-major axis. It is half of the longest diameter of the{" "}
        <ReadingKeyword
          variant="inline"
          popoverContent={
            <KeywordPopoverBody
              definition="A stretched oval. An orbit is an ellipse."
              diagram={glossaryDiagram("ellipse")}
              sourceId={CONCEPT_KEYWORD_SOURCES.ellipse}
            />
          }
          popoverContentProps={ORBIT_KEYWORD_POPOVER_PROPS}
        >
          ellipse
        </ReadingKeyword>
        . It is usually written as <span className="font-mono">a</span>. It is
        close to the average distance between the orbiting body and the body it
        goes around.
      </p>
      {orbitExplainerLink(
        CONCEPT_KEYWORD_SOURCES["semi-major axis"],
        "NASA JPL — semi-major axis"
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
      <EducationDiagramFigure
        src="/assets/education/perihelion.svg"
        alt="Diagram of an orbit around the Sun marking perihelion as the closest point"
        caption="Visual explanation of perihelion as the closest point in an orbit around the Sun."
      />
      <p className="mt-2 text-sm leading-snug text-sidebar-foreground/85">
        <strong>Perihelion</strong> is the closest point to the Sun in a
        planet&apos;s or comet&apos;s orbit.
      </p>
      {orbitExplainerLink(
        CONCEPT_KEYWORD_SOURCES.perihelion,
        "NASA JPL — perihelion"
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
      <EducationDiagramFigure
        src="/assets/education/periapsis.svg"
        alt="Diagram of an orbit around a planet marking periapsis as the closest point"
        caption="Visual explanation of periapsis as the closest point in an orbit around a body that is not the Sun."
      />
      <p className="mt-2 text-sm leading-snug text-sidebar-foreground/85">
        <strong>Periapsis</strong> is the closest point in an orbit around a
        planet, dwarf planet, or other body that is not the Sun.
      </p>
      {orbitExplainerLink(
        CONCEPT_KEYWORD_SOURCES.periapsis,
        "NASA JPL — periapsis"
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
      <EducationDiagramFigure
        src="/assets/education/apoapsis.svg"
        alt="Diagram of an orbit around a planet marking apoapsis as the farthest point"
        caption="Visual explanation of apoapsis as the farthest point in an orbit around a body that is not the Sun."
      />
      <p className="mt-2 text-sm leading-snug text-sidebar-foreground/85">
        <strong>Apoapsis</strong> is the farthest point in an orbit around a
        planet, dwarf planet, or other body that is not the Sun.
      </p>
      {orbitExplainerLink(
        CONCEPT_KEYWORD_SOURCES.apoapsis,
        "NASA JPL — apoapsis"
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
      <EducationDiagramFigure
        src="/assets/education/aphelion.svg"
        alt="Diagram of an orbit around the Sun marking aphelion as the farthest point"
        caption="Visual explanation of aphelion as the farthest point in an orbit around the Sun."
      />
      <p className="mt-2 text-sm leading-snug text-sidebar-foreground/85">
        <strong>Aphelion</strong> is the farthest point from the Sun in a
        planet&apos;s or comet&apos;s orbit.
      </p>
      {orbitExplainerLink(
        CONCEPT_KEYWORD_SOURCES.aphelion,
        "NASA JPL — aphelion"
      )}
    </section>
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
