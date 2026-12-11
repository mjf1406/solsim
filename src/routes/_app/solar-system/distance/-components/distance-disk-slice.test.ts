import { describe, expect, it } from "vite-plus/test"

import { OVERSIZED_DISK_VISIBLE_ARC_PX } from "@/lib/canvas"

import {
  distanceDiskCenterX,
  distanceDiskPaintRect,
  distanceDiskUsesSlice,
} from "./distance-disk-slice"

describe("distanceDiskCenterX", () => {
  it("keeps an oversized star on its projected kilometer", () => {
    const projectedX = 180
    const diameterPx = 8_000
    const viewportW = 1_200
    const viewportH = 800
    expect(distanceDiskUsesSlice(diameterPx, 1)).toBe(true)
    expect(diameterPx).toBeGreaterThan(Math.min(viewportW, viewportH))

    const cx = distanceDiskCenterX(projectedX)
    expect(cx).toBe(projectedX)

    const leftEdgeCapX =
      projectedX - diameterPx / 2 + OVERSIZED_DISK_VISIBLE_ARC_PX
    expect(cx).not.toBeCloseTo(leftEdgeCapX)
  })
})

describe("distanceDiskPaintRect", () => {
  it("paints the viewport intersection of an oversized disk, not the full diameter", () => {
    const cx = 200
    const cy = 450
    const diameterPx = 4_000
    const viewportW = 1_400
    const viewportH = 900
    const rect = distanceDiskPaintRect(
      cx,
      cy,
      diameterPx,
      viewportW,
      viewportH,
      1
    )

    const diskLeft = cx - diameterPx / 2
    const diskTop = cy - diameterPx / 2
    const left = Math.max(diskLeft, 0)
    const top = Math.max(diskTop, 0)
    const right = Math.min(diskLeft + diameterPx, viewportW)
    const bottom = Math.min(diskTop + diameterPx, viewportH)

    expect(rect).toEqual({
      left,
      top,
      width: right - left,
      height: bottom - top,
    })
    expect(rect!.width).toBeLessThan(diameterPx)
    expect(rect!.height).toBeLessThan(diameterPx)
    expect(rect!.width).toBeLessThanOrEqual(viewportW)
    expect(rect!.height).toBeLessThanOrEqual(viewportH)
  })

  it("keeps a small disk at its full diameter", () => {
    const rect = distanceDiskPaintRect(80, 60, 40, 800, 600, 1)
    expect(rect).toEqual({ left: 60, top: 40, width: 40, height: 40 })
  })
})
