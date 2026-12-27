import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react"

import { usePinchZoom, type PinchZoomCenter } from "@/hooks/use-pinch-zoom"
import { screenDeltaToLayoutCss } from "@/lib/pointer/canvas-client-xy"
import { BODY_CLASS_STYLE } from "@/lib/constants"
import {
  posesAtSimTime,
  type PoseSatellite,
} from "@/lib/solar-system/systems/barycenter-math"
import {
  kindIsVisible,
  satelliteIsShown,
} from "@/lib/solar-system/systems/satellite-filter"
import type { SatelliteDisplayFilter } from "@/lib/solar-system/systems/satellite-filter"
import {
  HOST_LOCAL_ID,
  satelliteLocalId,
  systemBodyId,
  type PlanetarySystemModel,
  type SystemSatelliteCategory,
} from "@/lib/solar-system/systems/system-model"
import { analyzeSystem } from "@/lib/solar-system/systems/system-science"
import {
  isTidallyLocked,
  stablePhaseRad,
} from "@/lib/solar-system/systems/system-time"
import type { OrbitPathModel } from "@/lib/solar-system/orbits/orbit-path-sample"
import { useExportStageAppearance } from "@/hooks/use-export-stage-appearance"
import { exportFigureStyle } from "@/lib/export/export-appearance"
import { BodyDisk } from "@/components/solar-system/body-disk"
import { fromAboveDiskArtNote } from "@/lib/solar-system/disk-art-notes"
import { gasGiantRingsForBody } from "@/lib/solar-system/gas-giant-rings"
import { diskSrcKeepsRoundClip } from "@/lib/solar-system/placeholders"
import { cn } from "@/lib/utils"

const ORBIT_STEPS = 72
const MAX_ORBIT_PX = 14_000
const FOLLOW_EASE = 0.22

const COMPARE_TINTS = ["#38bdf8", "#fb923c", "#a3e635", "#e879f9", "#facc15"]

export type CompareMode = "sideBySide" | "concentric"

export type SystemCanvasInstance = {
  model: PlanetarySystemModel
  originXKm: number
  originYKm: number
  tint: string | null
}

type DrawOrbit = {
  key: string
  bodyId: string
  points: string
  stroke: string
  width: number
  opacity: number
  dash?: string
}

type DrawBand = {
  key: string
  cx: number
  cy: number
  rInner: number | null
  rOuter: number
  label: string
  labelX: number
  labelY: number
  stroke: string
}

type DrawBody = {
  id: string
  name: string
  hostKind: "planet" | "dwarf" | null
  cx: number
  cy: number
  diameterPx: number
  spinRad: number
  src: string | null
  showMeridian: boolean
  lockX: number | null
  lockY: number | null
  showLabel: boolean
  tint: string | null
}

type DrawOrigin = {
  slug: string
  name: string
  cx: number
  cy: number
  labelOffsetY: number
  draggable: boolean
  showCrosshair: boolean
  wobbleR: number
}

type WorldKm = { xKm: number; yKm: number }

function drawDiameterPx(
  diameterKm: number | null,
  pxPerKmSize: number,
  minPx: number
): number {
  if (diameterKm == null) return minPx
  const raw = diameterKm * pxPerKmSize
  if (!Number.isFinite(raw) || raw < 1) return minPx
  return raw
}

function orbitStyle(
  category: SystemSatelliteCategory,
  tint: string | null,
  emphasized: boolean
): { stroke: string; width: number; opacity: number; dash?: string } {
  if (tint) {
    return {
      stroke: tint,
      width: emphasized ? 2 : 1.25,
      opacity: emphasized ? 0.95 : 0.7,
      dash: "6 5",
    }
  }
  if (category === "artificial") {
    return {
      stroke: "#67e8f9",
      width: emphasized ? 1.75 : 1,
      opacity: emphasized ? 0.95 : 0.65,
      dash: "2 4",
    }
  }
  const style = BODY_CLASS_STYLE["natural-satellite"]
  return {
    stroke: style.color,
    width: emphasized ? style.width + 0.6 : style.width,
    opacity: emphasized ? 0.9 : style.alpha,
    dash: style.dash.length > 0 ? style.dash.join(" ") : undefined,
  }
}

