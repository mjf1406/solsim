import { useLayoutEffect, useState } from "react"
import {
  createFileRoute,
  redirect,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import { PageExportHeaderButton } from "@/components/export/page-export-button"
import { DayNightFigure } from "@/components/lesson/day-night-figure"
import { LessonDiagram } from "@/components/lesson/lesson-diagram"
import { LessonPage } from "@/components/lesson/lesson-page"
import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { dayAndNightLessonExportTarget } from "@/lib/export/page-export-target"
import { DAY_AND_NIGHT_STEPS } from "@/lib/lessons/day-and-night-wizard"
import { pinIsNight, pinIsNoon } from "@/lib/lessons/day-night-pin"
import { lessonFinishLinks } from "@/lib/lessons/sequence"
import { lessonStepFromSearch } from "@/lib/lessons/url-search"
import {
  parseDayAndNightLessonRouteSearch,
  type DayAndNightLessonRouteSearch,
} from "./-url-search"

export const Route = createFileRoute("/_app/lessons/day-and-night/")({
  validateSearch: (
    search: Record<string, unknown>
  ): DayAndNightLessonRouteSearch => parseDayAndNightLessonRouteSearch(search),
  beforeLoad: ({ location }) => {
    const params = new URLSearchParams(location.searchStr)
    if (!params.has("step")) return
    const parsed = parseDayAndNightLessonRouteSearch({
      step: params.get("step"),
    })
    if (parsed.step != null) return
    throw redirect({ to: "/lessons/day-and-night", search: {} })
  },
  errorComponent: DayAndNightLessonRouteError,
  component: DayAndNightLessonPage,
})

function DayAndNightLessonRouteError({ error }: ErrorComponentProps) {
  const message =
    error instanceof Error ? error.message : "Something went wrong."
  return (
    <div className="p-6">
      <h1 className="font-heading text-2xl">Day and Night</h1>
      <p className="mt-4 text-sm text-destructive" role="alert">
        {message}
      </p>
    </div>
  )
}

function DayAndNightLessonPage() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const { setHideAppSidebars } = useAppHeaderSlots()
  const step = lessonStepFromSearch(search)
  const [rotationDeg, setRotationDeg] = useState(0)

  useLayoutEffect(() => {
    setHideAppSidebars(true)
    return () => setHideAppSidebars(false)
  }, [setHideAppSidebars])

  useLayoutEffect(() => {
    if (step <= 7) setRotationDeg(0)
    if (step === 9) setRotationDeg(0)
    if (step === 16 || step === 17) setRotationDeg(130)
  }, [step])

  const current = DAY_AND_NIGHT_STEPS.find((item) => item.id === step)
  const exportTarget = dayAndNightLessonExportTarget(
    current?.screen ?? "sun-earth"
  )

  return (
    <div className="flex h-[calc(100svh-var(--app-header-h))] w-full flex-col">
      {exportTarget ? <PageExportHeaderButton target={exportTarget} /> : null}
      <LessonPage
        title="Day and Night lesson"
        steps={DAY_AND_NIGHT_STEPS}
        search={search}
        navigateSearch={(next) => {
          void navigate({ replace: true, search: next })
        }}
        finish={lessonFinishLinks("/lessons/day-and-night")}
        visual={({ step: lessonStep, progress }) => {
          const screen = lessonStep.screen
          if (screen === "sunrise-yard") {
            return (
              <LessonDiagram
                src="/assets/diagrams/sunrise-yard.svg"
                title="Sunrise in the east"
              />
            )
          }
          if (screen === "sunset-yard") {
            return (
              <LessonDiagram
                src="/assets/diagrams/sunset-yard.svg"
                title="Sunset in the west"
              />
            )
          }
          if (screen === "pole-pair" || screen === "day-pair") {
            return (
              <DayNightFigure
                rotationDeg={rotationDeg}
                spinning
                pair
                showPin={screen === "day-pair"}
              />
            )
          }
          const showPin =
            screen === "pin-day" ||
            screen === "spin-teach" ||
            screen === "spin-night" ||
            screen === "noon-teach" ||
            screen === "noon-drag"
          return (
            <DayNightFigure
              rotationDeg={rotationDeg}
              showPin={showPin}
              spinning={screen === "spin-teach"}
              draggable={lessonStep.task.type === "reach" && !progress.taskDone}
              showNightClick={
                lessonStep.task.type === "click" &&
                lessonStep.task.target === "night" &&
                !progress.taskDone
              }
              showHemisphereClick={
                lessonStep.task.type === "click" &&
                lessonStep.task.target === "north" &&
                !progress.taskDone
              }
              onRotation={(next) => {
                setRotationDeg(next)
                if (lessonStep.task.type !== "reach" || progress.taskDone) {
                  return
                }
                if (lessonStep.task.target === "night" && pinIsNight(next)) {
                  setRotationDeg(130)
                  progress.markDone()
                }
                if (lessonStep.task.target === "noon" && pinIsNoon(next)) {
                  setRotationDeg(0)
                  progress.markDone()
                }
              }}
              onNightClick={() => progress.markFound("night")}
              onHemisphereClick={(hemisphere) => {
                if (hemisphere === "north") {
                  progress.markFound("north")
                  return
                }
                progress.markWrong()
              }}
              onWrongClick={() => progress.markWrong()}
            />
          )
        }}
      />
    </div>
  )
}
