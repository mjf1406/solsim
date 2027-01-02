import { useLayoutEffect, useMemo, useState } from "react"
import {
  createFileRoute,
  redirect,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import { PageExportHeaderButton } from "@/components/export/page-export-button"
import {
  AxialTiltCompare,
  AxialTiltEarthFigure,
  AxialTiltSunSides,
} from "@/components/lesson/axial-tilt-figure"
import { LessonDiagram } from "@/components/lesson/lesson-diagram"
import { LessonPage } from "@/components/lesson/lesson-page"
import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { axialTiltLessonExportTarget } from "@/lib/export/page-export-target"
import {
  AXIAL_TILT_REACH_DEG,
  AXIAL_TILT_REACH_SLACK_DEG,
  AXIAL_TILT_STEPS,
} from "@/lib/lessons/axial-tilt-wizard"
import { lessonFinishLinks } from "@/lib/lessons/sequence"
import { lessonStepFromSearch } from "@/lib/lessons/url-search"
import { EARTH_REFERENCE_TILT_DEG } from "@/lib/solar-system/tilt/focus-sun-beams"
import {
  collectTiltBodies,
  resolveTiltBodyId,
} from "@/lib/solar-system/tilt/tilt-model"
import { fetchSolarSystemJson } from "../../concepts/size/-data"
import {
  parseAxialTiltLessonRouteSearch,
  type AxialTiltLessonRouteSearch,
} from "./-url-search"

export const Route = createFileRoute("/_app/lessons/axial-tilt/")({
  validateSearch: (
    search: Record<string, unknown>
  ): AxialTiltLessonRouteSearch => parseAxialTiltLessonRouteSearch(search),
  beforeLoad: ({ location }) => {
    const params = new URLSearchParams(location.searchStr)
    if (!params.has("step")) return
    const parsed = parseAxialTiltLessonRouteSearch({
      step: params.get("step"),
    })
    if (parsed.step != null) return
    throw redirect({ to: "/lessons/axial-tilt", search: {} })
  },
  loader: async () => {
    const json = await fetchSolarSystemJson()
    return { bodies: collectTiltBodies(json) }
  },
  errorComponent: AxialTiltLessonRouteError,
  component: AxialTiltLessonPage,
})

function AxialTiltLessonRouteError({ error }: ErrorComponentProps) {
  const message =
    error instanceof Error ? error.message : "Something went wrong."
  return (
    <div className="p-6">
      <h1 className="font-heading text-2xl">Axial Tilt</h1>
      <p className="mt-4 text-sm text-destructive" role="alert">
        {message}
      </p>
    </div>
  )
}

function AxialTiltLessonPage() {
  const { bodies } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const { setHideAppSidebars } = useAppHeaderSlots()
  const step = lessonStepFromSearch(search)
  const earthId = resolveTiltBodyId(bodies, undefined)
  const earth = useMemo(
    () => bodies.find((body) => body.catalogId === earthId) ?? null,
    [bodies, earthId]
  )
  const [tiltDeg, setTiltDeg] = useState(0)
  const [rotationDeg] = useState(0)

  useLayoutEffect(() => {
    setHideAppSidebars(true)
    return () => setHideAppSidebars(false)
  }, [setHideAppSidebars])

  useLayoutEffect(() => {
    if (step <= 4) setTiltDeg(0)
    if (step === 5 || step === 6) setTiltDeg(EARTH_REFERENCE_TILT_DEG)
    if (step === 7 || step === 8) setTiltDeg(0)
    if (step >= 9) setTiltDeg(EARTH_REFERENCE_TILT_DEG)
  }, [step])

  const current = AXIAL_TILT_STEPS.find((item) => item.id === step)
  const exportTarget = axialTiltLessonExportTarget(
    current?.screen ?? "earth-upright"
  )

  return (
    <div className="flex h-[calc(100svh-var(--app-header-h))] w-full flex-col">
      {exportTarget ? <PageExportHeaderButton target={exportTarget} /> : null}
      <LessonPage
        title="Axial Tilt lesson"
        steps={AXIAL_TILT_STEPS}
        search={search}
        navigateSearch={(next) => {
          void navigate({ replace: true, search: next })
        }}
        finish={lessonFinishLinks("/lessons/axial-tilt")}
        visual={({ step: lessonStep, progress }) => {
          const screen = lessonStep.screen
          if (screen === "axis-north-star") {
            return (
              <LessonDiagram
                src="/assets/diagrams/axis-north-star.svg"
                title="The axis points toward the North Star"
              />
            )
          }
          if (!earth) return null
          if (screen === "earth-sun-sides") {
            return <AxialTiltSunSides body={earth} rotationDeg={rotationDeg} />
          }
          if (screen === "tilt-compare") {
            return (
              <AxialTiltCompare
                bodies={bodies}
                onPick={
                  lessonStep.task.type === "click" && !progress.taskDone
                    ? (catalogId) => {
                        if (catalogId === "799") {
                          progress.markFound("799")
                          return
                        }
                        progress.markWrong()
                      }
                    : undefined
                }
              />
            )
          }
          const showTiltValue =
            screen !== "earth-tilted" ||
            progress.taskDone ||
            lessonStep.id === 9
          return (
            <AxialTiltEarthFigure
              body={earth}
              tiltDeg={
                screen === "earth-tilted" || screen === "earth-dashed"
                  ? EARTH_REFERENCE_TILT_DEG
                  : tiltDeg
              }
              spinning={screen === "earth-spin"}
              rotationDeg={rotationDeg}
              showUpright={
                screen === "earth-dashed" ||
                screen === "earth-drag" ||
                screen === "earth-tilted"
              }
              showLabels={screen === "earth-tilted"}
              showTiltValue={showTiltValue}
              draggable={lessonStep.task.type === "reach"}
              clickNorth={
                lessonStep.task.type === "click" && !progress.taskDone
              }
              showNorthPole={
                lessonStep.task.type === "click" && progress.taskDone
              }
              onNorthPole={() => progress.markFound("north-pole")}
              onTilt={(next) => {
                setTiltDeg(next)
                if (lessonStep.task.type !== "reach" || progress.taskDone) {
                  return
                }
                if (
                  Math.abs(next - AXIAL_TILT_REACH_DEG) <=
                  AXIAL_TILT_REACH_SLACK_DEG
                ) {
                  setTiltDeg(AXIAL_TILT_REACH_DEG)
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
