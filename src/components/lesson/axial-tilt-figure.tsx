import { EarthGlobe } from "@/components/lesson/earth-globe"
import {
  TILT_DISK_SCALE,
  TiltBodyGraphic,
} from "@/routes/_app/concepts/tilt/-components/tilt-body-graphic"
import { EARTH_REFERENCE_TILT_DEG } from "@/lib/solar-system/tilt/focus-sun-beams"
import {
  focusNightShade,
  type TiltBody,
} from "@/lib/solar-system/tilt/tilt-model"
import { bodyDiskSrc } from "@/lib/solar-system/placeholders"

import { AXIAL_TILT_COMPARE_IDS } from "@/lib/lessons/axial-tilt-wizard"

function earthDisk(sizePx: number, spinning: boolean, rotationDeg: number) {
  const disk = Math.round(sizePx * TILT_DISK_SCALE)
  return (
    <EarthGlobe
      rotationDeg={rotationDeg}
      sizePx={disk}
      spinning={spinning}
      showLabels={false}
      showNight={false}
    />
  )
}

function northPoleTop(sizePx: number): number {
  return (sizePx - sizePx * TILT_DISK_SCALE) / 2
}

export function AxialTiltEarthFigure({
  body,
  tiltDeg,
  rotationDeg = 0,
  spinning = false,
  showUpright = false,
  showLabels = false,
  showTiltValue = true,
  draggable = false,
  clickNorth = false,
  showNorthPole = false,
  onTilt,
  onNorthPole,
}: {
  body: TiltBody
  tiltDeg: number
  rotationDeg?: number
  spinning?: boolean
  showUpright?: boolean
  showLabels?: boolean
  showTiltValue?: boolean
  draggable?: boolean
  clickNorth?: boolean
  showNorthPole?: boolean
  onTilt?: (degrees: number) => void
  onNorthPole?: () => void
}) {
  const sizePx = 280
  const poleTop = northPoleTop(sizePx)
  return (
    <div className="relative flex h-full min-h-0 w-full items-center justify-center p-4">
      <div className="relative">
        <TiltBodyGraphic
          body={body}
          shownTiltDeg={tiltDeg}
          sizePx={sizePx}
          tone="dark"
          showUpright={showUpright}
          showTiltLabels={showLabels}
          showTiltValue={showTiltValue}
          onAxisTilt={draggable ? onTilt : undefined}
          axisTiltMax={45}
          nightCss={focusNightShade(false)}
          customDisk={earthDisk(sizePx, spinning, rotationDeg)}
        />
        {clickNorth ? (
          <button
            type="button"
            aria-label="North pole"
            className="absolute left-1/2 size-12 -translate-x-1/2 -translate-y-1/2"
            style={{ top: poleTop }}
            onClick={() => onNorthPole?.()}
          />
        ) : null}
        {showNorthPole ? (
          <div
            className="pointer-events-none absolute left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
            style={{ top: poleTop }}
          >
            <span className="size-2.5 rounded-full bg-white shadow-[0_0_0_2px_rgba(255,255,255,0.45)]" />
            <span className="mt-1 text-xs font-medium whitespace-nowrap text-white drop-shadow md:text-sm">
              North Pole
            </span>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function AxialTiltSunSides({
  body,
  rotationDeg = 0,
}: {
  body: TiltBody
  rotationDeg?: number
}) {
  return (
    <div className="relative grid h-full min-h-0 w-full grid-rows-2 gap-3 p-3 md:grid-cols-[minmax(0,1fr)_4.5rem_minmax(0,1fr)] md:grid-rows-1">
      {(
        [
          { label: "Toward the Sun", sunOnRight: true },
          { label: "Away from the Sun", sunOnRight: false },
        ] as const
      ).map((panel, index) => (
        <div
          key={panel.label}
          className={`relative flex min-h-0 flex-col overflow-hidden rounded-xl border border-white/15 ${
            index === 1 ? "md:col-start-3" : ""
          }`}
        >
          <p className="shrink-0 bg-[#0f172a] px-3 py-2 text-center text-lg font-semibold text-white">
            {panel.label}
          </p>
          <div className="relative flex min-h-0 flex-1 items-center justify-center">
            <TiltBodyGraphic
              body={body}
              shownTiltDeg={EARTH_REFERENCE_TILT_DEG}
              sizePx={200}
              tone="dark"
              showUpright
              lean="clockwise"
              nightCss={focusNightShade(panel.sunOnRight)}
              customDisk={earthDisk(200, false, rotationDeg)}
            />
          </div>
        </div>
      ))}
      <div className="relative hidden min-h-0 md:col-start-2 md:row-start-1 md:flex md:items-center md:justify-center">
        <img
          src={bodyDiskSrc("Sun", "star")}
          alt=""
          className="size-20 max-w-none"
        />
      </div>
      <p className="absolute bottom-2 left-3 text-xs text-white/70">
        Sizes are not to scale.
      </p>
    </div>
  )
}

export function AxialTiltCompare({
  bodies,
  onPick,
}: {
  bodies: TiltBody[]
  onPick?: (catalogId: string) => void
}) {
  const shown = AXIAL_TILT_COMPARE_IDS.map((id) =>
    bodies.find((body) => body.catalogId === id)
  ).filter((body): body is TiltBody => body != null)

  return (
    <div className="grid h-full min-h-0 w-full grid-cols-2 gap-3 p-3 md:grid-cols-4">
      {shown.map((body) => (
        <button
          key={body.catalogId}
          type="button"
          className="flex min-h-0 flex-col items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0f172a]/40 p-2"
          onClick={() => onPick?.(body.catalogId)}
        >
          <TiltBodyGraphic
            body={body}
            shownTiltDeg={body.obliquityDeg}
            sizePx={140}
            tone="dark"
            showUpright
          />
          <span className="text-sm font-medium text-white">{body.name}</span>
        </button>
      ))}
    </div>
  )
}
