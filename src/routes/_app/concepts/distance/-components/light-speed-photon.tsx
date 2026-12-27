import type { TravelCraftSprite } from "@/lib/solar-system/distance/light-speed"

import { useTravelCraftImage } from "./use-travel-craft-image"

export function LightSpeedPhoton({
  screenX,
  screenY,
  active,
  craft,
}: {
  screenX: number
  screenY: number
  active: boolean
  craft: TravelCraftSprite
}) {
  const imageStatus = useTravelCraftImage(craft.src)
  if (!active || !Number.isFinite(screenX) || !Number.isFinite(screenY)) {
    return null
  }

  const showShip = imageStatus === "ready"
  const crop = craft.crop
  const cropScale = crop && crop.width > 0 ? craft.widthPx / crop.width : 1

  return (
    <div
      className="pointer-events-none absolute z-[45]"
      style={
        showShip
          ? {
              left: screenX,
              top: screenY,
              width: craft.widthPx,
              height: craft.heightPx,
              overflow: crop ? "hidden" : undefined,
              transform: `translate(calc(-100% + ${craft.frontInsetPx}px), -50%)`,
            }
          : {
              left: screenX,
              top: screenY,
              transform: "translate(-50%, -50%)",
            }
      }
      aria-hidden
    >
      {showShip ? (
        crop ? (
          <img
            src={craft.src}
            alt=""
            draggable={false}
            className="absolute block max-w-none"
            style={{
              width: crop.canvasPx * cropScale,
              height: crop.canvasPx * cropScale,
              left: -crop.x * cropScale,
              top: -crop.y * cropScale,
            }}
          />
        ) : (
          <img
            src={craft.src}
            alt=""
            width={craft.widthPx}
            height={craft.heightPx}
            draggable={false}
            className="block max-w-none"
          />
        )
      ) : (
        <div
          className="rounded-full bg-white"
          style={{
            width: craft.heightPx,
            height: craft.heightPx,
            boxShadow:
              "0 0 6px 2px rgba(254,240,138,0.95), 0 0 18px 6px rgba(251,191,36,0.65), 0 0 28px 10px rgba(245,158,11,0.35)",
          }}
        />
      )}
    </div>
  )
}