function mutuallyLockedPrimaryId(model: PlanetarySystemModel): string | null {
  const primaryId = model.barycenter.primaryMoonId
  if (!primaryId) return null
  const primary = model.satellites.find(
    (satellite) => satellite.id === primaryId
  )
  if (!primary?.tidalLocked) return null
  if (!isTidallyLocked(model.host.rotationPeriodH, primary.periodSec))
    return null
  return primary.id
}

function followedSatelliteId(
  model: PlanetarySystemModel,
  bodyId: string
): string | null {
  for (const satellite of model.satellites) {
    if (systemBodyId(model.slug, satelliteLocalId(satellite)) === bodyId) {
      return satellite.id
    }
  }
  return null
}

function poseSatellites(
  model: PlanetarySystemModel,
  filter: SatelliteDisplayFilter,
  exampleIds: ReadonlySet<string> | null,
  extraSatelliteId: string | null
) {
  const primaryId = model.barycenter.primaryMoonId
  const lockedId = mutuallyLockedPrimaryId(model)
  const directionById = new Map(
    analyzeSystem(model).moons.map((moon) => [moon.id, moon.direction])
  )
  const satellites: PoseSatellite[] = []
  for (const satellite of model.satellites) {
    const localId = satelliteLocalId(satellite)
    const shown = satelliteIsShown(
      filter,
      satellite.category,
      localId,
      exampleIds
    )
    const required =
      satellite.id === primaryId ||
      satellite.id === lockedId ||
      satellite.id === extraSatelliteId
    if (!shown && !required) continue
    satellites.push({
      id: satellite.id,
      semiMajorAxisKm: satellite.semiMajorAxisKm,
      eccentricity: satellite.eccentricity,
      argPeriRad: satellite.argPeriRad,
      periodSec: satellite.periodSec,
      rotationPeriodH: satellite.rotationPeriodH,
      tidalLocked: satellite.tidalLocked,
      phaseRad: stablePhaseRad(localId),
      retrograde: directionById.get(satellite.id) === "retrograde",
    })
  }
  return satellites
}

function worldOfBody(
  systems: readonly SystemCanvasInstance[],
  bodyId: string,
  simTimeSec: number,
  flags: {
    barycenterEnabled: boolean
    revolutionEnabled: boolean
    rotationEnabled: boolean
    orbitModel: OrbitPathModel
    filter: SatelliteDisplayFilter
    exampleIds: ReadonlySet<string> | null
  }
): WorldKm | null {
  for (const system of systems) {
    const poses = posesAtSimTime({
      hostRotationPeriodH: system.model.host.rotationPeriodH,
      barycenterOffsetKm: system.model.barycenter.offsetKm,
      primarySatelliteId: system.model.barycenter.primaryMoonId,
      barycenterEnabled: flags.barycenterEnabled,
      revolutionEnabled: flags.revolutionEnabled,
      rotationEnabled: flags.rotationEnabled,
      orbitModel: flags.orbitModel,
      simTimeSec,
      satellites: poseSatellites(
        system.model,
        flags.filter,
        flags.exampleIds,
        followedSatelliteId(system.model, bodyId)
      ),
    })
    const slug = system.model.slug
    if (bodyId === systemBodyId(slug, HOST_LOCAL_ID)) {
      return {
        xKm: system.originXKm + poses.hostXKm,
        yKm: system.originYKm + poses.hostYKm,
      }
    }
    for (const satellite of system.model.satellites) {
      if (bodyId !== systemBodyId(slug, satelliteLocalId(satellite))) continue
      const placed = poses.satellites.find((row) => row.id === satellite.id)
      if (!placed) return null
      return {
        xKm: system.originXKm + placed.xKm,
        yKm: system.originYKm + placed.yKm,
      }
    }
  }
  return null
}

