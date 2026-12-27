import { ReadingKeyword } from "@/components/reading/reading-keyword"
import { ReadingNumberButton } from "@/components/reading/reading-number-button"
import { useReadingUnitSystem } from "@/hooks/use-reading-unit-system"
import {
  formatStudentLength,
  formatStudentLengthImperial,
  spokenStudentLength,
} from "@/lib/solar-system/size/size-lesson"
import {
  formatEccentricity,
  lessonPeriod,
} from "@/lib/solar-system/systems/system-format"
import type {
  OrbitsLessonKeyword,
  OrbitsLessonPiece,
} from "@/lib/solar-system/orbits/orbits-lesson"

const POPOVER_CLASS =
  "border border-sidebar-border bg-sidebar/95 text-sidebar-foreground backdrop-blur-sm"

const GLOSSARY: Record<OrbitsLessonKeyword, string> = {
  eccentricity:
    "How stretched an orbit is. 0 is a perfect circle. A larger number means a longer oval.",
  "orbital period":
    "The time one full trip around the Sun takes. For a moon, it is the trip around its planet.",
}

function LessonPiece({ piece }: { piece: OrbitsLessonPiece }) {
  const { unitSystem, setUnitSystem } = useReadingUnitSystem()

  if (piece.kind === "text") return <>{piece.text}</>
  if (piece.kind === "keyword") {
    return (
      <ReadingKeyword
        variant="inline"
        popoverContent={
          <p className="max-w-xs text-sm leading-snug">
            {GLOSSARY[piece.word]}
          </p>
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
  if (piece.kind === "eccentricity") {
    const display = formatEccentricity(piece.value)
    return <ReadingNumberButton spoken={display}>{display}</ReadingNumberButton>
  }

  const measure = lessonPeriod(piece.seconds)
  return (
    <ReadingNumberButton spoken={measure.spoken}>
      {measure.display}
    </ReadingNumberButton>
  )
}

export function OrbitsLessonText({
  paragraphs,
}: {
  paragraphs: OrbitsLessonPiece[][]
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
