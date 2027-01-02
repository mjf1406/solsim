import { useLayoutEffect, useState } from "react"
import {
  createFileRoute,
  redirect,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import { PageExportHeaderButton } from "@/components/export/page-export-button"
import { LessonDiagram } from "@/components/lesson/lesson-diagram"
import { LessonPage } from "@/components/lesson/lesson-page"
import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { eclipsesLessonExportTarget } from "@/lib/export/page-export-target"
import { ECLIPSES_STEPS } from "@/lib/lessons/eclipses-wizard"
import { nearMoonAlign, snapMoonDay } from "@/lib/lessons/moon-snap"
import { lessonFinishLinks } from "@/lib/lessons/sequence"
import { lessonStepFromSearch } from "@/lib/lessons/url-search"
import { moonPhaseFromDay } from "@/lib/solar-system/moon/moon-phase-model"
import { MoonPhasesCanvas } from "../../concepts/moon-phases/-components/moon-phases-canvas"
import {
  parseEclipsesLessonRouteSearch,
  type EclipsesLessonRouteSearch,
} from "./-url-search"

export const Route = createFileRoute("/_app/lessons/eclipses/")({
  validateSearch: (
    search: Record<string, unknown>
  ): EclipsesLessonRouteSearch => parseEclipsesLessonRouteSearch(search),
  beforeLoad: ({ location }) => {
    const params = new URLSearchParams(location.searchStr)
    if (!params.has("step")) return
    const parsed = parseEclipsesLessonRouteSearch({
      step: params.get("step"),
    })
    if (parsed.step != null) return
    throw redirect({ to: "/lessons/eclipses", search: {} })
  },
  errorComponent: EclipsesLessonRouteError,
  component: EclipsesLessonPage,
})

function EclipsesLessonRouteError({ error }: ErrorComponentProps) {
  const message =
    error instanceof Error ? error.message : "Something went wrong."
  return (
    <div className="p-6">
      <h1 className="font-heading text-2xl">Eclipses</h1>
      <p className="mt-4 text-sm text-destructive" role="alert">
        {message}
      </p>
    </div>
  )
}

function EclipsesLessonPage() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const { setHideAppSidebars } = useAppHeaderSlots()
  const step = lessonStepFromSearch(search)
  const [day, setDay] = useState(7.5)

  useLayoutEffect(() => {
    setHideAppSidebars(true)
    return () => setHideAppSidebars(false)
  }, [setHideAppSidebars])

  useLayoutEffect(() => {
    if (step === 1) setDay(11.25)
    if (step === 4 || step === 5) setDay(7.5)
    if (step === 10) setDay(7.5)
    if (step === 6 || step === 7) setDay(0)
    if (step === 11 || step === 12) setDay(15)
  }, [step])

  const current = ECLIPSES_STEPS.find((item) => item.id === step)
  const exportTarget = eclipsesLessonExportTarget(
    current?.screen ?? "moon-space"
  )

  return (
    <div className="flex h-[calc(100svh-var(--app-header-h))] w-full flex-col">
      {exportTarget ? <PageExportHeaderButton target={exportTarget} /> : null}
      <LessonPage
        title="Eclipses lesson"
        steps={ECLIPSES_STEPS}
        search={search}
        navigateSearch={(next) => {
          void navigate({ replace: true, search: next })
        }}
        finish={lessonFinishLinks("/lessons/eclipses")}
        visual={({ step: lessonStep, progress, bottomInset }) => {
          const screen = lessonStep.screen
          if (screen === "earth-and-moon-shadows") {
            return (
              <LessonDiagram
                src="/assets/diagrams/earth-and-moon-shadows.svg"
                title="Earth and Moon shadows"
              />
            )
          }
          if (screen === "solar-eclipse-geometry") {
            return (
              <LessonDiagram
                src="/assets/diagrams/solar-eclipse-geometry.svg"
                title="Solar eclipse geometry"
              />
            )
          }
          if (screen === "solar-eclipse-sky") {
            return (
              <LessonDiagram
                src="/assets/diagrams/solar-eclipse-sky.svg"
                title="Total solar eclipse"
              />
            )
          }
          if (screen === "lunar-eclipse-geometry") {
            return (
              <LessonDiagram
                src="/assets/diagrams/lunar-eclipse-geometry.svg"
                title="Lunar eclipse geometry"
              />
            )
          }
          if (screen === "moon-orbit-tilt") {
            return (
              <LessonDiagram
                src="/assets/diagrams/moon-orbit-tilt.svg"
                title="The Moon's path is tilted"
              />
            )
          }
          if (screen === "both-geometry") {
            return (
              <div className="grid h-full min-h-0 grid-rows-2 gap-3 p-3 md:grid-cols-2 md:grid-rows-1">
                <LessonDiagram
                  src="/assets/diagrams/solar-eclipse-geometry.svg"
                  title="Solar eclipse geometry"
                />
                <LessonDiagram
                  src="/assets/diagrams/lunar-eclipse-geometry.svg"
                  title="Lunar eclipse geometry"
                />
              </div>
            )
          }
          if (screen === "moon-space") {
            return (
              <MoonPhasesCanvas
                view="space"
                day={day}
                fillParent
                bottomInset={bottomInset}
                showEarthView={false}
                showWaxingWaning={false}
                showOrbitLabels={false}
                caption="Look at the Sun, Earth, and Moon."
              />
            )
          }
          const aligned =
            screen === "moon-orbit-new" || screen === "moon-orbit-full"
          return (
            <MoonPhasesCanvas
              view="orbit"
              day={day}
              fillParent
              bottomInset={bottomInset}
              allowSeek={lessonStep.task.type === "reach" && !progress.taskDone}
              showEarthView
              showPhaseName={progress.taskDone}
              showLitPercent={false}
              showWaxingWaning={false}
              showOrbitLabels
              showSunEarthLine={aligned && progress.taskDone}
              caption={
                progress.taskDone
                  ? moonPhaseFromDay(day).name
                  : "Drag the Moon."
              }
              onDayChange={(next) => {
                setDay(next)
                if (lessonStep.task.type !== "reach" || progress.taskDone) {
                  return
                }
                if (
                  lessonStep.task.target === "new" &&
                  nearMoonAlign(next, "new")
                ) {
                  setDay(snapMoonDay(next, "new"))
                  progress.markDone()
                }
                if (
                  lessonStep.task.target === "full" &&
                  nearMoonAlign(next, "full")
                ) {
                  setDay(snapMoonDay(next, "full"))
                  progress.markDone()
                }
              }}
            />
          )
        }}
      />
    </div>
  )
}
