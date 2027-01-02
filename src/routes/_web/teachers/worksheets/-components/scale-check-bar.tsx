import { MM_PER_INCH } from "@/lib/solar-system/scale/paper-formats"

import type { WorksheetUnitSystem } from "../-scale-math"

export function ScaleCheckBar({ system }: { system: WorksheetUnitSystem }) {
  const lengthMm = system === "metric" ? 100 : 4 * MM_PER_INCH
  const stepMm = system === "metric" ? 10 : MM_PER_INCH
  const ticks = Math.round(lengthMm / stepMm)
  const label =
    system === "metric"
      ? "Print check: this bar should measure 10 cm."
      : "Print check: this bar should measure 4 in."

  return (
    <div className="mt-1">
      <svg
        width={`${lengthMm}mm`}
        height="6mm"
        viewBox={`0 0 ${lengthMm} 6`}
        aria-hidden
      >
        <line
          x1={0}
          y1={4}
          x2={lengthMm}
          y2={4}
          stroke="#111"
          strokeWidth={0.4}
        />
        {Array.from({ length: ticks + 1 }, (_, index) => (
          <line
            key={index}
            x1={index * stepMm}
            y1={index % (system === "metric" ? 5 : 1) === 0 ? 1 : 2.2}
            x2={index * stepMm}
            y2={4}
            stroke="#111"
            strokeWidth={0.3}
          />
        ))}
      </svg>
      <p className="text-[9px] leading-tight">{label} Print at 100%.</p>
    </div>
  )
}
