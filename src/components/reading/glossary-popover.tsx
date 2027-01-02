import { KeywordPopoverBody } from "@/components/reading/keyword-popover"
import { LESSON_GLOSSARY_SOURCES } from "@/lib/citations/glossary-sources"
import {
  LESSON_GLOSSARY,
  type LessonGlossaryWord,
} from "@/lib/lessons/glossary"
import { glossaryDiagram } from "@/lib/lessons/glossary-diagrams"

export function GlossaryPopoverBody({ word }: { word: LessonGlossaryWord }) {
  return (
    <KeywordPopoverBody
      definition={LESSON_GLOSSARY[word]}
      diagram={glossaryDiagram(word)}
      sourceId={LESSON_GLOSSARY_SOURCES[word]}
    />
  )
}
