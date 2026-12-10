import { LIGHT_SPEED_PHOTON_DIAMETER_PX } from "@/lib/solar-system/distance/light-speed"
import { cn } from "@/lib/utils"

export function LightSpeedPhoton({
  screenX,
  screenY,
  active,
}: {
  screenX: number
  screenY: number
  active: boolean
}) {
  if (!active || !Number.isFinite(screenX) || !Number.isFinite(screenY)) {
    return null
  }

  return (
    <div
      className={cn(
        "pointer-events-none absolute z-[45]",
        "-translate-x-1/2 -translate-y-1/2"
      )}
      style={{ left: screenX, top: screenY }}
      aria-hidden
    >
      <div
        className="rounded-full bg-white"
        style={{
          width: LIGHT_SPEED_PHOTON_DIAMETER_PX,
          height: LIGHT_SPEED_PHOTON_DIAMETER_PX,
          boxShadow:
            "0 0 6px 2px rgba(254,240,138,0.95), 0 0 18px 6px rgba(251,191,36,0.65), 0 0 28px 10px rgba(245,158,11,0.35)",
        }}
      />
    </div>
  )
}
