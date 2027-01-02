import { Link } from "@tanstack/react-router"

import { SolarWalkFigure } from "./solar-walk-figure"
import type { PackedWalkCard, WalkCardLayout } from "../-walk-layout"
import {
  formatWalkSize,
  type WalkArtMode,
  type WalkModel,
  type WalkUnitSystem,
} from "../-walk-math"

export function SolarWalkCards({
  layout,
  model,
  art,
  system,
  pageIndex,
}: {
  layout: WalkCardLayout
  model: WalkModel
  art: WalkArtMode
  system: WalkUnitSystem
  pageIndex: number
}) {
  const page = layout.pages[pageIndex]
  if (!page) return null

  return (
    <div
      className="relative"
      style={{
        width: `${layout.packWidthMm}mm`,
        height: `${layout.packHeightMm}mm`,
      }}
    >
      {page.cards.map((card) => (
        <WalkCardView
          key={card.stop.name}
          card={card}
          model={model}
          art={art}
          system={system}
        />
      ))}
    </div>
  )
}

function WalkCardView({
  card,
  model,
  art,
  system,
}: {
  card: PackedWalkCard
  model: WalkModel
  art: WalkArtMode
  system: WalkUnitSystem
}) {
  const sizeLabel = formatWalkSize(card.stop.sizeMm, system)
  const radiusLabel = formatWalkSize(card.stop.sizeMm / 2, system)

  return (
    <article
      className="absolute box-border flex flex-col items-center overflow-hidden border border-dashed border-black px-[1.5mm] py-[1.5mm] text-center text-black"
      style={{
        left: `${card.xMm}mm`,
        top: `${card.yMm}mm`,
        width: `${card.widthMm}mm`,
        height: `${card.heightMm}mm`,
      }}
    >
      <p className="text-[9px] leading-tight font-semibold">
        {card.stop.stopNumber}. {card.stop.name}
        {card.stop.dwarf ? " (dwarf planet)" : ""}
      </p>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <SolarWalkFigure
          stop={card.stop}
          art={art}
          kind={card.kind}
          sizeMm={card.stop.sizeMm}
        />
      </div>
      <p className="text-[8px] leading-tight">
        {card.kind === "tiny"
          ? `${sizeLabel} across — too small to print`
          : `${sizeLabel} across`}
      </p>
      {card.kind === "edge" ? (
        <p className="text-[7px] leading-tight">
          True curve. String length {radiusLabel}.{" "}
          <Link
            to="/teachers/activities/$activityId"
            params={{ activityId: "scale-prints" }}
            className="underline"
          >
            Scale prints
          </Link>{" "}
          can tile a full cut-out.
        </p>
      ) : null}
      <p className="text-[6.5px] leading-tight">{model.scale.compact}</p>
    </article>
  )
}
