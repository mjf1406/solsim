import {
  diskRotationDeg,
  type TiltBody,
} from "@/lib/solar-system/tilt/tilt-model"
import { cn } from "@/lib/utils"

/** Gold is north. Blue is south. The dashed line is straight up from the orbit. */
export function TiltBodyGraphic({
  body,
  shownTiltDeg,
  sizePx,
  tone,
  showUpright,
  nightCss,
}: {
  body: TiltBody
  shownTiltDeg: number
  sizePx: number
  tone: "dark" | "light"
  showUpright?: boolean
  nightCss?: string
}) {
  const rotation = diskRotationDeg(shownTiltDeg, body.artTiltDeg)
  const axis = sizePx * 1.35
  const disk = sizePx * 0.62
  return (
    <div
      className="relative"
      style={{ width: sizePx, height: sizePx }}
      data-shown-tilt={shownTiltDeg}
      data-disk-rotation={rotation}
    >
      {showUpright ? (
        <div
          className={cn(
            "absolute top-0 bottom-0 left-1/2 -translate-x-1/2 border-l border-dashed",
            tone === "dark" ? "border-white/45" : "border-foreground/35"
          )}
        />
      ) : null}
      <div
        className="absolute top-1/2 left-1/2"
        style={{
          width: 2,
          height: axis,
          transform: `translate(-50%, -50%) rotate(${shownTiltDeg}deg)`,
        }}
      >
        <div
          className={cn(
            "absolute inset-0",
            tone === "dark" ? "bg-white" : "bg-foreground"
          )}
        />
        <div className="absolute top-0 left-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400" />
        <div className="absolute bottom-0 left-1/2 size-2 -translate-x-1/2 translate-y-1/2 rounded-full bg-sky-400" />
      </div>
      <div
        className="absolute top-1/2 left-1/2 overflow-hidden rounded-full"
        style={{
          width: disk,
          height: disk,
          transform: "translate(-50%, -50%)",
        }}
      >
        <img
          src={body.diskSrc}
          alt=""
          draggable={false}
          className="size-full object-cover"
          style={{ transform: `rotate(${rotation}deg)` }}
        />
        {nightCss ? (
          <div className="absolute inset-0" style={{ background: nightCss }} />
        ) : null}
      </div>
    </div>
  )
}
