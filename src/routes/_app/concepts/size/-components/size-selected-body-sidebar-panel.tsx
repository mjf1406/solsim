import { Fragment, memo, useMemo, type ReactNode } from "react"
import { ChevronUp, Ruler, Scan } from "lucide-react"

import { SourcesSection } from "@/components/citations/sources-list"
import { CONCEPT_SOURCES } from "@/lib/citations/concept-sources"
import { DiskArtNote } from "@/components/solar-system/disk-art-note"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { ReadingKeyword } from "@/components/reading/reading-keyword"
import {
  ReadingNumberButton,
  type ReadingUnitSystem,
} from "@/components/reading/reading-number-button"
import {
  CircumferenceExplainerSection,
  DiameterExplainerSection,
  RadiusExplainerSection,
  VolumeExplainerSection,
} from "@/components/solar-system/body-diameter-stats-section"
import { spokenNumberEnUsFromEnUsDisplay } from "@/lib/reading/spoken-number-en-us"
import {
  EARTH_CATALOG_ID,
  sizeMeasurementRows,
  type SizeMeasurementRow,
} from "@/lib/solar-system/size/body-size-math"
import {
  bodyRunningName,
  diameterRulerSteps,
  formatStudentLength,
  formatStudentLengthImperial,
  sizeLesson,
  spokenStudentCount,
  spokenStudentLength,
  type LessonPiece,
  type SizeLessonLineup,
} from "@/lib/solar-system/size/size-lesson"
import { sideDiskArtNote } from "@/lib/solar-system/disk-art-notes"
import { planetSymbolHrefForDisplayName } from "@/lib/solar-system/planet-symbol"
import {
  formatScaledDiameter,
  scaledDiameterMm,
  spokenScaledDiameterSentence,
} from "@/lib/solar-system/scale/scaled-diameter-format"
import { useReadingUnitSystem } from "@/hooks/use-reading-unit-system"
import { cn } from "@/lib/utils"

import {
  collectSizeCanvasBodies,
  findEarthSizeReference,
  findSizeBodyDetail,
  kindLabel,
  makeSizeCanvasId,
  type SizeBodyDetail,
  type SizePageModel,
} from "../-data"

const QUICK_PICK_NAMES = ["Sun", "Earth", "Moon", "Jupiter", "Saturn"] as const

const READING_POPOVER_CLASS =
  "border border-sidebar-border bg-sidebar/95 text-sidebar-foreground backdrop-blur-sm"

const SIZE_KEYWORD_POPOVER_PROPS = {
  side: "bottom" as const,
  align: "start" as const,
  className: READING_POPOVER_CLASS,
}

type SizeLessonKeyword = Extract<LessonPiece, { kind: "keyword" }>["word"]

function sizeKeywordExplainer(word: SizeLessonKeyword) {
  switch (word) {
    case "diameter":
      return <DiameterExplainerSection />
    case "radius":
      return <RadiusExplainerSection />
    case "circumference":
      return <CircumferenceExplainerSection />
    case "volume":
    case "Volume":
      return <VolumeExplainerSection />
  }
}

function MeasurementLabel({ label }: { label: string }) {
  const word =
    label === "Diameter"
      ? "diameter"
      : label === "Radius"
        ? "radius"
        : label === "Circumference"
          ? "circumference"
          : label === "Volume"
            ? "volume"
            : null
  if (word == null) return label
  return (
    <ReadingKeyword
      variant="inline"
      popoverContent={sizeKeywordExplainer(word)}
      popoverContentProps={SIZE_KEYWORD_POPOVER_PROPS}
    >
      {label}
    </ReadingKeyword>
  )
}

type SelectedBodySidebarProps = {
  model: SizePageModel
  selectedBodyId: string | null
  /** Live canvas scale (CSS pixels per real-world km). */
  pxPerKm: number
  /** Display calibration (CSS pixels per real-world mm); CSS-spec fallback when uncalibrated. */
  pxPerMm: number
  /** True when the user has saved a measured display calibration. */
  isCalibrated: boolean
  /** Opens the display calibration dialog (same as Scale panel). */
  onOpenCalibration: () => void
  /** Canvas id of the comparison body. Null means Earth. */
  compareCanvasId: string | null
  onSelectBody: (canvasId: string) => void
  /** Canvas id currently set as the ruler unit, if any. */
  measureUnitCanvasId: string | null
  /** True while the canvas is waiting for a measure target. */
  measureArmed: boolean
  /** Sets the ruler unit and arms the measure tool. */
  onUseRuler: (canvasId: string) => void
  /** Disarms the measure tool. */
  onCancelRuler: () => void
}

