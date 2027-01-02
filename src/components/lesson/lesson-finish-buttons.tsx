import { Link } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import {
  homeButtonLabel,
  nextLessonButtonLabel,
  sandboxButtonLabel,
  type LessonFinishLinks,
} from "@/lib/lessons/sequence"
import { LESSON_DEFAULT_LINK_SEARCH } from "@/lib/lessons/url-search"
import { MOON_PHASES_LESSON_DEFAULT_LINK_SEARCH } from "@/routes/_app/lessons/moon-phases/-url-search"
import { SEASONS_LESSON_DEFAULT_LINK_SEARCH } from "@/routes/_app/lessons/seasons/-url-search"
import { DAY_LENGTH_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/concepts/day-length/-url-search"
import { MOON_PHASES_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/concepts/moon-phases/-url-search"
import { SEASONS_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/concepts/seasons/-url-search"
import { TILT_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/concepts/tilt/-url-search"

const FINISH_BUTTON_CLASS =
  "h-auto min-h-9 min-w-[9.5rem] flex-1 whitespace-normal px-3 py-2"

function nextLessonSearch(to: LessonFinishLinks["nextLessonTo"]) {
  if (to === "/lessons/seasons") return SEASONS_LESSON_DEFAULT_LINK_SEARCH
  if (to === "/lessons/moon-phases") {
    return MOON_PHASES_LESSON_DEFAULT_LINK_SEARCH
  }
  return LESSON_DEFAULT_LINK_SEARCH
}

function sandboxSearch(
  to: NonNullable<LessonFinishLinks["sandboxTo"]>,
  override?: LessonFinishLinks["sandboxSearch"]
) {
  if (override) return override
  if (to === "/concepts/day-length") return DAY_LENGTH_PAGE_DEFAULT_LINK_SEARCH
  if (to === "/concepts/tilt") return TILT_PAGE_DEFAULT_LINK_SEARCH
  if (to === "/concepts/seasons") return SEASONS_PAGE_DEFAULT_LINK_SEARCH
  return MOON_PHASES_PAGE_DEFAULT_LINK_SEARCH
}

export function LessonFinishButtons({
  finish,
  locked = false,
}: {
  finish: LessonFinishLinks
  locked?: boolean
}) {
  const sandboxTo = finish.sandboxTo
  const sandboxIsPrimary = finish.nextLessonTo == null && finish.homeTo == null
  const sandboxLabel = sandboxButtonLabel(finish.topic)
  const nextLessonLabel = finish.nextTopic
    ? nextLessonButtonLabel(finish.nextTopic)
    : null
  const homeLabel = finish.homeTo ? homeButtonLabel() : null
  const sandboxButtonClass = sandboxIsPrimary
    ? FINISH_BUTTON_CLASS
    : `${FINISH_BUTTON_CLASS} border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white`

  return (
    <>
      {sandboxTo == null ? null : locked ? (
        <Button
          type="button"
          variant={sandboxIsPrimary ? "default" : "outline"}
          className={sandboxButtonClass}
          disabled
        >
          {sandboxLabel}
        </Button>
      ) : (
        <Button
          asChild
          variant={sandboxIsPrimary ? "default" : "outline"}
          className={sandboxButtonClass}
        >
          <Link
            to={sandboxTo}
            search={sandboxSearch(sandboxTo, finish.sandboxSearch)}
            className="cursor-pointer"
          >
            {sandboxLabel}
          </Link>
        </Button>
      )}
      {finish.nextLessonTo && nextLessonLabel ? (
        locked ? (
          <Button type="button" className={FINISH_BUTTON_CLASS} disabled>
            {nextLessonLabel}
          </Button>
        ) : (
          <Button asChild className={FINISH_BUTTON_CLASS}>
            <Link
              to={finish.nextLessonTo}
              search={nextLessonSearch(finish.nextLessonTo)}
              className="cursor-pointer"
            >
              {nextLessonLabel}
            </Link>
          </Button>
        )
      ) : null}
      {finish.homeTo && homeLabel ? (
        locked ? (
          <Button type="button" className={FINISH_BUTTON_CLASS} disabled>
            {homeLabel}
          </Button>
        ) : (
          <Button asChild className={FINISH_BUTTON_CLASS}>
            <Link to={finish.homeTo} className="cursor-pointer">
              {homeLabel}
            </Link>
          </Button>
        )
      ) : null}
    </>
  )
}
