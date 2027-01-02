import { createPortal } from "react-dom"

import { SourcesSection } from "@/components/citations/sources-list"
import { CONCEPT_SOURCES } from "@/lib/citations/concept-sources"
import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { KeywordPopoverBody } from "@/components/reading/keyword-popover"
import { ReadingKeyword } from "@/components/reading/reading-keyword"
import { DiskArtNote } from "@/components/solar-system/disk-art-note"
import { glossaryDiagram } from "@/lib/lessons/glossary-diagrams"
import { sideDiskArtNote } from "@/lib/solar-system/disk-art-notes"
import {
  shownTiltDeg,
  tiltKindLabel,
  type TiltBody,
  type TiltOverrides,
} from "@/lib/solar-system/tilt/tilt-model"
import {
  tiltLesson,
  type TiltLessonPiece,
  type TiltLessonView,
} from "@/lib/solar-system/tilt/tilt-lesson"

const POPOVER_CLASS =
  "border border-sidebar-border bg-sidebar/95 text-sidebar-foreground backdrop-blur-sm"

const AXIAL_TILT_GLOSSARY =
  "The angle between a world's spin axis and straight up from its orbit. Zero means the axis stands straight up. Earth is tilted about 23.4 degrees, and that tilt is why the seasons swap."

function LessonPiece({ piece }: { piece: TiltLessonPiece }) {
  if (piece.kind === "text") return <>{piece.text}</>
  return (
    <ReadingKeyword
      variant="inline"
      popoverContent={
        <KeywordPopoverBody
          definition={AXIAL_TILT_GLOSSARY}
          diagram={glossaryDiagram("axial tilt")}
          sourceId="nasa-earth-facts"
        />
      }
      popoverContentProps={{
        side: "bottom",
        align: "start",
        className: POPOVER_CLASS,
      }}
    >
      {piece.word}
    </ReadingKeyword>
  )
}

export function TiltLessonSidebar({
  body,
  overrides,
  view,
}: {
  body: TiltBody | null
  overrides: TiltOverrides
  view: TiltLessonView
}) {
  const { leftSidebarContentMount } = useAppHeaderSlots()
  if (!leftSidebarContentMount || !body) return null

  const custom = overrides[body.catalogId] != null
  const lesson = tiltLesson({
    name: body.name,
    kind: body.kind,
    catalogId: body.catalogId,
    shownTiltDeg: shownTiltDeg(body.obliquityDeg, overrides[body.catalogId]),
    realTiltDeg: body.obliquityDeg,
    custom,
    view,
  })

  return createPortal(
    <div className="flex flex-col gap-3 px-1">
      <div>
        <h2 className="font-heading text-lg text-sidebar-foreground">
          {body.name}
        </h2>
        <p className="text-xs text-sidebar-foreground/70">
          {tiltKindLabel(body)}
          {custom ? " · made-up tilt" : ""}
        </p>
        <DiskArtNote
          note={sideDiskArtNote(
            body.name,
            body.kind === "dwarf"
              ? "dwarf"
              : body.kind === "moon"
                ? "moon"
                : "planet"
          )}
          className="mt-2"
        />
      </div>
      <div className="space-y-2">
        {lesson.paragraphs.map((paragraph, index) => (
          <p
            key={index}
            className="text-sm leading-snug text-sidebar-foreground/85"
          >
            {paragraph.map((piece, pieceIndex) => (
              <LessonPiece key={pieceIndex} piece={piece} />
            ))}
          </p>
        ))}
      </div>
      <p className="text-sm leading-snug text-sidebar-foreground/70">
        {lesson.screen}
      </p>
      <SourcesSection
        citationIds={CONCEPT_SOURCES.tilt.citationIds}
        simplifications={CONCEPT_SOURCES.tilt.simplifications}
      />
    </div>,
    leftSidebarContentMount
  )
}
