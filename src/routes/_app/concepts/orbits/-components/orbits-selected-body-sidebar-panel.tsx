import { useMemo } from "react"

import { SourcesSection } from "@/components/citations/sources-list"
import { CONCEPT_SOURCES } from "@/lib/citations/concept-sources"
import { DiskArtNote } from "@/components/solar-system/disk-art-note"
import { fromAboveDiskArtNote } from "@/lib/solar-system/disk-art-notes"
import {
  orbitPeriodDisplay,
  orbitsBodyLesson,
  orbitsTopicById,
  type OrbitsLearning,
  type OrbitsTopicId,
  type OrbitsTopicLesson,
} from "@/lib/solar-system/orbits/orbits-lesson"
import { planetSymbolHrefForDisplayName } from "@/lib/solar-system/planet-symbol"
import { formatStudentLength } from "@/lib/solar-system/size/size-lesson"
import { formatEccentricity } from "@/lib/solar-system/systems/system-format"

import {
  collectDistanceBodies,
  findDistanceBodyDetail,
  kindLabel,
  type SolarSystemJson,
  type SizePageModel,
} from "../../distance/-data"
import { SidebarStatsDataCollapsible } from "../../distance/-components/distance-selected-body-sidebar-panel"
import { SystemExploreTopics } from "@/routes/_app/solar-system/systems/-components/system-explore-topics-collapsible"

import { OrbitsLessonText } from "./orbits-lesson-text"

function OverviewButton({ onShowOverview }: { onShowOverview: () => void }) {
  return (
    <button
      type="button"
      className="w-fit text-sm font-medium text-link underline underline-offset-2"
      onClick={onShowOverview}
    >
      Solar system overview
    </button>
  )
}

