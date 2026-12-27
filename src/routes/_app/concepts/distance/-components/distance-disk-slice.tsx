import { useEffect, useLayoutEffect, useRef, useState } from "react"

import { subscribeExportAppearance } from "@/lib/export/export-appearance"

import {
  canvasCullDiameterPx,
  computeOversizedDiskSlice,
  DiskSpriteCache,
  diskSlicePixelSize,
  drawBodyRingsBehind,
  drawBodyRingsInFront,
  MAX_DISK_SPRITE_PX,
  sliceBlitRect,
} from "@/lib/canvas"
import {
  gasGiantRingsForBody,
  ringSrcsForGlobeSrc,
} from "@/lib/solar-system/gas-giant-rings"
import {
  canvasBackingDpr,
  getExportPixelRatio,
  subscribeExportPixelRatio,
} from "@/lib/export/export-dpr"

/** Caps backing-store pixels the same way the size canvas does. */
const DISTANCE_DISK_MAX_DPR = 2

/**
 * Room outside the disk for the selection ring (halo plus stroke).
 * Matches the largest pad in {@link drawDistanceSelectionRing}.
 */
const SELECTION_RING_OUTSET_PX = 48

const FALLBACK_FILL = "rgba(128, 128, 128, 0.45)"

export type DistanceDiskPaintRect = {
  left: number
  top: number
  width: number
  height: number
}

/** Device pixel ratio used for the oversized-disk cutoff and the slice bitmap. */
export function distanceDiskDpr(): number {
  return canvasBackingDpr(DISTANCE_DISK_MAX_DPR)
}

/**
 * Screen X of a body on `/distance`.
 * The sun stays on its kilometer. A large diameter does not pull it off the left edge.
 */
export function distanceDiskCenterX(projectedKmX: number): number {
  return projectedKmX
}

/** True when a DOM circle at this diameter would be larger than the sprite buckets. */
export function distanceDiskUsesSlice(
  diameterPx: number,
  dpr: number
): boolean {
  if (!(diameterPx > 0)) return false
  const safeDpr = dpr > 0 && Number.isFinite(dpr) ? dpr : 1
  const spriteCap =
    getExportPixelRatio() != null ? MAX_DISK_SPRITE_PX * 4 : MAX_DISK_SPRITE_PX
  return diameterPx * safeDpr > spriteCap
}

/**
 * CSS box for a disk. Oversized disks use the on-screen part of the disk,
 * which is the intersection of the disk's box with the viewport.
 * Returns null when that intersection is empty.
 */
export function distanceDiskPaintRect(
  cx: number,
  cy: number,
  diameterPx: number,
  viewportW: number,
  viewportH: number,
  dpr: number
): DistanceDiskPaintRect | null {
  if (!(diameterPx > 0) || !(viewportW > 0) || !(viewportH > 0)) return null
  if (!distanceDiskUsesSlice(diameterPx, dpr)) {
    return {
      left: cx - diameterPx / 2,
      top: cy - diameterPx / 2,
      width: diameterPx,
      height: diameterPx,
    }
  }
  const slice = computeOversizedDiskSlice(
    cx,
    cy,
    diameterPx,
    viewportW,
    viewportH,
    dpr
  )
  if (!slice || !(slice.dw > 0) || !(slice.dh > 0)) return null
  return {
    left: slice.dx,
    top: slice.dy,
    width: slice.dw,
    height: slice.dh,
  }
}

function drawDistanceSelectionRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  bodyRadiusPx: number,
  reducedMotion: boolean
): void {
  if (!(bodyRadiusPx > 0)) return
  const t = reducedMotion ? 0 : performance.now() / 280
  const pulse = reducedMotion ? 0 : (Math.sin(t) + 1) / 2

  const basePad = Math.max(2.5, Math.min(10, bodyRadiusPx * 0.14))
  const pad = basePad * (1 + 0.2 * pulse)
  const ringR = bodyRadiusPx + pad
  const lineWInner =
    Math.max(1.5, Math.min(4, bodyRadiusPx * 0.1 + 1)) * (0.88 + 0.42 * pulse)
  const outerR =
    ringR + (3 + 9 * pulse) * (0.5 + Math.min(bodyRadiusPx * 0.02, 0.5))
  const haloR = outerR + 4 + 6 * pulse

  ctx.beginPath()
  ctx.arc(cx, cy, haloR, 0, Math.PI * 2)
  ctx.strokeStyle = `rgba(56, 189, 248, ${0.08 + 0.12 * pulse})`
  ctx.lineWidth = 6 + 4 * pulse
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2)
  ctx.strokeStyle = `rgba(56, 189, 248, ${0.16 + 0.24 * pulse})`
  ctx.lineWidth = 2 + 3.5 * pulse
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(cx, cy, ringR, 0, Math.PI * 2)
  ctx.strokeStyle = `rgba(56, 189, 248, ${0.72 + 0.23 * pulse})`
  ctx.lineWidth = lineWInner
  ctx.stroke()
}

function loadDiskImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Failed to load ${src}`))
    img.decoding = "async"
    img.src = src
  })
}

/**
 * On-screen slice of a disk that is too large for a rounded `<img>`.
 * The canvas is only the visible rectangle. The hit target is that same box.
 */
export function DistanceDiskSlice({
  src,
  name,
  canvasId,
  cx,
  cy,
  diameterPx,
  viewportW,
  viewportH,
  selected,
  interactive,
  stackBase,
}: {
  src: string
  name: string
  canvasId: string
  cx: number
  cy: number
  diameterPx: number
  viewportW: number
  viewportH: number
  selected: boolean
  interactive: boolean
  stackBase: number
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const spritesRef = useRef<DiskSpriteCache | null>(null)
  if (spritesRef.current == null) spritesRef.current = new DiskSpriteCache()
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [failed, setFailed] = useState(false)
  const ringImagesRef = useRef(new Map<string, HTMLImageElement | null>())
  const [, setRingTick] = useState(0)
  const rings = gasGiantRingsForBody(name, src)
  const paintDiameterPx = rings
    ? canvasCullDiameterPx(src, diameterPx)
    : diameterPx

  useEffect(() => {
    let cancelled = false
    setImage(null)
    setFailed(false)
    loadDiskImage(src).then(
      (img) => {
        if (!cancelled) setImage(img)
      },
      () => {
        if (!cancelled) setFailed(true)
      }
    )
    return () => {
      cancelled = true
    }
  }, [src])

  useEffect(() => {
    let cancelled = false
    const srcs = ringSrcsForGlobeSrc(src)
    ringImagesRef.current = new Map()
    if (srcs.length === 0) return
    void Promise.allSettled(srcs.map((ringSrc) => loadDiskImage(ringSrc))).then(
      (results) => {
        if (cancelled) return
        for (let index = 0; index < results.length; index++) {
          const ringSrc = srcs[index]
          const result = results[index]
          if (!ringSrc) continue
          ringImagesRef.current.set(
            ringSrc,
            result?.status === "fulfilled" ? result.value : null
          )
        }
        setRingTick((tick) => tick + 1)
      }
    )
    return () => {
      cancelled = true
    }
  }, [src])

  useEffect(() => {
    const sprites = spritesRef.current
    return () => {
      sprites?.clear()
    }
  }, [])

  const [, setExportTick] = useState(0)
  useEffect(() => {
    const bump = () => setExportTick((tick) => tick + 1)
    const unsubDpr = subscribeExportPixelRatio(bump)
    const unsubAppearance = subscribeExportAppearance(bump)
    return () => {
      unsubDpr()
      unsubAppearance()
    }
  }, [])

  const dpr = distanceDiskDpr()
  const hit = distanceDiskPaintRect(
    cx,
    cy,
    diameterPx,
    viewportW,
    viewportH,
    dpr
  )
  const paint = distanceDiskPaintRect(
    cx,
    cy,
    paintDiameterPx,
    viewportW,
    viewportH,
    dpr
  )

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    const sprites = spritesRef.current
    if (!canvas || !sprites) return

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let raf = 0
    let stopped = false

    const paint = () => {
      if (stopped) return
      const liveDpr = distanceDiskDpr()
      const slice = computeOversizedDiskSlice(
        cx,
        cy,
        diameterPx,
        viewportW,
        viewportH,
        liveDpr
      )
      const ringSlice =
        paintDiameterPx > diameterPx
          ? computeOversizedDiskSlice(
              cx,
              cy,
              paintDiameterPx,
              viewportW,
              viewportH,
              liveDpr
            )
          : slice
      if (!slice && !ringSlice) return
      const vis = ringSlice ?? slice
      if (!vis) return
      const outset = selected ? SELECTION_RING_OUTSET_PX : 0
      const paintLeft = Math.max(0, vis.dx - outset)
      const paintTop = Math.max(0, vis.dy - outset)
      const paintRight = Math.min(viewportW, vis.dx + vis.dw + outset)
      const paintBottom = Math.min(viewportH, vis.dy + vis.dh + outset)
      const paintW = paintRight - paintLeft
      const paintH = paintBottom - paintTop
      if (!(paintW > 0) || !(paintH > 0)) return

      const pixels = slice
        ? diskSlicePixelSize(
            slice.bakeR - slice.bakeL,
            slice.bakeB - slice.bakeT,
            liveDpr
          )
        : { width: 1, height: 1, pixelScale: liveDpr }
      const backingW = Math.max(1, Math.round(paintW * liveDpr))
      const backingH = Math.max(1, Math.round(paintH * liveDpr))
      if (canvas.width !== backingW || canvas.height !== backingH) {
        canvas.width = backingW
        canvas.height = backingH
      }
      const ctx = canvas.getContext("2d")
      if (!ctx) return
      ctx.setTransform(liveDpr, 0, 0, liveDpr, 0, 0)
      ctx.clearRect(0, 0, paintW, paintH)

      const localCx = cx - paintLeft
      const localCy = cy - paintTop
      const radius = diameterPx / 2
      drawBodyRingsBehind(
        ctx,
        src,
        ringImagesRef.current,
        localCx,
        localCy,
        diameterPx,
        paintW,
        paintH
      )
      if (image && slice) {
        const sliceSprite = sprites.getOversizedSlice(
          src,
          image,
          diameterPx,
          slice.bakeL,
          slice.bakeT,
          slice.bakeR,
          slice.bakeB,
          pixels.width,
          pixels.height,
          pixels.pixelScale
        )
        const blit = sliceBlitRect(slice, pixels.pixelScale)
        ctx.drawImage(
          sliceSprite,
          blit.sx,
          blit.sy,
          blit.sw,
          blit.sh,
          slice.dx - paintLeft,
          slice.dy - paintTop,
          slice.dw,
          slice.dh
        )
      } else if (failed) {
        ctx.beginPath()
        ctx.arc(localCx, localCy, radius, 0, Math.PI * 2)
        ctx.fillStyle = FALLBACK_FILL
        ctx.fill()
      }
      drawBodyRingsInFront(
        ctx,
        src,
        ringImagesRef.current,
        localCx,
        localCy,
        diameterPx,
        paintW,
        paintH
      )

      if (selected) {
        drawDistanceSelectionRing(ctx, localCx, localCy, radius, reduced)
      }

      if (selected && !reduced) raf = requestAnimationFrame(paint)
    }

    paint()
    return () => {
      stopped = true
      cancelAnimationFrame(raf)
    }
  }, [
    cx,
    cy,
    diameterPx,
    failed,
    image,
    paintDiameterPx,
    selected,
    src,
    viewportH,
    viewportW,
  ])

  if (!hit && !paint) return null

  const canvasBox = paint ?? hit
  if (!canvasBox) return null
  const outset = selected ? SELECTION_RING_OUTSET_PX : 0
  const paintLeft = Math.max(0, canvasBox.left - outset)
  const paintTop = Math.max(0, canvasBox.top - outset)
  const paintRight = Math.min(
    viewportW,
    canvasBox.left + canvasBox.width + outset
  )
  const paintBottom = Math.min(
    viewportH,
    canvasBox.top + canvasBox.height + outset
  )

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute"
        style={{
          left: paintLeft,
          top: paintTop,
          width: Math.max(0, paintRight - paintLeft),
          height: Math.max(0, paintBottom - paintTop),
          zIndex: stackBase,
        }}
      />
      {hit ? (
        <div
          data-body-id={canvasId}
          aria-hidden
          style={{
            position: "absolute",
            left: hit.left,
            top: hit.top,
            width: hit.width,
            height: hit.height,
            pointerEvents: interactive ? "auto" : "none",
            cursor: interactive ? "pointer" : "default",
            zIndex: stackBase,
          }}
        />
      ) : null}
    </>
  )
}
