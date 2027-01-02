import { createPortal } from "react-dom"
import { ExternalLink } from "lucide-react"

import {
  SourcesList,
  SourcesSection,
} from "@/components/citations/sources-list"
import { CONCEPT_SOURCES } from "@/lib/citations/concept-sources"
import type { CitationId } from "@/lib/citations/registry"
import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { KeywordPopoverBody } from "@/components/reading/keyword-popover"
import { ReadingKeyword } from "@/components/reading/reading-keyword"
import { DiskArtNote } from "@/components/solar-system/disk-art-note"
import { glossaryDiagram } from "@/lib/lessons/glossary-diagrams"
import { Button } from "@/components/ui/button"
import { fromAboveDiskArtNote } from "@/lib/solar-system/disk-art-notes"
import {
  factsForBody,
  sourcesForBody,
  type PlanetaryFactsCatalog,
} from "@/lib/solar-system/systems/system-facts"
import {
  HOST_LOCAL_ID,
  satelliteLocalId,
  splitSystemBodyId,
  systemBodyId,
  type PlanetarySystemModel,
  type SystemSatellite,
} from "@/lib/solar-system/systems/system-model"
import {
  objectLessonsFor,
  relatedTopicsFor,
  topicById,
  type SystemLearning,
  type TopicId,
  type TopicLesson,
} from "@/lib/solar-system/systems/system-topics"

import { SystemExploreTopics } from "./system-explore-topics-collapsible"
import { SystemLessonText } from "./system-lesson-text"

function radiusShare(fraction: number): string {
  const percent = fraction * 100
  if (percent < 0.1) return "a tiny fraction of its radius"
  if (percent >= 10) {
    return `about ${Math.round(percent).toLocaleString("en-US")}% of its radius`
  }
  return `about ${percent.toFixed(1)}% of its radius`
}