export const SizeSelectedBodySidebarContent = memo(
  function SizeSelectedBodySidebarContent({
    model,
    selectedBodyId,
    pxPerKm,
    pxPerMm,
    isCalibrated,
    onOpenCalibration,
    compareCanvasId,
    onSelectBody,
    measureUnitCanvasId,
    measureArmed,
    onUseRuler,
    onCancelRuler,
  }: SelectedBodySidebarProps) {
    const { unitSystem, setUnitSystem } = useReadingUnitSystem()
    const detail = useMemo(
      () => findSizeBodyDetail(model, selectedBodyId, pxPerKm),
      [model, selectedBodyId, pxPerKm]
    )
    const compareOptions = useMemo(
      () =>
        collectSizeCanvasBodies(model)
          .slice()
          .sort((a, b) => a.row.name.localeCompare(b.row.name)),
      [model]
    )
    const earthCanvasId = makeSizeCanvasId("planet", EARTH_CATALOG_ID)
    const compareId =
      compareCanvasId &&
      compareOptions.some((body) => body.canvasId === compareCanvasId)
        ? compareCanvasId
        : earthCanvasId
    const earth = useMemo(() => findEarthSizeReference(model), [model])
    const compareBody = useMemo(
      () => compareOptions.find((body) => body.canvasId === compareId) ?? null,
      [compareId, compareOptions]
    )
    const lesson = useMemo(() => {
      if (!detail || !earth || !compareBody) return null
      return sizeLesson({
        catalogId: detail.catalogId,
        name: detail.name,
        diameterKm: detail.diameterKm,
        radiusKm: detail.radiusKm,
        earthDiameterKm: earth.diameterKm,
        earthRadiusKm: earth.radiusKm,
        compare: {
          catalogId: compareBody.row.id,
          name: compareBody.row.name,
          diameterKm: compareBody.row.diameterKm,
          radiusKm: compareBody.row.radiusKm ?? compareBody.row.diameterKm / 2,
        },
      })
    }, [compareBody, detail, earth])
    const measurements = useMemo(() => {
      if (!detail) return []
      return sizeMeasurementRows({
        diameterKm: detail.diameterKm,
        radiusKm: detail.radiusKm,
        massKg: detail.massKg,
        unitSystem,
      })
    }, [detail, unitSystem])

    if (!detail) {
      const picks = QUICK_PICK_NAMES.flatMap((name) => {
        const body = collectSizeCanvasBodies(model).find(
          (item) => item.row.name === name
        )
        return body ? [body] : []
      })
      return (
        <div className="flex flex-col gap-3">
          <p className="text-base leading-snug text-sidebar-foreground/90">
            Pick a body, then drag the circles on top of each other to compare
            their sizes.
          </p>
          <div className="flex flex-wrap gap-2">
            {picks.map((body) => (
              <Button
                key={body.canvasId}
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => onSelectBody(body.canvasId)}
              >
                {body.row.name}
              </Button>
            ))}
          </div>
          <SourcesSection
            citationIds={CONCEPT_SOURCES.size.citationIds}
            simplifications={CONCEPT_SOURCES.size.simplifications}
          />
        </div>
      )
    }

    const titleSymbolHref = planetSymbolHrefForDisplayName(detail.name)
    const runningName = bodyRunningName(detail.name)

    return (
      <div className="flex w-full min-w-0 flex-col gap-3">
        <h1 className="flex flex-wrap items-center justify-between gap-2 font-heading text-2xl font-semibold tracking-tight text-sidebar-foreground">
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
            <span className="min-w-0 break-words">{detail.name}</span>
          </span>
          <Badge variant="secondary" className="w-fit shrink-0">
            {kindLabel(detail.kind)}
          </Badge>
        </h1>
        <DiskArtNote note={sideDiskArtNote(detail.name, detail.kind)} />
        <h2 className="mt-2 font-heading text-lg font-semibold text-sidebar-foreground">
          Size
        </h2>
        {lesson ? (
          <div className="flex flex-col gap-3">
            {lesson.paragraphs.map((paragraph, index) => {
              const rulerCanvasId =
                lesson.lineup == null
                  ? null
                  : lesson.lineup.ruler === "compare"
                    ? compareId
                    : selectedBodyId
              return (
                <Fragment key={index}>
                  <p className="text-base leading-snug break-words text-sidebar-foreground/90">
                    {paragraph.map((part, partIndex) => (
                      <LessonPartView
                        key={partIndex}
                        part={part}
                        unitSystem={unitSystem}
                        onSystemChange={setUnitSystem}
                      />
                    ))}
                  </p>
                  {index === 1 && lesson.lineup && rulerCanvasId ? (
                    <DiameterRulerPrompt
                      lineup={lesson.lineup}
                      armed={
                        measureArmed && measureUnitCanvasId === rulerCanvasId
                      }
                      onUse={() => onUseRuler(rulerCanvasId)}
                      onCancel={onCancelRuler}
                    />
                  ) : null}
                </Fragment>
              )
            })}
            <p className="text-base leading-snug break-words text-sidebar-foreground/90">
              {lesson.screen}
            </p>
          </div>
        ) : (
          <p className="text-base leading-snug break-words text-sidebar-foreground/90">
            Earth's size is missing from this snapshot, so this page can't
            compare with Earth yet.
          </p>
        )}

        <DisclosureSection title="Measurements">
          <p className="mb-2 text-xs leading-snug text-sidebar-foreground/60">
            Real size of {runningName}.
          </p>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1.5 text-sm text-sidebar-foreground/90">
            {measurements.map((row) => (
              <Fragment key={row.label}>
                <dt className="text-sidebar-foreground/60">
                  <MeasurementLabel label={row.label} />
                </dt>
                <dd className="min-w-0 text-right font-medium text-sidebar-foreground">
                  <ReadingNumberButton
                    spoken={row.spoken}
                    expanded={row.expanded ?? undefined}
                    expandedSpoken={row.expandedSpoken ?? undefined}
                    system={unitSystem}
                    onSystemChange={setUnitSystem}
                    className="whitespace-nowrap"
                  >
                    <MeasurementFigure row={row} />
                  </ReadingNumberButton>
                </dd>
              </Fragment>
            ))}
          </dl>
        </DisclosureSection>

        <OnScreenSize
          detail={detail}
          runningName={runningName}
          pxPerKm={pxPerKm}
          pxPerMm={pxPerMm}
          isCalibrated={isCalibrated}
          onOpenCalibration={onOpenCalibration}
          unitSystem={unitSystem}
          onSystemChange={setUnitSystem}
        />
        <SourcesSection
          citationIds={CONCEPT_SOURCES.size.citationIds}
          simplifications={CONCEPT_SOURCES.size.simplifications}
        />
      </div>
    )
  }
)