export function PlanetarySystemCanvas({
  systems,
  filter,
  pxPerKmSize,
  pxPerKmDistance,
  orbitModel,
  barycenterEnabled,
  rotationEnabled,
  revolutionEnabled,
  paused,
  simSpeedSecondsPerWallSecond,
  simTimeSec: simTimeSecProp,
  selectedBodyId,
  highlightedBodyIds = [],
  exampleLocalIds = null,
  onBodySelect,
  centerOnBodyId,
  centerOnBodyToken,
  compareMode,
  onOriginChange,
  onPinchZoomStart,
  onPinchZoomTo,
  onPinchZoomEnd,
  embedded = false,
  transparentBackground = false,
}: {
  systems: readonly SystemCanvasInstance[]
  filter: SatelliteDisplayFilter
  pxPerKmSize: number
  pxPerKmDistance: number
  orbitModel: OrbitPathModel
  barycenterEnabled: boolean
  rotationEnabled: boolean
  revolutionEnabled: boolean
  paused: boolean
  simSpeedSecondsPerWallSecond: number
  /** When paused, freeze the figure at this simulated time. */
  simTimeSec?: number
  selectedBodyId: string | null
  /** Bodies and orbits to emphasize together. Empty during ordinary browsing. */
  highlightedBodyIds?: readonly string[]
  /** Moons drawn even when their group is hidden. Topic examples. */
  exampleLocalIds?: readonly string[] | null
  onBodySelect: (bodyId: string) => void
  centerOnBodyId: string | null
  centerOnBodyToken: number
  compareMode: CompareMode
  onOriginChange: (slug: string, origin: { xKm: number; yKm: number }) => void
  onPinchZoomStart?: () => void
  onPinchZoomTo?: (factor: number) => void
  onPinchZoomEnd?: () => void
  embedded?: boolean
  transparentBackground?: boolean
}) {
  const exampleIds = useMemo(() => {
    if (!exampleLocalIds || exampleLocalIds.length === 0) return null
    return new Set(exampleLocalIds)
  }, [exampleLocalIds])

  const wrapperRef = useRef<HTMLDivElement>(null)
  useExportStageAppearance(wrapperRef)
  const [viewport, setViewport] = useState({ w: 0, h: 0 })
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [simTimeSec, setSimTimeSec] = useState(simTimeSecProp ?? 0)
  const [followId, setFollowId] = useState<string | null>(null)
  const panDragRef = useRef<{
    kind: "pan" | "origin"
    slug?: string
    startX: number
    startY: number
    originX: number
    originY: number
  } | null>(null)
  const panRef = useRef(pan)
  const pxRef = useRef(pxPerKmDistance)
  const viewportRef = useRef(viewport)
  const gestureLiveRef = useRef(false)
  const zoomAnchorRef = useRef<{
    xKm: number
    yKm: number
    offsetX: number
    offsetY: number
  } | null>(null)
  const onPinchZoomStartRef = useRef(onPinchZoomStart)
  const onPinchZoomToRef = useRef(onPinchZoomTo)
  const onPinchZoomEndRef = useRef(onPinchZoomEnd)

  useLayoutEffect(() => {
    panRef.current = pan
  }, [pan])
  useLayoutEffect(() => {
    pxRef.current = pxPerKmDistance
  }, [pxPerKmDistance])
  useLayoutEffect(() => {
    viewportRef.current = viewport
  }, [viewport])
  useLayoutEffect(() => {
    onPinchZoomStartRef.current = onPinchZoomStart
    onPinchZoomToRef.current = onPinchZoomTo
    onPinchZoomEndRef.current = onPinchZoomEnd
  }, [onPinchZoomEnd, onPinchZoomStart, onPinchZoomTo])

  const setZoomAnchor = useCallback((center: PinchZoomCenter) => {
    const px = pxRef.current
    const view = viewportRef.current
    const panNow = panRef.current
    if (!(px > 0) || !(view.w > 0) || !(view.h > 0)) return
    zoomAnchorRef.current = {
      xKm: (center.offsetX - view.w / 2 - panNow.x) / px,
      yKm: (center.offsetY - view.h / 2 - panNow.y) / px,
      offsetX: center.offsetX,
      offsetY: center.offsetY,
    }
  }, [])

  useLayoutEffect(() => {
    const anchor = zoomAnchorRef.current
    const px = pxPerKmDistance
    const view = viewportRef.current
    if (!anchor || !(px > 0) || !(view.w > 0)) return
    const next = {
      x: anchor.offsetX - view.w / 2 - anchor.xKm * px,
      y: anchor.offsetY - view.h / 2 - anchor.yKm * px,
    }
    setPan((prev) => {
      if (
        Math.abs(prev.x - next.x) < 0.01 &&
        Math.abs(prev.y - next.y) < 0.01
      ) {
        return prev
      }
      return next
    })
    if (!gestureLiveRef.current) zoomAnchorRef.current = null
  }, [pxPerKmDistance])

  usePinchZoom(wrapperRef, {
    enabled: Boolean(onPinchZoomTo),
    wheelZoomCtrlKey: true,
    wheelZoomMetaKey: true,
    onGestureStart: (center) => {
      gestureLiveRef.current = true
      panDragRef.current = null
      setFollowId(null)
      setZoomAnchor(center)
      onPinchZoomStartRef.current?.()
    },
    onZoomTo: (factor, center) => {
      const anchor = zoomAnchorRef.current
      if (anchor) {
        zoomAnchorRef.current = {
          ...anchor,
          offsetX: center.offsetX,
          offsetY: center.offsetY,
        }
      }
      onPinchZoomToRef.current?.(factor)
    },
    onGestureEnd: () => {
      gestureLiveRef.current = false
      onPinchZoomEndRef.current?.()
      requestAnimationFrame(() => {
        if (!gestureLiveRef.current) zoomAnchorRef.current = null
      })
    },
  })

  useLayoutEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper) return
    const measure = () => {
      setViewport({ w: wrapper.clientWidth, h: wrapper.clientHeight })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(wrapper)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (centerOnBodyToken <= 0) return
    setFollowId(centerOnBodyId)
  }, [centerOnBodyId, centerOnBodyToken])

  useLayoutEffect(() => {
    if (paused && simTimeSecProp != null) setSimTimeSec(simTimeSecProp)
  }, [paused, simTimeSecProp])

  useEffect(() => {
    const moving = !paused && (rotationEnabled || revolutionEnabled)
    if (!moving) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      setSimTimeSec((time) => time + dt * simSpeedSecondsPerWallSecond)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [paused, revolutionEnabled, rotationEnabled, simSpeedSecondsPerWallSecond])

  useLayoutEffect(() => {
    if (!followId) return
    const world = worldOfBody(systems, followId, simTimeSec, {
      barycenterEnabled,
      revolutionEnabled,
      rotationEnabled,
      orbitModel,
      filter,
      exampleIds,
    })
    if (!world || !(pxPerKmDistance > 0)) return
    const targetX = -world.xKm * pxPerKmDistance
    const targetY = -world.yKm * pxPerKmDistance
    setPan((prev) => {
      const dx = targetX - prev.x
      const dy = targetY - prev.y
      if (Math.hypot(dx, dy) < 0.6) return prev
      return {
        x: prev.x + dx * FOLLOW_EASE,
        y: prev.y + dy * FOLLOW_EASE,
      }
    })
  }, [
    barycenterEnabled,
    exampleIds,
    filter,
    followId,
    orbitModel,
    pxPerKmDistance,
    revolutionEnabled,
    rotationEnabled,
    simTimeSec,
    systems,
  ])

  const toScreen = useCallback(
    (xKm: number, yKm: number) => {
      const cx = viewport.w / 2 + pan.x
      const cy = viewport.h / 2 + pan.y
      return {
        sx: cx + xKm * pxPerKmDistance,
        sy: cy + yKm * pxPerKmDistance,
      }
    },
    [pan.x, pan.y, pxPerKmDistance, viewport.h, viewport.w]
  )

  const orbits: DrawOrbit[] = []
  const bands: DrawBand[] = []
  const bodies: DrawBody[] = []
  const origins: DrawOrigin[] = []
  const highlightIds = new Set(highlightedBodyIds)
  const highlightActive = highlightIds.size > 0

  if (viewport.w > 16 && viewport.h > 16 && pxPerKmDistance > 0) {
    systems.forEach((system, systemIndex) => {
      const model = system.model
      const lockedPrimaryId = mutuallyLockedPrimaryId(model)
      const poses = posesAtSimTime({
        hostRotationPeriodH: model.host.rotationPeriodH,
        barycenterOffsetKm: model.barycenter.offsetKm,
        primarySatelliteId: model.barycenter.primaryMoonId,
        hostLockedToSatelliteId: lockedPrimaryId,
        barycenterEnabled,
        revolutionEnabled,
        rotationEnabled,
        orbitModel,
        simTimeSec,
        satellites: poseSatellites(model, filter, exampleIds, null),
      })

      const hostWorld = {
        xKm: system.originXKm + poses.hostXKm,
        yKm: system.originYKm + poses.hostYKm,
      }
      const hostScreen = toScreen(hostWorld.xKm, hostWorld.yKm)
      const originScreen = toScreen(system.originXKm, system.originYKm)
      const tint = system.tint

      origins.push({
        slug: model.slug,
        name: model.name,
        cx: originScreen.sx,
        cy: originScreen.sy,
        labelOffsetY: compareMode === "concentric" ? systemIndex * 18 : 0,
        draggable: compareMode === "sideBySide",
        showCrosshair: barycenterEnabled,
        wobbleR: poses.wobbleRadiusKm * pxPerKmDistance,
      })

      if (satelliteIsShown(filter, "host", HOST_LOCAL_ID, exampleIds)) {
        const hostId = systemBodyId(model.slug, HOST_LOCAL_ID)
        const diameterPx = drawDiameterPx(
          model.host.diameterKm,
          pxPerKmSize,
          10
        )
        bodies.push({
          id: hostId,
          name: model.name,
          hostKind: model.hostKind,
          cx: hostScreen.sx,
          cy: hostScreen.sy,
          diameterPx,
          spinRad: poses.hostSpinRad,
          src: model.diskSrc,
          showMeridian: true,
          lockX: null,
          lockY: null,
          showLabel: true,
          tint,
        })
      }

      for (const ring of model.rings) {
        const outer = ring.outerRadiusKm * pxPerKmDistance
        if (!(outer > 1) || outer > MAX_ORBIT_PX) continue
        const inner = ring.innerRadiusKm * pxPerKmDistance
        bands.push({
          key: `${model.slug}:ring:${ring.id}`,
          cx: hostScreen.sx,
          cy: hostScreen.sy,
          rInner: inner > 1 ? inner : null,
          rOuter: outer,
          label: ring.name,
          labelX: hostScreen.sx + outer,
          labelY: hostScreen.sy,
          stroke: "#fcd34d",
        })
      }

      if (kindIsVisible(filter, "orbitalBand")) {
        for (const band of model.bands) {
          const outer = band.outerRadiusKm * pxPerKmDistance
          if (!(outer > 1) || outer > MAX_ORBIT_PX) continue
          const inner =
            Math.abs(band.outerRadiusKm - band.innerRadiusKm) < 1
              ? null
              : band.innerRadiusKm * pxPerKmDistance
          bands.push({
            key: `${model.slug}:${band.id}`,
            cx: hostScreen.sx,
            cy: hostScreen.sy,
            rInner: inner,
            rOuter: outer,
            label: band.name,
            labelX: hostScreen.sx + outer,
            labelY: hostScreen.sy,
            stroke: tint ?? "#fbbf24",
          })
        }
      }

      for (const satellite of model.satellites) {
        const localId = satelliteLocalId(satellite)
        if (
          !satelliteIsShown(filter, satellite.category, localId, exampleIds)
        ) {
          continue
        }
        const placed = poses.satellites.find((row) => row.id === satellite.id)
        if (!placed) continue
        const bodyId = systemBodyId(model.slug, localId)
        const selected = bodyId === selectedBodyId
        const highlighted = highlightIds.has(bodyId)
        const style = orbitStyle(
          satellite.category,
          tint,
          selected || highlighted
        )
        const dimmed = highlightActive && !selected && !highlighted
        const radiusPx = satellite.semiMajorAxisKm * pxPerKmDistance
        if (radiusPx > 1 && radiusPx <= MAX_ORBIT_PX) {
          const samples = placed.orbit.samplePathKm(ORBIT_STEPS)
          const points = samples
            .map((point) => {
              const screen = toScreen(
                system.originXKm + poses.hostXKm + point.xKm,
                system.originYKm + poses.hostYKm + point.yKm
              )
              return `${screen.sx.toFixed(1)},${screen.sy.toFixed(1)}`
            })
            .join(" ")
          orbits.push({
            key: bodyId,
            bodyId,
            points,
            stroke: highlighted ? "#fbbf24" : style.stroke,
            width: highlighted ? style.width + 0.8 : style.width,
            opacity: dimmed ? style.opacity * 0.28 : style.opacity,
            dash: style.dash,
          })
        }

        const screen = toScreen(
          system.originXKm + placed.xKm,
          system.originYKm + placed.yKm
        )
        const minPx = satellite.category === "artificial" ? 10 : 6
        const diameterPx = drawDiameterPx(
          satellite.diameterKm,
          pxPerKmSize,
          minPx
        )
        let lockX: number | null = null
        let lockY: number | null = null
        if (satellite.tidalLocked) {
          const dx = hostScreen.sx - screen.sx
          const dy = hostScreen.sy - screen.sy
          const length = Math.hypot(dx, dy)
          if (length > 1) {
            const reach = diameterPx / 2 + 7
            lockX = screen.sx + (dx / length) * reach
            lockY = screen.sy + (dy / length) * reach
          }
        }
        bodies.push({
          id: bodyId,
          name: satellite.name,
          hostKind: null,
          cx: screen.sx,
          cy: screen.sy,
          diameterPx,
          spinRad: placed.spinRad,
          src: satellite.diskSrc,
          showMeridian: satellite.category !== "artificial",
          lockX,
          lockY,
          showLabel:
            selected ||
            highlighted ||
            satellite.category === "artificial" ||
            diameterPx >= 18,
          tint,
        })
      }

      if (lockedPrimaryId) {
        const hostBody = bodies.find(
          (body) => body.id === systemBodyId(model.slug, HOST_LOCAL_ID)
        )
        const moon = model.satellites.find(
          (satellite) => satellite.id === lockedPrimaryId
        )
        const moonBody = moon
          ? bodies.find(
              (body) =>
                body.id === systemBodyId(model.slug, satelliteLocalId(moon))
            )
          : undefined
        if (hostBody && moonBody) {
          const dx = moonBody.cx - hostBody.cx
          const dy = moonBody.cy - hostBody.cy
          const length = Math.hypot(dx, dy)
          if (length > 1) {
            const reach = hostBody.diameterPx / 2 + 7
            hostBody.lockX = hostBody.cx + (dx / length) * reach
            hostBody.lockY = hostBody.cy + (dy / length) * reach
          }
        }
      }
    })
  }

  bodies.sort((a, b) => b.diameterPx - a.diameterPx)

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || gestureLiveRef.current) return
    const target = event.target
    if (target instanceof Element) {
      const originEl = target.closest("[data-origin-slug]")
      const slug = originEl?.getAttribute("data-origin-slug")
      if (slug) {
        const system = systems.find((item) => item.model.slug === slug)
        if (system && compareMode === "sideBySide") {
          setFollowId(null)
          panDragRef.current = {
            kind: "origin",
            slug,
            startX: event.clientX,
            startY: event.clientY,
            originX: system.originXKm,
            originY: system.originYKm,
          }
          event.currentTarget.setPointerCapture(event.pointerId)
          return
        }
      }
      const bodyEl = target.closest("[data-body-id]")
      const bodyId = bodyEl?.getAttribute("data-body-id")
      if (bodyId) {
        onBodySelect(bodyId)
        return
      }
    }
    if (event.button !== 0) return
    setFollowId(null)
    panDragRef.current = {
      kind: "pan",
      startX: event.clientX,
      startY: event.clientY,
      originX: panRef.current.x,
      originY: panRef.current.y,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = panDragRef.current
    if (!drag) return
    const delta = screenDeltaToLayoutCss(
      event.currentTarget,
      event.clientX - drag.startX,
      event.clientY - drag.startY
    )
    if (drag.kind === "origin" && drag.slug) {
      const px = pxRef.current
      if (!(px > 0)) return
      onOriginChange(drag.slug, {
        xKm: drag.originX + delta.x / px,
        yKm: drag.originY + delta.y / px,
      })
      return
    }
    setPan({
      x: drag.originX + delta.x,
      y: drag.originY + delta.y,
    })
  }

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    panDragRef.current = null
    try {
      event.currentTarget.releasePointerCapture(event.pointerId)
    } catch {
      /* already released */
    }
  }

  useEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper) return
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) return
      event.preventDefault()
      setFollowId(null)
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1
      setPan((prev) => ({
        x: prev.x - event.deltaX * scale,
        y: prev.y - event.deltaY * scale,
      }))
    }
    wrapper.addEventListener("wheel", onWheel, { passive: false })
    return () => wrapper.removeEventListener("wheel", onWheel)
  }, [])

  return (
    <div
      ref={wrapperRef}
      className={cn(
        "touch-none overflow-hidden overflow-x-clip select-none",
        embedded
          ? "relative h-full w-full"
          : "fixed inset-x-0 top-(--app-header-h) z-1 h-[calc(100svh-var(--app-header-h))]",
        transparentBackground ? "bg-transparent" : "bg-[#020617]"
      )}
      style={exportFigureStyle(transparentBackground, wrapperRef.current)}
      aria-label="Top-down view of a planetary system. Drag to pan. Pinch, or Ctrl-scroll, to zoom distance. Click a body or its orbit to select it."
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden
      >
        {origins.map((origin) =>
          origin.showCrosshair ? (
            <g key={`bary-${origin.slug}`}>
              {origin.wobbleR > 1 ? (
                <circle
                  cx={origin.cx}
                  cy={origin.cy}
                  r={origin.wobbleR}
                  fill="none"
                  stroke="var(--export-line-color, #e2e8f0)"
                  strokeOpacity={0.45}
                  strokeDasharray="3 4"
                  strokeWidth={1}
                />
              ) : null}
              <path
                d={`M ${origin.cx - 7} ${origin.cy} H ${origin.cx + 7} M ${origin.cx} ${origin.cy - 7} V ${origin.cy + 7}`}
                stroke="var(--export-line-color, #e2e8f0)"
                strokeWidth={1.25}
                strokeOpacity={0.85}
              />
            </g>
          ) : null
        )}
        {bands.map((band) => (
          <g key={band.key}>
            <circle
              cx={band.cx}
              cy={band.cy}
              r={band.rOuter}
              fill="none"
              stroke={band.stroke}
              strokeOpacity={0.35}
              strokeWidth={1}
              strokeDasharray="4 6"
            />
            {band.rInner != null && band.rInner > 1 ? (
              <circle
                cx={band.cx}
                cy={band.cy}
                r={band.rInner}
                fill="none"
                stroke={band.stroke}
                strokeOpacity={0.25}
                strokeWidth={1}
                strokeDasharray="2 6"
              />
            ) : null}
          </g>
        ))}
        {orbits.map((orbit) => (
          <g key={orbit.key}>
            <polyline
              points={orbit.points}
              fill="none"
              stroke="transparent"
              strokeWidth={12}
              className="pointer-events-auto cursor-pointer"
              data-body-id={orbit.bodyId}
            />
            <polyline
              points={orbit.points}
              fill="none"
              stroke={orbit.stroke}
              strokeWidth={orbit.width}
              strokeOpacity={orbit.opacity}
              strokeDasharray={orbit.dash}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>
        ))}
        {bodies.map((body) =>
          body.lockX != null && body.lockY != null ? (
            <line
              key={`lock-${body.id}`}
              x1={body.cx}
              y1={body.cy}
              x2={body.lockX}
              y2={body.lockY}
              stroke="var(--export-font-color, #f8fafc)"
              strokeWidth={1.5}
              strokeOpacity={0.85}
            />
          ) : null
        )}
      </svg>

      {bands.map((band) => (
        <span
          key={`band-label-${band.key}`}
          className="pointer-events-none absolute text-[10px] whitespace-nowrap text-amber-100/80"
          style={{
            left: band.labelX + 4,
            top: band.labelY,
            transform: "translateY(-50%)",
          }}
        >
          {band.label}
        </span>
      ))}

      {bodies.map((body) => {
        const selected = body.id === selectedBodyId
        const highlighted = highlightIds.has(body.id)
        const dimmed = highlightActive && !selected && !highlighted
        const rings = body.src
          ? gasGiantRingsForBody(body.name, body.src)
          : null
        const roundClip = rings
          ? false
          : body.src
            ? diskSrcKeepsRoundClip(body.src)
            : true
        const hostNote = body.hostKind
          ? fromAboveDiskArtNote(body.name, body.hostKind)
          : null
        return (
          <div key={body.id}>
            <button
              type="button"
              data-body-id={body.id}
              className={cn(
                "absolute p-0",
                rings ? "overflow-visible" : null,
                roundClip ? "rounded-full" : null,
                (selected || highlighted) && "z-10"
              )}
              style={{
                left: body.cx,
                top: body.cy,
                width: body.diameterPx,
                height: body.diameterPx,
                opacity: dimmed ? 0.4 : 1,
                transform: `translate(-50%, -50%) rotate(${body.spinRad}rad)`,
                boxShadow: selected
                  ? "0 0 0 2px #38bdf8"
                  : highlighted
                    ? "0 0 0 2px #fbbf24"
                    : body.tint
                      ? `0 0 0 2px ${body.tint}`
                      : undefined,
              }}
              aria-label={body.name}
              aria-pressed={selected}
            >
              {body.src ? (
                <BodyDisk
                  name={body.name}
                  src={body.src}
                  className={cn(
                    "h-full w-full",
                    roundClip ? "rounded-full" : "object-contain"
                  )}
                  imgClassName={cn(
                    "h-full w-full",
                    roundClip ? "rounded-full" : "object-contain"
                  )}
                />
              ) : (
                <span
                  aria-hidden
                  className="absolute top-1/2 left-1/2 block size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-cyan-200"
                />
              )}
              {body.showMeridian ? (
                <span
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 left-1/2 h-0.5 w-1/2 -translate-y-1/2 bg-white/85"
                />
              ) : null}
            </button>
            {body.showLabel ? (
              <span
                className="pointer-events-none absolute text-[11px] whitespace-nowrap text-white"
                style={{
                  left: body.cx,
                  top: body.cy + body.diameterPx / 2 + 4,
                  transform: "translateX(-50%)",
                  WebkitTextStroke: transparentBackground
                    ? "2px transparent"
                    : "2px var(--export-bg-color, #020617)",
                  paintOrder: "stroke fill",
                }}
              >
                {body.name}
                {hostNote ? ` · ${hostNote.badges.join(" · ")}` : ""}
              </span>
            ) : null}
          </div>
        )
      })}

      {origins.map((origin) =>
        systems.length > 1 || origin.showCrosshair ? (
          <button
            key={origin.slug}
            type="button"
            data-origin-slug={origin.draggable ? origin.slug : undefined}
            className={cn(
              "absolute z-20 rounded-full border border-white/20 bg-[#020617]/80 px-2 py-0.5 text-[11px] text-white",
              origin.draggable
                ? "cursor-grab active:cursor-grabbing"
                : "cursor-default"
            )}
            style={{
              left: origin.cx,
              top: origin.cy - 16 - origin.labelOffsetY,
              transform: "translate(-50%, -100%)",
            }}
            aria-label={
              origin.draggable
                ? `${origin.name} system. Drag to move it.`
                : `${origin.name} system`
            }
          >
            {origin.name}
          </button>
        ) : null
      )}
    </div>
  )
}

export function tintForCompareIndex(index: number): string {
  return COMPARE_TINTS[index % COMPARE_TINTS.length] ?? "#38bdf8"
}
