import { EarthGlobe, EarthGlobePair } from "@/components/lesson/earth-globe"
import { bodyDiskSrc } from "@/lib/solar-system/placeholders"

export function DayNightFigure({
  rotationDeg,
  showPin = false,
  spinning = false,
  draggable = false,
  showNightClick = false,
  showHemisphereClick = false,
  fromAbove = false,
  pair = false,
  showSun = true,
  onRotation,
  onNightClick,
  onHemisphereClick,
  onWrongClick,
}: {
  rotationDeg: number
  showPin?: boolean
  spinning?: boolean
  draggable?: boolean
  showNightClick?: boolean
  showHemisphereClick?: boolean
  fromAbove?: boolean
  pair?: boolean
  showSun?: boolean
  onRotation?: (angleDeg: number) => void
  onNightClick?: () => void
  onHemisphereClick?: (hemisphere: "north" | "south") => void
  onWrongClick?: () => void
}) {
  if (pair) {
    return (
      <EarthGlobePair
        rotationDeg={rotationDeg}
        spinning={spinning}
        showPin={showPin}
      />
    )
  }

  if (fromAbove) {
    return (
      <div className="flex h-full min-h-0 w-full items-center justify-center p-4">
        <div className="relative">
          <EarthGlobe
            rotationDeg={rotationDeg}
            view="north-pole"
            sizePx={280}
            spinning={spinning}
            showPin={showPin}
            showNight={false}
            showLabels
          />
          <p className="mt-3 text-center text-sm text-white/80">
            From above the North Pole
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 w-full items-center justify-center p-4">
      <div className="relative flex h-full max-h-[28rem] w-full max-w-3xl items-center justify-center">
        {showSun ? (
          <img
            src={bodyDiskSrc("Sun", "star")}
            alt=""
            className="absolute top-1/2 left-[8%] size-24 -translate-y-1/2 md:size-32"
          />
        ) : null}
        <div className="relative ml-[12%]">
          <EarthGlobe
            rotationDeg={rotationDeg}
            sizePx={260}
            showPin={showPin}
            spinning={spinning}
            draggable={draggable}
            nightClick={showNightClick}
            hemisphereClick={showHemisphereClick}
            showLabels
            showNight
            showAxis={spinning}
            onRotation={onRotation}
            onNightClick={onNightClick}
            onHemisphereClick={onHemisphereClick}
            onWrongClick={onWrongClick}
          />
        </div>
        <p className="absolute bottom-2 left-3 text-xs text-white/70">
          Sizes are not to scale.
        </p>
      </div>
    </div>
  )
}
