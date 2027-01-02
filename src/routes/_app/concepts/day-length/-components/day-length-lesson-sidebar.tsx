import { createPortal } from "react-dom"

import { SourcesSection } from "@/components/citations/sources-list"
import { CONCEPT_SOURCES } from "@/lib/citations/concept-sources"
import { CONCEPT_KEYWORD_SOURCES } from "@/lib/citations/glossary-sources"
import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { KeywordPopoverBody } from "@/components/reading/keyword-popover"
import { ReadingKeyword } from "@/components/reading/reading-keyword"
import { ReadingNumberButton } from "@/components/reading/reading-number-button"
import { glossaryDiagram } from "@/lib/lessons/glossary-diagrams"
import { DiskArtNote } from "@/components/solar-system/disk-art-note"
import {
  dayLengthKindLabel,
  formatRotationPeriodWords,
  type DayLengthBody,
} from "@/lib/solar-system/day-length/day-length-model"
import {
  dayLengthLesson,
  type DayLengthLessonPiece,
} from "@/lib/solar-system/day-length/day-length-lesson"
import { fromAboveDiskArtNote } from "@/lib/solar-system/disk-art-notes"

const POPOVER_CLASS =
  "border border-sidebar-border bg-sidebar/95 text-sidebar-foreground backdrop-blur-sm"

const SOLAR_DAY_GLOSSARY =
  "The time from noon to the next noon. Clocks split Earth's solar day into 24 hours. One spin compared with the stars is a little shorter, because Earth also moves along its path around the Sun."

function LessonPiece({ piece }: { piece: DayLengthLessonPiece }) {
  if (piece.kind === "text") return <>{piece.text}</>
  if (piece.kind === "keyword") {
    return (
      <ReadingKeyword
        variant="inline"
        popoverContent={
          <KeywordPopoverBody
            definition={SOLAR_DAY_GLOSSARY}
            diagram={glossaryDiagram("solar day")}
            sourceId={CONCEPT_KEYWORD_SOURCES["solar day"]}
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
  const measure = formatRotationPeriodWords(piece.hours)
  return (
    <ReadingNumberButton spoken={measure.spoken}>
      {measure.display}
    </ReadingNumberButton>
  )
}

export function DayLengthLessonSidebar({
  body,
  onGrid,
}: {
  body: DayLengthBody | null
  onGrid: boolean
}) {
  const { leftSidebarContentMount } = useAppHeaderSlots()
  if (!leftSidebarContentMount) return null

  const lesson = body ? dayLengthLesson(body) : null

  return createPortal(
    <div className="flex flex-col gap-3 px-1">
      {body && lesson ? (
        <>
          <div>
            <h2 className="font-heading text-lg text-sidebar-foreground">
              {body.name}
            </h2>
            <p className="text-xs text-sidebar-foreground/70">
              {dayLengthKindLabel(body)}
            </p>
            <DiskArtNote
              note={fromAboveDiskArtNote(
                body.name,
                body.kind === "dwarf"
                  ? "dwarf"
                  : body.kind === "moon"
                    ? "moon"
                    : "planet",
                { rings: false }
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
          {!onGrid ? (
            <p className="text-sm leading-snug text-sidebar-foreground/85">
              This world is hidden. Turn on its type under Tools to show it with
              the others.
            </p>
          ) : null}
          <p className="text-sm leading-snug text-sidebar-foreground/70">
            {lesson.screen}
          </p>
        </>
      ) : (
        <p className="text-sm leading-snug text-sidebar-foreground/85">
          No worlds with a measured spin are in this data.
        </p>
      )}
      <SourcesSection
        citationIds={CONCEPT_SOURCES["day-length"].citationIds}
        simplifications={CONCEPT_SOURCES["day-length"].simplifications}
      />
    </div>,
    leftSidebarContentMount
  )
}