function TopicPanel({
  topic,
  bodyNameById,
  onSelectBody,
}: {
  topic: OrbitsTopicLesson
  bodyNameById: Map<string, string>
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
        {topic.focusCanvasIds.map((canvasId) => (
          <li key={canvasId}>
            <button
              type="button"
              className="rounded-full border border-sidebar-border px-2 py-0.5 text-xs text-sidebar-foreground hover:bg-sidebar-accent/60"
              onClick={() => onSelectBody(canvasId)}
            >
              {bodyNameById.get(canvasId) ?? "World"}
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-3">
        <OrbitsLessonText paragraphs={topic.paragraphs} />
      </div>
    </section>
  )
}

function RelatedTopics({
  learning,
  canvasId,
  onSelectTopic,
}: {
  learning: OrbitsLearning
  canvasId: string
  onSelectTopic: (topicId: OrbitsTopicId) => void
}) {
  if (learning.topics.length === 0) return null
  return (
    <section className="rounded-xl border border-sidebar-border bg-sidebar/40 px-3 py-3">
      <h3 className="font-heading text-sm font-semibold text-sidebar-foreground">
        Related topics
      </h3>
      <ul className="mt-2 space-y-2">
        {learning.topics.map((topic) => (
          <li key={topic.id}>
            <button
              type="button"
              className="text-left text-sm font-medium text-link underline underline-offset-2"
              onClick={() => onSelectTopic(topic.id)}
            >
              {topic.title}
            </button>
            {topic.objectNotes[canvasId] ? (
              <p className="mt-1 text-xs leading-snug text-sidebar-foreground/80">
                {topic.objectNotes[canvasId]}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}

type OrbitsSelectedBodySidebarProps = {
  model: SizePageModel
  json: SolarSystemJson
  selectedBodyId: string | null
  learning: OrbitsLearning
  activeTopicId: OrbitsTopicId | null
  onSelectTopic: (topicId: OrbitsTopicId) => void
  onShowOverview: () => void
  onSelectBody: (bodyId: string) => void
}

export function OrbitsSelectedBodySidebarContent({
  model,
  json,
  selectedBodyId,
  learning,
  activeTopicId,
  onSelectTopic,
  onShowOverview,
  onSelectBody,
}: OrbitsSelectedBodySidebarProps) {
  const bodies = useMemo(
    () => collectDistanceBodies(model, json),
    [model, json]
  )
  const bodyNameById = useMemo(() => {
    const names = new Map<string, string>()
    for (const body of bodies) names.set(body.canvasId, body.row.name)
    return names
  }, [bodies])

  const topic = orbitsTopicById(learning, activeTopicId)
  const showTopic = topic != null
  const detail = findDistanceBodyDetail(model, json, selectedBodyId)
  const selectedBody = bodies.find((body) => body.canvasId === selectedBodyId)
  const showObject = !showTopic && detail != null && selectedBody != null

  const rawE = selectedBody?.raw?.elements?.e
  const eccentricity = rawE != null && Number.isFinite(rawE) ? rawE : null
  const rawPeriod = selectedBody?.raw?.elements?.period_days
  const periodDays =
    rawPeriod != null && Number.isFinite(rawPeriod) ? rawPeriod : null

  const titleSymbolHref = detail
    ? planetSymbolHrefForDisplayName(detail.name)
    : null

  return (
    <div className="flex flex-col gap-2">
      {showTopic || showObject ? (
        <OverviewButton onShowOverview={onShowOverview} />
      ) : null}
      <SystemExploreTopics
        topics={learning.topics}
        activeTopicId={activeTopicId}
        onSelectTopic={onSelectTopic}
      />
      {showTopic && topic ? (
        <TopicPanel
          topic={topic}
          bodyNameById={bodyNameById}
          onSelectBody={onSelectBody}
        />
      ) : null}
      {showObject && detail && selectedBody ? (
        <>
          <section className="rounded-xl border border-sidebar-border bg-sidebar/40 px-3 py-3">
            <h2 className="flex min-w-0 items-center gap-2 font-heading text-base font-semibold text-sidebar-foreground">
              {titleSymbolHref ? (
                <img
                  src={titleSymbolHref}
                  alt=""
                  aria-hidden
                  className="size-7 shrink-0 dark:filter-[invert(1)_brightness(1.1)]"
                  draggable={false}
                />
              ) : null}
              <span className="min-w-0 break-words">{detail.name}</span>
            </h2>
            <p className="mt-1 text-xs text-sidebar-foreground/70">
              {kindLabel(detail.kind)}
            </p>
            <DiskArtNote
              note={fromAboveDiskArtNote(detail.name, detail.kind)}
              className="mt-2"
            />
            <div className="mt-3">
              <OrbitsLessonText
                paragraphs={orbitsBodyLesson({
                  canvasId: selectedBody.canvasId,
                  name: detail.name,
                  kind: detail.kind,
                  parentPlanetName: detail.parentPlanetName,
                  eccentricity,
                  periodDays,
                  perihelionKm: detail.perihelionKm,
                  aphelionKm: detail.aphelionKm,
                })}
              />
            </div>
            {detail.kind !== "star" ? (
              <div className="mt-3">
                <SidebarStatsDataCollapsible title="Orbit measurements">
                  <dl className="space-y-2 text-sm text-sidebar-foreground/90">
                    <div>
                      <dt className="text-sidebar-foreground/60">
                        Orbit shape (eccentricity)
                      </dt>
                      <dd className="mt-0.5 font-medium text-sidebar-foreground tabular-nums">
                        {eccentricity != null
                          ? formatEccentricity(eccentricity)
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sidebar-foreground/60">
                        One full trip (orbital period)
                      </dt>
                      <dd className="mt-0.5 font-medium text-sidebar-foreground">
                        {periodDays != null && periodDays > 0
                          ? orbitPeriodDisplay(periodDays)
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sidebar-foreground/60">
                        {detail.kind === "moon"
                          ? "Closest point (periapsis)"
                          : "Closest point (perihelion)"}
                      </dt>
                      <dd className="mt-0.5 font-medium text-sidebar-foreground tabular-nums">
                        {detail.perihelionKm != null &&
                        Number.isFinite(detail.perihelionKm)
                          ? formatStudentLength(detail.perihelionKm)
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sidebar-foreground/60">
                        {detail.kind === "moon"
                          ? "Farthest point (apoapsis)"
                          : "Farthest point (aphelion)"}
                      </dt>
                      <dd className="mt-0.5 font-medium text-sidebar-foreground tabular-nums">
                        {detail.aphelionKm != null &&
                        Number.isFinite(detail.aphelionKm)
                          ? formatStudentLength(detail.aphelionKm)
                          : "—"}
                      </dd>
                    </div>
                  </dl>
                </SidebarStatsDataCollapsible>
              </div>
            ) : null}
          </section>
          {detail.kind !== "star" ? (
            <RelatedTopics
              learning={learning}
              canvasId={selectedBody.canvasId}
              onSelectTopic={onSelectTopic}
            />
          ) : null}
        </>
      ) : null}
      {!showTopic && !showObject ? (
        <section className="rounded-xl border border-sidebar-border bg-sidebar/40 px-3 py-3">
          <h2 className="font-heading text-base font-semibold text-sidebar-foreground">
            About these orbits
          </h2>
          <div className="mt-2">
            <OrbitsLessonText paragraphs={learning.overview} />
          </div>
        </section>
      ) : null}
      <SourcesSection
        citationIds={CONCEPT_SOURCES.orbits.citationIds}
        simplifications={CONCEPT_SOURCES.orbits.simplifications}
      />
    </div>
  )
}
