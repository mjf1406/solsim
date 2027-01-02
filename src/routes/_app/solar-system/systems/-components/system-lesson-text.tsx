import { KeywordPopoverBody } from "@/components/reading/keyword-popover"
import { ReadingKeyword } from "@/components/reading/reading-keyword"
import { ReadingNumberButton } from "@/components/reading/reading-number-button"
import { glossaryDiagram } from "@/lib/lessons/glossary-diagrams"
import { useReadingUnitSystem } from "@/hooks/use-reading-unit-system"
import {
  formatStudentLength,
  formatStudentLengthImperial,
  spokenStudentLength,
} from "@/lib/solar-system/size/size-lesson"
import {
  lessonPeriod,
  lessonSpeed,
} from "@/lib/solar-system/systems/system-format"
import type {
  SystemLessonKeyword,
  SystemLessonPiece,
} from "@/lib/solar-system/systems/system-topics"

const POPOVER_CLASS =
  "border border-sidebar-border bg-sidebar/95 text-sidebar-foreground backdrop-blur-sm"

const GLOSSARY: Record<SystemLessonKeyword, string> = {
  "natural satellite":
    "A moon. It orbits a planet or dwarf planet, and nobody built it.",
  "artificial satellite":
    "A machine people launched so it would orbit a planet, such as a space station.",
  eccentricity:
    "How stretched an orbit is. 0 is a perfect circle. A larger number means a longer oval.",
  "orbital period":
    "The time one full trip around the planet or dwarf planet takes.",
  resonance:
    "Orbits whose times fit a simple repeating ratio, such as 1 to 2. The moons keep meeting in a pattern.",
  "tidal locking":
    "When one spin takes the same time as one orbit, so the same face keeps pointing at its partner.",
  barycenter:
    "The balance point of two worlds. They both orbit that point, on opposite sides.",
  "shepherd moon":
    "A moon that orbits near a ring. Its gravity helps hold the ring's edge in place.",
  "orbital speed":
    "How fast a moon moves along its path. On a stretched oval, a moon speeds up on the close side and slows down on the far side.",
}

function LessonPiece({ piece }: { piece: SystemLessonPiece }) {
  const { unitSystem, setUnitSystem } = useReadingUnitSystem()

  if (piece.kind === "text") return <>{piece.text}</>
  if (piece.kind === "bold") return <strong>{piece.text}</strong>
  if (piece.kind === "link") {
    return (
      <a
        href={piece.href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-primary underline underline-offset-2"
      >
        {piece.text}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    )
  }
  if (piece.kind === "keyword") {
    return (
      <ReadingKeyword
        variant="inline"
        popoverContent={
          <KeywordPopoverBody
            definition={GLOSSARY[piece.word]}
            diagram={glossaryDiagram(piece.word)}
          />
        }
        popoverContentProps={{
          side: "bottom",
          align: "start",
          className: POPOVER_CLASS,
        }}
      >
        {piece.display}
      </ReadingKeyword>
    )
  }
  if (piece.kind === "length") {
    const display =
      unitSystem === "metric"
        ? formatStudentLength(piece.km)
        : formatStudentLengthImperial(piece.km)
    return (
      <ReadingNumberButton
        spoken={spokenStudentLength(piece.km, unitSystem)}
        system={unitSystem}
        onSystemChange={setUnitSystem}
      >
        {display}
      </ReadingNumberButton>
    )
  }

  const measure =
    piece.kind === "speed"
      ? lessonSpeed(piece.kmPerSec)
      : lessonPeriod(piece.seconds)
  return (
    <ReadingNumberButton spoken={measure.spoken}>
      {measure.display}
    </ReadingNumberButton>
  )
}

export function SystemLessonText({
  paragraphs,
}: {
  paragraphs: SystemLessonPiece[][]
}) {
  return (
    <div className="space-y-2">
      {paragraphs.map((paragraph, index) => (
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
  )
}
