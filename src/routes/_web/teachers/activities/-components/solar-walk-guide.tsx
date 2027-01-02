import { ScaleCheckBar } from "../../worksheets/-components/scale-check-bar"
import {
  formatRealDiameter,
  formatRealDistance,
  formatSteps,
  formatWalkLength,
  formatWalkSize,
  type WalkModel,
  type WalkUnitSystem,
} from "../-walk-math"

export function SolarWalkGuide({
  model,
  system,
}: {
  model: WalkModel
  system: WalkUnitSystem
}) {
  return (
    <div className="flex h-full flex-col gap-2 text-[10px] leading-snug">
      <p className="text-[11px]">
        Walk from the Sun to {model.lastStop} across {model.spaceLabel}.{" "}
        {model.scale.text} Distances are mean distances. One student step is{" "}
        {formatWalkLength(model.stepLengthM, system)}.
      </p>
      {model.sunReachesPastMercury ? (
        <p className="text-[11px] font-medium">
          At this size the Sun would reach past Mercury&apos;s stop. Use a
          smaller Sun, or a longer walk.
        </p>
      ) : null}
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-black">
            <th className="py-1 pr-1 font-semibold">Stop</th>
            <th className="py-1 pr-1 font-semibold">From the Sun</th>
            <th className="py-1 pr-1 font-semibold">From last stop</th>
            <th className="py-1 pr-1 font-semibold">Steps</th>
            <th className="py-1 pr-1 font-semibold">Size on this walk</th>
            <th className="py-1 pr-1 font-semibold">Real distance</th>
            <th className="py-1 font-semibold">Real diameter</th>
          </tr>
        </thead>
        <tbody>
          {model.stops.map((stop) => (
            <tr key={stop.name} className="border-b border-black/30 align-top">
              <td className="py-1 pr-1 font-medium">
                {stop.stopNumber}. {stop.name}
                {stop.dwarf ? " (dwarf planet)" : ""}
              </td>
              <td className="py-1 pr-1">
                {formatWalkLength(stop.walkFromSunM, system)}
              </td>
              <td className="py-1 pr-1">
                {stop.stopNumber === 0
                  ? "—"
                  : formatWalkLength(stop.walkFromPreviousM, system)}
              </td>
              <td className="py-1 pr-1">
                {stop.stopNumber === 0
                  ? "—"
                  : formatSteps(stop.stepsFromPrevious)}
              </td>
              <td className="py-1 pr-1">
                {formatWalkSize(stop.sizeMm, system)}
              </td>
              <td className="py-1 pr-1">
                {formatRealDistance(stop.distanceKm, system)}
              </td>
              <td className="py-1">
                {formatRealDiameter(stop.diameterKm, system)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[10px]">
        Cut out the stop cards and place each body at its mark. If a planet is
        too small to print, the card shows a locator ring and the true size.
      </p>
      <ScaleCheckBar system={system} />
    </div>
  )
}
