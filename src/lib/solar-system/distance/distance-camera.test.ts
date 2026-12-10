import { describe, expect, it } from "vite-plus/test"

import {
  anchorCameraAfterZoom,
  clampCameraCenterKm,
  initialCameraCenterKm,
  kmFromMinimapT,
  layoutVisibleDistanceRegion,
  minimapTFromKm,
  panCameraByScreenPx,
  screenXToWorldKm,
  visibleRegionLabelCenters,
  worldKmToScreenX,
} from "./distance-camera"

describe("distance camera", () => {
  it("places the Sun on the left pad at the home camera", () => {
    const gutterWidth = 800
    const pad = 14
    const px = 1e-6
    const left = 120
    const camera = initialCameraCenterKm(gutterWidth, pad, px)
    const screen = worldKmToScreenX(0, camera, left + gutterWidth / 2, px)
    expect(screen).toBeCloseTo(left + pad, 6)
  })

  it("round-trips screen x and world km", () => {
    const km = screenXToWorldKm(640, 50_000, 500, 0.01)
    expect(worldKmToScreenX(km, 50_000, 500, 0.01)).toBeCloseTo(640, 6)
  })

  it("keeps the anchor km under the cursor after a zoom", () => {
    const beforePx = 0.002
    const camera = 80_000
    const anchorScreenX = 240
    const gutterCenterX = 500
    const anchorKm = screenXToWorldKm(
      anchorScreenX,
      camera,
      gutterCenterX,
      beforePx
    )
    const next = anchorCameraAfterZoom({
      anchorKm,
      anchorScreenX,
      gutterCenterX,
      pxPerKmDistance: beforePx * 4,
    })
    expect(
      worldKmToScreenX(anchorKm, next, gutterCenterX, beforePx * 4)
    ).toBeCloseTo(anchorScreenX, 4)
  })

  it("does not let a pan slide the Sun right of the left pad", () => {
    const gutterWidth = 900
    const pad = 14
    const px = 0.001
    const home = initialCameraCenterKm(gutterWidth, pad, px)
    const panned = panCameraByScreenPx(home, 400, px)
    expect(clampCameraCenterKm(panned, gutterWidth, pad, px)).toBeCloseTo(
      home,
      6
    )
  })

  it("only returns region labels inside the viewport slice", () => {
    const centers = visibleRegionLabelCenters({
      innerKm: 0,
      outerKm: 1_000_000_000,
      labelIntervalPx: 100,
      labelWidthPx: 40,
      cameraCenterKm: 0,
      gutterCenterX: 400,
      pxPerKmDistance: 1,
      viewportW: 800,
      marginPx: 0,
    })
    expect(centers.length).toBeGreaterThan(0)
    expect(centers.length).toBeLessThanOrEqual(32)
    for (const x of centers) {
      expect(x).toBeGreaterThanOrEqual(-1)
      expect(x).toBeLessThanOrEqual(801)
    }
    const layout = layoutVisibleDistanceRegion({
      innerKm: 0,
      outerKm: 1_000_000_000,
      labelIntervalPx: 100,
      labelWidthPx: 40,
      cameraCenterKm: 0,
      gutterCenterX: 400,
      pxPerKmDistance: 1,
      viewportW: 800,
      marginPx: 20,
    })
    expect(layout).not.toBeNull()
    expect(layout!.lineX2).toBeLessThanOrEqual(820)
    expect(layout!.segments.length).toBeGreaterThan(0)
  })

  it("maps the minimap log scale back to km", () => {
    const maxKm = 200_000 * 149_597_870.7
    const refKm = 149_597_870.7
    const t = minimapTFromKm(refKm, maxKm, refKm)
    expect(kmFromMinimapT(t, maxKm, refKm)).toBeCloseTo(refKm, 0)
    expect(minimapTFromKm(0, maxKm, refKm)).toBe(0)
    expect(minimapTFromKm(maxKm, maxKm, refKm)).toBeCloseTo(1, 6)
  })
})