function formatKm(km: number): string {
  const digits = Math.abs(km) >= 100 ? 0 : 1
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: digits }).format(km)} km`
}

function formatPeriod(seconds: number): string {
  if (!(seconds > 0)) return "Unknown"
  const minutes = seconds / 60
  if (minutes < 180) return `${minutes.toFixed(1)} min`
  const hours = seconds / 3600
  if (hours < 48)
    return `${hours < 10 ? hours.toFixed(1) : Math.round(hours)} hr`
  const days = seconds / 86_400
  if (days < 400)
    return `${days < 10 ? days.toFixed(1) : Math.round(days)} days`
  return `${(days / 365.25).toFixed(2)} yr`
}

function findSatellite(
  model: PlanetarySystemModel,
  localId: string
): SystemSatellite | undefined {
  return model.satellites.find(
    (satellite) => satelliteLocalId(satellite) === localId
  )
}

function bodyName(model: PlanetarySystemModel, localId: string): string {
  if (localId === HOST_LOCAL_ID) return model.host.name
  return findSatellite(model, localId)?.name ?? "This object"
}

function catalogIdFor(
  model: PlanetarySystemModel,
  localId: string
): string | null {
  if (localId === HOST_LOCAL_ID) return model.host.catalogId
  return findSatellite(model, localId)?.id ?? null
}

function CoolFacts({
  facts,
  sourceIds,
}: {
  facts: readonly string[]
  sourceIds: readonly CitationId[]
}) {
  const listed = facts.filter((fact) => fact.trim() !== "")
  if (listed.length === 0) return null
  return (
    <div className="mt-3 border-t border-sidebar-border/80 pt-3">
      <h3 className="text-sm font-medium text-sidebar-foreground">
        Cool facts
      </h3>
      <ul className="mt-2 list-disc space-y-1.5 pl-4 text-sm leading-snug text-sidebar-foreground/85">
        {listed.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>
      {sourceIds.length > 0 ? (
        <div className="mt-2">
          <SourcesList citationIds={sourceIds} compact />
        </div>
      ) : null}
    </div>
  )
}

function OverviewButton({ onShowOverview }: { onShowOverview: () => void }) {
  return (
    <button
      type="button"
      className="w-fit text-sm font-medium text-link underline underline-offset-2"
      onClick={onShowOverview}
    >
      System overview
    </button>
  )
}

function BodyStats({
  model,
  localId,
  pxPerKmSize,
  facts,
  sourceIds,
}: {
  model: PlanetarySystemModel
  localId: string
  pxPerKmSize: number
  facts: readonly string[]
  sourceIds: readonly CitationId[]
}) {
  if (localId === HOST_LOCAL_ID) {
    const pixelDiameter = model.host.diameterKm * pxPerKmSize
    return (
      <section className="rounded-xl border border-sidebar-border bg-sidebar/40 px-3 py-3">
        <h2 className="font-heading text-base font-semibold text-sidebar-foreground">
          {model.host.name}
        </h2>
        <DiskArtNote
          note={fromAboveDiskArtNote(
            model.host.name,
            model.hostKind === "dwarf" ? "dwarf" : "planet"
          )}
          className="mt-2"
        />
        <dl className="mt-3 space-y-1.5 text-xs text-sidebar-foreground/80">
          <div className="flex justify-between gap-3">
            <dt>Diameter</dt>
            <dd className="text-sidebar-foreground tabular-nums">
              {formatKm(model.host.diameterKm)}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>On screen</dt>
            <dd className="text-sidebar-foreground tabular-nums">
              {pixelDiameter >= 1
                ? `${pixelDiameter.toFixed(pixelDiameter < 10 ? 1 : 0)} px`
                : "Marker"}
            </dd>
          </div>
        </dl>
        <CoolFacts facts={facts} sourceIds={sourceIds} />
      </section>
    )
  }

  const satellite = findSatellite(model, localId)
  if (!satellite) return null
  const altitudeKm = satellite.semiMajorAxisKm - model.host.radiusKm
  const pixelDiameter =
    satellite.diameterKm == null ? null : satellite.diameterKm * pxPerKmSize

  return (
    <section className="rounded-xl border border-sidebar-border bg-sidebar/40 px-3 py-3">
      <h2 className="font-heading text-base font-semibold text-sidebar-foreground">
        {satellite.name}
      </h2>
      {satellite.description ? (
        <p className="mt-2 text-sm leading-snug text-sidebar-foreground/85">
          {satellite.description}
        </p>
      ) : null}
      {satellite.diskSrc ? (
        <DiskArtNote
          note={fromAboveDiskArtNote(satellite.name, "moon")}
          className="mt-2"
        />
      ) : null}
      <dl className="mt-3 space-y-1.5 text-xs text-sidebar-foreground/80">
        <div className="flex justify-between gap-3">
          <dt>{satellite.category === "artificial" ? "Span" : "Diameter"}</dt>
          <dd className="text-sidebar-foreground tabular-nums">
            {satellite.diameterKm == null
              ? "Unknown"
              : formatKm(satellite.diameterKm)}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>From center</dt>
          <dd className="text-sidebar-foreground tabular-nums">
            {formatKm(satellite.semiMajorAxisKm)}
          </dd>
        </div>
        {altitudeKm > 0 ? (
          <div className="flex justify-between gap-3">
            <dt>Above the surface</dt>
            <dd className="text-sidebar-foreground tabular-nums">
              {formatKm(altitudeKm)}
            </dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-3">
          <dt>One orbit</dt>
          <dd className="text-right text-sidebar-foreground tabular-nums">
            {formatPeriod(satellite.periodSec)}
            {satellite.periodSource === "kepler" ? " (calculated)" : ""}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>On screen</dt>
          <dd className="text-sidebar-foreground tabular-nums">
            {pixelDiameter != null && pixelDiameter >= 1
              ? `${pixelDiameter.toFixed(pixelDiameter < 10 ? 1 : 0)} px`
              : "Marker"}
          </dd>
        </div>
      </dl>
      {satellite.tidalLocked ? (
        <p className="mt-3 text-xs leading-snug text-sidebar-foreground/80">
          The same face points at {model.host.name}. A small pointer line on the
          canvas marks that side.
        </p>
      ) : null}
      {satellite.referenceUrl ? (
        <a
          href={satellite.referenceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-link underline underline-offset-2"
        >
          Source
          <ExternalLink aria-hidden className="size-3.5" />
          <span className="sr-only">(opens in new tab)</span>
        </a>
      ) : null}
      <CoolFacts facts={facts} sourceIds={sourceIds} />
    </section>
  )
}

function ObjectLessons({
  learning,
  model,
  localId,
  activeTopic,
  onSelectTopic,
}: {
  learning: SystemLearning
  model: PlanetarySystemModel
  localId: string
  activeTopic: TopicLesson | null
  onSelectTopic: (topicId: TopicId) => void
}) {
  const matches = objectLessonsFor(learning, localId)
  const activeHere =
    activeTopic?.scope === "object" && activeTopic.primaryLocalId === localId
      ? activeTopic
      : null
  const shown = activeHere ? [activeHere] : matches.slice(0, 2)
  const shownIds = new Set(shown.map((topic) => topic.id))
  const links = relatedTopicsFor(learning, localId).filter(
    (topic) => !shownIds.has(topic.id)
  )

  return (
    <>
      {shown.map((topic) => (
        <section
          key={topic.id}
          className="rounded-xl border border-sidebar-border bg-sidebar/40 px-3 py-3"
        >
          <h3 className="font-heading text-sm font-semibold text-sidebar-foreground">
            {topic.title}
          </h3>
          <div className="mt-2">
            <SystemLessonText paragraphs={topic.paragraphs} />
          </div>
        </section>
      ))}
      {links.length > 0 ? (
        <section className="rounded-xl border border-sidebar-border bg-sidebar/40 px-3 py-3">
          <h3 className="font-heading text-sm font-semibold text-sidebar-foreground">
            Related topics
          </h3>
          <ul className="mt-2 space-y-2">
            {links.map((topic) => (
              <li key={topic.id}>
                <button
                  type="button"
                  className="text-left text-sm font-medium text-link underline underline-offset-2"
                  onClick={() => onSelectTopic(topic.id)}
                >
                  {topic.title}
                </button>
                {topic.objectNotes[localId] ? (
                  <p className="mt-1 text-xs leading-snug text-sidebar-foreground/80">
                    {topic.objectNotes[localId]}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {shown.length === 0 && links.length === 0 ? (
        <p className="text-sm leading-snug text-sidebar-foreground/80">
          {bodyName(model, localId)} is on the canvas.
          {learning.topics.length > 0
            ? " Open Explore topics to see what this system can teach."
            : ""}
        </p>
      ) : null}
    </>
  )
}

function SystemTopicPanel({
  model,
  topic,
  onSelectBody,
}: {
  model: PlanetarySystemModel
  topic: TopicLesson
  onSelectBody: (bodyId: string) => void
}) {
  return (
    <section className="rounded-xl border border-sidebar-border bg-sidebar/40 px-3 py-3">
      <h2 className="font-heading text-base font-semibold text-sidebar-foreground">
        {topic.title}
      </h2>
      <p className="mt-2 text-xs leading-snug text-sidebar-foreground/70">
        Click any body below to inspect it.
      </p>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {topic.focusLocalIds.map((localId) => (
          <li key={localId}>
            <button
              type="button"
              className="rounded-full border border-sidebar-border px-2 py-0.5 text-xs text-sidebar-foreground hover:bg-sidebar-accent/60"
              onClick={() => onSelectBody(systemBodyId(model.slug, localId))}
            >
              {bodyName(model, localId)}
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-3">
        <SystemLessonText paragraphs={topic.paragraphs} />
      </div>
    </section>
  )
}

function BarycenterCard({
  model,
  enabled,
  onEnabledChange,
}: {
  model: PlanetarySystemModel
  enabled: boolean
  onEnabledChange: (enabled: boolean) => void
}) {
  const offset = model.barycenter.offsetKm
  const fraction = model.barycenter.fractionOfHostRadius
  const hasOffset = offset != null && fraction != null
  const place = model.barycenter.isOutsideHost
    ? `outside ${model.host.name}`
    : `inside ${model.host.name}`
  const sourceLine =
    model.barycenter.source === "calculated"
      ? " Worked out from the masses and the distance between them."
      : model.barycenter.source === "listed"
        ? ` Measured for ${model.host.name}.`
        : ""

  return (
    <section className="rounded-xl border border-sidebar-border bg-sidebar/40 px-3 py-3">
      <h2 className="font-heading text-sm font-semibold text-sidebar-foreground">
        Barycenter orbits
      </h2>
      <p className="mt-2 text-sm leading-snug text-sidebar-foreground/85">
        Moons pull on planets too, so both orbit a{" "}
        <ReadingKeyword
          variant="inline"
          popoverContent={
            <KeywordPopoverBody
              definition="Gravity pulls both ways. The barycenter is the shared center of gravity both worlds circle, on opposite sides."
              diagram={glossaryDiagram("barycenter")}
            />
          }
          popoverContentProps={{
            side: "bottom",
            align: "start",
            className:
              "border border-sidebar-border bg-sidebar/95 text-sidebar-foreground backdrop-blur-sm",
          }}
        >
          barycenter
        </ReadingKeyword>
        {". Turn this on to watch "}
        {model.host.name} wobble or swing around it.
      </p>
      {hasOffset ? (
        <p className="mt-2 text-xs leading-snug text-sidebar-foreground/80">
          The barycenter sits {formatKm(offset)} from the center of{" "}
          {model.host.name} ({radiusShare(fraction)}), which puts it {place}.
          {sourceLine}
        </p>
      ) : (
        <p className="mt-2 text-xs leading-snug text-sidebar-foreground/80">
          {model.host.name} does not have a barycenter distance here.
        </p>
      )}
      <Button
        type="button"
        variant={enabled ? "default" : "secondary"}
        size="sm"
        className="mt-3 w-full"
        disabled={!hasOffset}
        aria-pressed={enabled}
        onClick={() => onEnabledChange(!enabled)}
      >
        {enabled ? "Hide barycenter orbits" : "Show barycenter orbits"}
      </Button>
    </section>
  )
}

export function SystemLeftSidebarPortal({
  primary,
  systems,
  selectedBodyId,
  pxPerKmSize,
  barycenterEnabled,
  onBarycenterEnabledChange,
  facts,
  learning,
  activeTopicId,
  onSelectTopic,
  onShowOverview,
  onSelectBody,
}: {
  primary: PlanetarySystemModel
  systems: readonly PlanetarySystemModel[]
  selectedBodyId: string | null
  pxPerKmSize: number
  barycenterEnabled: boolean
  onBarycenterEnabledChange: (enabled: boolean) => void
  facts: PlanetaryFactsCatalog
  learning: SystemLearning
  activeTopicId: TopicId | null
  onSelectTopic: (topicId: TopicId) => void
  onShowOverview: () => void
  onSelectBody: (bodyId: string) => void
}) {
  const { leftSidebarContentMount } = useAppHeaderSlots()
  if (!leftSidebarContentMount) return null

  const parsed = selectedBodyId ? splitSystemBodyId(selectedBodyId) : null
  const model =
    systems.find((system) => system.slug === parsed?.slug) ?? primary
  const onPrimary = parsed == null || parsed.slug === primary.slug
  const localId = parsed?.localId ?? null
  const topic = onPrimary ? topicById(learning, activeTopicId) : null
  const showSystemTopic = topic?.scope === "system"
  const showObject = localId != null && !showSystemTopic
  const catalogId = localId ? catalogIdFor(model, localId) : null
  const objectFacts = catalogId ? factsForBody(facts, catalogId) : []
  const objectSources = catalogId ? sourcesForBody(facts, catalogId) : []

  return createPortal(
    <div className="flex flex-col gap-2">
      {showSystemTopic || showObject ? (
        <OverviewButton onShowOverview={onShowOverview} />
      ) : null}
      <SystemExploreTopics
        topics={learning.topics}
        activeTopicId={onPrimary ? activeTopicId : null}
        onSelectTopic={onSelectTopic}
      />
      {showSystemTopic && topic ? (
        <SystemTopicPanel
          model={primary}
          topic={topic}
          onSelectBody={onSelectBody}
        />
      ) : null}
      {showObject && localId ? (
        <>
          {!onPrimary ? (
            <p className="text-xs leading-snug text-sidebar-foreground/70">
              These topics are about {primary.name}. This body is part of the{" "}
              {model.name} system.
            </p>
          ) : null}
          <BodyStats
            model={model}
            localId={localId}
            pxPerKmSize={pxPerKmSize}
            facts={objectFacts}
            sourceIds={objectSources}
          />
          {onPrimary ? (
            <ObjectLessons
              learning={learning}
              model={model}
              localId={localId}
              activeTopic={topic}
              onSelectTopic={onSelectTopic}
            />
          ) : null}
        </>
      ) : null}
      {!showSystemTopic && !showObject ? (
        <section className="rounded-xl border border-sidebar-border bg-sidebar/40 px-3 py-3">
          <h2 className="font-heading text-base font-semibold text-sidebar-foreground">
            About {primary.host.name}
          </h2>
          <div className="mt-2">
            <SystemLessonText paragraphs={learning.overview} />
          </div>
          <CoolFacts
            facts={factsForBody(facts, primary.host.catalogId)}
            sourceIds={sourcesForBody(facts, primary.host.catalogId)}
          />
        </section>
      ) : null}
      <SourcesSection
        citationIds={CONCEPT_SOURCES.systems.citationIds}
        simplifications={CONCEPT_SOURCES.systems.simplifications}
      />
      {onPrimary && activeTopicId === "barycenters" ? (
        <BarycenterCard
          model={primary}
          enabled={barycenterEnabled}
          onEnabledChange={onBarycenterEnabledChange}
        />
      ) : null}
    </div>,
    leftSidebarContentMount
  )
}
