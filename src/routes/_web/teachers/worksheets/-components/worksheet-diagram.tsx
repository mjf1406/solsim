import { lazy, Suspense, useLayoutEffect, useRef, useState } from "react"

import {
  DISTANCE_FIT_ORBIT_PX_OPTIONS,
  pxPerKmForFitDistance,
} from "@/hooks/use-distance-scale"
import type { ExportData } from "@/lib/export/types"
import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"
import {
  MARS_APHELION_AU,
  NEPTUNE_APHELION_AU,
  pxPerKmForFitPolarRadius,
} from "@/lib/solar-system/orbits/orbits-scale"
import { findEarthSizeReference } from "@/routes/_app/concepts/size/-data"

import { worksheetCatalogItem, worksheetSceneState } from "../-scene"
import type { WorksheetFigure } from "../-types"
import type { SceneState } from "../../diagrams/-scene-state"

const ExportScene = lazy(async () => {
  const module = await import("../../diagrams/-components/export-scene")
  return { default: module.ExportScene }
})

const DEFAULT_FIGURE_HEIGHT_MM = 56

function fitWorksheetScene(
  state: SceneState,
  figure: WorksheetFigure,
  data: ExportData,
  box: { width: number; height: number }
): SceneState {
  if (state.scene === "size" && figure.patch?.sizeEarthPx) {
    const earth = findEarthSizeReference(data.sizeModel)
    if (earth && earth.diameterKm > 0) {
      return {
        ...state,
        pxPerKm: figure.patch.sizeEarthPx / earth.diameterKm,
      }
    }
  }
  if (state.scene === "distance" && box.width > 0) {
    const outerAu =
      figure.patch?.distanceFit === "outer" ? NEPTUNE_APHELION_AU : 1.523679
    const fit = pxPerKmForFitDistance(
      outerAu * KM_PER_AU,
      box.width,
      DISTANCE_FIT_ORBIT_PX_OPTIONS
    )
    return { ...state, pxPerKmSize: fit, pxPerKmDistance: fit }
  }
  if (state.scene === "orbits" && box.width > 0 && box.height > 0) {
    const outerAu =
      figure.patch?.orbitsFit === "inner"
        ? MARS_APHELION_AU
        : NEPTUNE_APHELION_AU
    const fit = pxPerKmForFitPolarRadius(
      outerAu * KM_PER_AU,
      Math.min(box.width, box.height)
    )
    return { ...state, pxPerKmSize: fit, pxPerKmDistance: fit }
  }
  return state
}

export function WorksheetDiagram({
  figure,
  data,
}: {
  figure: WorksheetFigure
  data: ExportData
}) {
  const frameRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ width: 0, height: 0 })
  const item = worksheetCatalogItem(figure)
  const state = fitWorksheetScene(
    worksheetSceneState(figure),
    figure,
    data,
    box
  )
  const heightMm = figure.heightMm ?? DEFAULT_FIGURE_HEIGHT_MM
  const stageWidth = Math.max(1, Math.round(box.width) || 640)

  useLayoutEffect(() => {
    const el = frameRef.current
    if (!el) return
    const update = () => {
      setBox({ width: el.clientWidth, height: el.clientHeight })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <figure className="worksheet-diagram m-0 min-w-0">
      <div
        ref={frameRef}
        className="relative w-full overflow-hidden border border-black bg-white"
        style={{ height: `${heightMm}mm` }}
      >
        <Suspense
          fallback={
            <div className="flex h-full items-center justify-center text-xs text-black">
              Loading diagram
            </div>
          }
        >
          <ExportScene
            item={item}
            data={data}
            state={state}
            width={stageWidth}
            transparentBackground={false}
            theme="light"
          />
        </Suspense>
      </div>
      {figure.caption ? (
        <figcaption className="mt-1 text-[10px] leading-snug text-black">
          {figure.caption}
        </figcaption>
      ) : null}
    </figure>
  )
}