type SelectedBodySidebarFooterProps = {
  model: SizePageModel
  selectedBodyId: string | null
  pxPerKm: number
  compareCanvasId: string | null
  onCompareCanvasIdChange: (canvasId: string) => void
  onZoomToFit: () => void
  onMeasureWithBody: () => void
  /** True while the canvas is waiting for a measure target. */
  measureArmed: boolean
  /** Canvas id of the armed ruler unit, if one is set. */
  measureUnitCanvasId: string | null
}

export const SizeSelectedBodySidebarFooter = memo(
  function SizeSelectedBodySidebarFooter({
    model,
    selectedBodyId,
    pxPerKm,
    compareCanvasId,
    onCompareCanvasIdChange,
    onZoomToFit,
    onMeasureWithBody,
    measureArmed,
    measureUnitCanvasId,
  }: SelectedBodySidebarFooterProps) {
    const detail = useMemo(
      () => findSizeBodyDetail(model, selectedBodyId, pxPerKm),
      [model, selectedBodyId, pxPerKm]
    )
    const compareOptions = useMemo(
      () =>
        collectSizeCanvasBodies(model)
          .slice()
          .sort((a, b) => a.row.name.localeCompare(b.row.name)),
      [model]
    )
    const earthCanvasId = makeSizeCanvasId("planet", EARTH_CATALOG_ID)
    const compareId =
      compareCanvasId &&
      compareOptions.some((body) => body.canvasId === compareCanvasId)
        ? compareCanvasId
        : earthCanvasId

    if (!detail) return null

    const runningName = bodyRunningName(detail.name)
    const measureLabel = `Measure with ${runningName}`

    return (
      <div className="flex flex-col gap-2 border-t border-sidebar-border p-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <FooterIconButton label="Zoom to fit" onClick={onZoomToFit}>
              <Scan />
            </FooterIconButton>
            <FooterIconButton
              label={measureLabel}
              pressed={measureArmed && measureUnitCanvasId === selectedBodyId}
              onClick={onMeasureWithBody}
            >
              <Ruler />
            </FooterIconButton>
          </div>
          <div className="ml-auto flex min-w-0 items-center gap-2">
            <label
              htmlFor="size-compare-with"
              className="text-sm font-medium text-sidebar-foreground"
            >
              Compare with
            </label>
            {compareId !== earthCanvasId ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => onCompareCanvasIdChange(earthCanvasId)}
              >
                Use Earth
              </Button>
            ) : null}
          </div>
        </div>
        <Select value={compareId} onValueChange={onCompareCanvasIdChange}>
          <SelectTrigger id="size-compare-with" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {compareOptions.map((body) => (
              <SelectItem key={body.canvasId} value={body.canvasId}>
                {body.row.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    )
  }
)

function FooterIconButton({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string
  pressed?: boolean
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

function DisclosureSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <Collapsible
      defaultOpen={false}
      className="group/disclosure rounded-xl border border-sidebar-border bg-sidebar/40"
    >
      <CollapsibleTrigger
        className={cn(
          "flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm font-medium text-sidebar-foreground ring-sidebar-ring outline-none",
          "hover:bg-sidebar-accent/60 focus-visible:ring-2"
        )}
      >
        <span>{title}</span>
        <ChevronUp
          aria-hidden
          className="ml-auto size-4 shrink-0 text-sidebar-foreground/70 transition-transform duration-200 group-data-[state=open]/disclosure:rotate-180"
        />
        <span className="sr-only">Toggle {title} section</span>
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t border-sidebar-border/80 px-3 pt-3 pb-2">
        {children}
      </CollapsibleContent>
    </Collapsible>
  )
}

function DiameterRulerPrompt({
  lineup,
  armed,
  onUse,
  onCancel,
}: {
  lineup: SizeLessonLineup
  armed: boolean
  onUse: () => void
  onCancel: () => void
}) {
  const steps = diameterRulerSteps(lineup)
  return (
    <div className="flex flex-col items-start gap-2">
      <p className="text-base leading-snug text-sidebar-foreground/90">
        {steps.intro}
      </p>
      <ol className="list-decimal space-y-1 pl-5 text-base leading-snug text-sidebar-foreground/90">
        <li>{steps.tapButton}</li>
        <li>{steps.tapBody}</li>
      </ol>
      <Button
        type="button"
        size="sm"
        variant={armed ? "default" : "outline"}
        className="h-auto min-h-8 max-w-full whitespace-normal"
        aria-pressed={armed}
        onClick={armed ? onCancel : onUse}
      >
        <Ruler />
        {armed ? "Cancel" : steps.buttonLabel}
      </Button>
    </div>
  )
}

function LessonPartView({
  part,
  unitSystem,
  onSystemChange,
}: {
  part: LessonPiece
  unitSystem: ReadingUnitSystem
  onSystemChange: (system: ReadingUnitSystem) => void
}) {
  if (part.kind === "text") return part.text
  if (part.kind === "keyword") {
    return (
      <ReadingKeyword
        variant="inline"
        popoverContent={sizeKeywordExplainer(part.word)}
        popoverContentProps={SIZE_KEYWORD_POPOVER_PROPS}
      >
        {part.word}
      </ReadingKeyword>
    )
  }
  if (part.kind === "length") {
    const display =
      unitSystem === "metric"
        ? formatStudentLength(part.km)
        : formatStudentLengthImperial(part.km)
    return (
      <ReadingNumberButton
        spoken={spokenStudentLength(part.km, unitSystem)}
        system={unitSystem}
        onSystemChange={onSystemChange}
      >
        {display}
      </ReadingNumberButton>
    )
  }
  return (
    <ReadingNumberButton spoken={spokenStudentCount(part.text)}>
      {part.text}
    </ReadingNumberButton>
  )
}

function formatDiameterPx(px: number): string {
  if (!Number.isFinite(px) || px < 0) return "—"
  const digits = px >= 1 ? 1 : px >= 0.01 ? 3 : 4
  return `${px.toLocaleString("en-US", { maximumFractionDigits: digits })} px`
}

function spokenPixels(px: number): string {
  const display = formatDiameterPx(px)
  const number = display.replace(/ px$/, "")
  const words = spokenNumberEnUsFromEnUsDisplay(number)
  if (!words) return display
  const phrase = `${words} pixels`
  return `${phrase.charAt(0).toUpperCase()}${phrase.slice(1)}`
}

function MeasurementFigure({ row }: { row: SizeMeasurementRow }) {
  if (!row.power) return row.value
  return (
    <>
      {row.power.mantissa} × 10
      <sup className="text-[0.75em]">{row.power.exponent}</sup> {row.unit}
    </>
  )
}

function OnScreenSize({
  detail,
  runningName,
  pxPerKm,
  pxPerMm,
  isCalibrated,
  onOpenCalibration,
  unitSystem,
  onSystemChange,
}: {
  detail: SizeBodyDetail
  runningName: string
  pxPerKm: number
  pxPerMm: number
  isCalibrated: boolean
  onOpenCalibration: () => void
  unitSystem: ReadingUnitSystem
  onSystemChange: (system: ReadingUnitSystem) => void
}) {
  const mm = scaledDiameterMm(detail.diameterKm, pxPerKm, pxPerMm)
  const scaled = formatScaledDiameter(mm, unitSystem)
  const scaledSpoken = spokenScaledDiameterSentence(mm, unitSystem)

  return (
    <DisclosureSection title="On this screen">
      <p className="mb-2 text-xs leading-snug text-sidebar-foreground/60">
        These describe the drawn circle, not the real size of {runningName}.
      </p>
      <dl className="space-y-3 text-sm text-sidebar-foreground/90">
        <div className="min-w-0">
          <dt className="text-sidebar-foreground/60">Pixel diameter</dt>
          <dd className="mt-0.5 font-medium text-sidebar-foreground">
            <ReadingNumberButton spoken={spokenPixels(detail.diameterPx)}>
              {formatDiameterPx(detail.diameterPx)}
            </ReadingNumberButton>
          </dd>
          <p className="mt-0.5 text-xs leading-snug text-sidebar-foreground/60">
            Screen pixels across that circle.
          </p>
        </div>
        <div className="min-w-0">
          <dt className="text-sidebar-foreground/60">Scaled diameter</dt>
          <dd className="mt-0.5 min-w-0 font-medium text-sidebar-foreground">
            {!Number.isFinite(mm) ? (
              <span className="tabular-nums">—</span>
            ) : !isCalibrated ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-auto min-h-8 max-w-full px-3 text-sm font-medium whitespace-normal"
                onClick={() => onOpenCalibration()}
                aria-label="Open display calibration to see scaled diameter on your screen"
              >
                Calibrate to see
              </Button>
            ) : (
              <ReadingNumberButton
                spoken={scaledSpoken}
                system={unitSystem}
                onSystemChange={onSystemChange}
              >
                ≈ {scaled.display} {scaled.unit}
              </ReadingNumberButton>
            )}
          </dd>
          <p className="mt-0.5 text-xs leading-snug text-sidebar-foreground/60">
            How wide that circle is on your display.
          </p>
        </div>
      </dl>
    </DisclosureSection>
  )
}
