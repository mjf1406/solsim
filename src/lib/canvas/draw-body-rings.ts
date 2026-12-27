import {
  gasGiantRingsForSrc,
  ringBoxDiameter,
  ringsVisibleAtDiameter,
  type GasGiantRings,
} from "@/lib/solar-system/gas-giant-rings"

import { computeVisibleDiskBlit } from "./disk-sprite-cache"

export type RingImageMap = {
  get(src: string): HTMLImageElement | null | undefined
}

export function ringsForCanvasSrc(
  src: string,
  diameterPx: number
): GasGiantRings | null {
  if (!ringsVisibleAtDiameter(diameterPx)) return null
  return gasGiantRingsForSrc(src)
}

export function canvasCullDiameterPx(src: string, diameterPx: number): number {
  const rings = ringsForCanvasSrc(src, diameterPx)
  return rings ? ringBoxDiameter(diameterPx, rings.k) : diameterPx
}

function drawRingImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null | undefined,
  cx: number,
  cy: number,
  ringDiameterPx: number,
  viewportW: number,
  viewportH: number
): void {
  if (!image || !(ringDiameterPx > 0)) return
  const spriteSize = image.naturalWidth || image.width
  if (!(spriteSize > 0)) {
    ctx.drawImage(
      image,
      cx - ringDiameterPx / 2,
      cy - ringDiameterPx / 2,
      ringDiameterPx,
      ringDiameterPx
    )
    return
  }
  const blit = computeVisibleDiskBlit(
    cx,
    cy,
    ringDiameterPx,
    spriteSize,
    viewportW,
    viewportH
  )
  if (!blit) return
  ctx.drawImage(
    image,
    blit.sx,
    blit.sy,
    blit.sw,
    blit.sh,
    blit.dx,
    blit.dy,
    blit.dw,
    blit.dh
  )
}

/** Back rings, or nothing for a north-pole view. */
export function drawBodyRingsBehind(
  ctx: CanvasRenderingContext2D,
  src: string,
  images: RingImageMap,
  cx: number,
  cy: number,
  diameterPx: number,
  viewportW: number,
  viewportH: number
): void {
  const rings = ringsForCanvasSrc(src, diameterPx)
  if (!rings || rings.view !== "side" || !rings.backSrc) return
  drawRingImage(
    ctx,
    images.get(rings.backSrc),
    cx,
    cy,
    ringBoxDiameter(diameterPx, rings.k),
    viewportW,
    viewportH
  )
}

/** Front rings, or the north-pole ring overlay. */
export function drawBodyRingsInFront(
  ctx: CanvasRenderingContext2D,
  src: string,
  images: RingImageMap,
  cx: number,
  cy: number,
  diameterPx: number,
  viewportW: number,
  viewportH: number
): void {
  const rings = ringsForCanvasSrc(src, diameterPx)
  if (!rings) return
  const ringSrc = rings.view === "north" ? rings.northSrc : rings.frontSrc
  if (!ringSrc) return
  drawRingImage(
    ctx,
    images.get(ringSrc),
    cx,
    cy,
    ringBoxDiameter(diameterPx, rings.k),
    viewportW,
    viewportH
  )
}
