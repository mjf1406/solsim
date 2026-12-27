import { lazy, Suspense, useEffect, useRef, useState } from "react"

import { useDarkTheme } from "@/hooks/use-dark-theme"
import {
  DISTANCE_FIT_ORBIT_PX_OPTIONS,
  pxPerKmForFitDistance,
} from "@/hooks/use-distance-scale"
import { catalogItemById } from "@/lib/export/catalog"
import { loadExportData } from "@/lib/export/load-data"
import { EXPORT_STAGE_HEIGHT, EXPORT_STAGE_WIDTH } from "@/lib/export/types"
import type { ExportData } from "@/lib/export/types"
import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"
import { sceneStateFromItem } from "@/routes/_web/teachers/diagrams/-scene-state"
import type { SceneState } from "@/routes/_web/teachers/diagrams/-scene-state"

const ExportScene = lazy(async () => {
  const module =
    await import("@/routes/_web/teachers/diagrams/-components/export-scene")
  return { default: module.ExportScene }
})

function pausedSceneState(state: SceneState): SceneState {
  if ("playing" in state) {
    return { ...state, playing: false }
  }
  return state
}

function previewSceneState(state: SceneState): SceneState {
  if (state.scene === "size") {
    return { ...state, layout: "size" }
  }
  if (state.scene === "distance") {
    const distanceFit = pxPerKmForFitDistance(
      1.523679 * KM_PER_AU,
      EXPORT_STAGE_WIDTH,
      DISTANCE_FIT_ORBIT_PX_OPTIONS
    )
    return {
      ...state,
      pxPerKmDistance: distanceFit,
      pxPerKmSize: distanceFit * 10,
    }
  }
  return state
}

export function useHomeExportData(): ExportData | null {
  const [data, setData] = useState<ExportData | null>(null)

  useEffect(() => {
    let cancelled = false
    void loadExportData().then((next) => {
      if (!cancelled) setData(next)
    })
    return () => {
      cancelled = true
    }
  }, [])

  return data
}

export function HomeDiagram({
  catalogId,
  data,
}: {
  catalogId: string
  data: ExportData | null
}) {
  const darkTheme = useDarkTheme()
  const frameRef = useRef<HTMLSpanElement>(null)
  const [frameWidth, setFrameWidth] = useState(0)
  const item = catalogItemById(catalogId)

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const update = () => setFrameWidth(frame.clientWidth)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(frame)
    return () => observer.disconnect()
  }, [])

  const fit = frameWidth > 0 ? frameWidth / EXPORT_STAGE_WIDTH : 0
  const state = item
    ? previewSceneState(pausedSceneState(sceneStateFromItem(item)))
    : null
  const previewState = state

  return (
    <span
      ref={frameRef}
      aria-hidden
      className="relative block aspect-video w-full overflow-hidden rounded-md bg-muted"
    >
      {item && data && previewState && fit > 0 ? (
        <span
          className="pointer-events-none absolute top-0 left-0 origin-top-left"
          style={{
            width: EXPORT_STAGE_WIDTH,
            height: EXPORT_STAGE_HEIGHT,
            transform: `scale(${fit})`,
          }}
        >
          <Suspense fallback={null}>
            <ExportScene
              item={item}
              data={data}
              state={previewState}
              transparentBackground={false}
              theme={darkTheme ? "dark" : "light"}
              interactive={false}
            />
          </Suspense>
        </span>
      ) : null}
    </span>
  )
}
