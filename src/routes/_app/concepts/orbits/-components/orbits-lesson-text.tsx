import { KeywordPopoverBody } from "@/components/reading/keyword-popover"
import { ReadingKeyword } from "@/components/reading/reading-keyword"
import { ReadingNumberButton } from "@/components/reading/reading-number-button"
import { EducationDiagramFigure } from "@/components/solar-system/body-diameter-stats-section"
import { glossaryDiagram } from "@/lib/lessons/glossary-diagrams"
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
  orbit: "The path one body follows around another.",
  perihelion: "The closest point in an orbit around the Sun.",
  Perihelion: "The closest point in an orbit around the Sun.",
  aphelion: "The farthest point in an orbit around the Sun.",
  Aphelion: "The farthest point in an orbit around the Sun.",
  periapsis:
    "The closest point in an orbit around a planet, dwarf planet, or other body that is not the Sun.",
  apoapsis:
    "The farthest point in an orbit around a planet, dwarf planet, or other body that is not the Sun.",
}

const APSIS_DIAGRAM: Partial<
  Record<OrbitsLessonKeyword, { src: string; alt: string; caption: string }>
> = {
  perihelion: {
    src: "/assets/education/perihelion.svg",
    alt: "Diagram of an orbit around the Sun marking perihelion as the closest point",
    caption:
      "Visual explanation of perihelion as the closest point in an orbit around the Sun.",
  },
  Perihelion: {
    src: "/assets/education/perihelion.svg",
    alt: "Diagram of an orbit around the Sun marking perihelion as the closest point",
    caption:
      "Visual explanation of perihelion as the closest point in an orbit around the Sun.",
  },
  aphelion: {
    src: "/assets/education/aphelion.svg",
    alt: "Diagram of an orbit around the Sun marking aphelion as the farthest point",
    caption:
      "Visual explanation of aphelion as the farthest point in an orbit around the Sun.",
  },
  Aphelion: {
    src: "/assets/education/aphelion.svg",
    alt: "Diagram of an orbit around the Sun marking aphelion as the farthest point",
    caption:
      "Visual explanation of aphelion as the farthest point in an orbit around the Sun.",
  },
  periapsis: {
    src: "/assets/education/periapsis.svg",
    alt: "Diagram of an orbit around a planet marking periapsis as the closest point",
    caption:
      "Visual explanation of periapsis as the closest point in an orbit around a body that is not the Sun.",
  },
  apoapsis: {
    src: "/assets/education/apoapsis.svg",
    alt: "Diagram of an orbit around a planet marking apoapsis as the farthest point",
    caption:
      "Visual explanation of apoapsis as the farthest point in an orbit around a body that is not the Sun.",
  },
}

function KeywordPopover({ word }: { word: OrbitsLessonKeyword }) {
  const diagram = APSIS_DIAGRAM[word]
  if (diagram) {
    return (
      <div className="max-w-xs">
        <EducationDiagramFigure
          src={diagram.src}
          alt={diagram.alt}
          caption={diagram.caption}
        />
        <p className="text-sm leading-snug">{GLOSSARY[word]}</p>
      </div>
    )
  }
  return (
    <KeywordPopoverBody
      definition={GLOSSARY[word]}
      diagram={glossaryDiagram(word)}
    />
  )
}

function LessonPiece({ piece }: { piece: OrbitsLessonPiece }) {
  const { unitSystem, setUnitSystem } = useReadingUnitSystem()

  if (piece.kind === "text") return <>{piece.text}</>
  if (piece.kind === "keyword") {
    return (
      <ReadingKeyword
        variant="inline"
        popoverContent={<KeywordPopover word={piece.word} />}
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
