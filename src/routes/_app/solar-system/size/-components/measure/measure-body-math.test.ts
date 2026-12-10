import { describe, expect, it } from "vite-plus/test"

import {
  bodyDiameterRatio,
  diskCentersAlongTargetDiameter,
  MEASURE_RATIO_LABEL_GAP_PX,
  measureRatioLabelPosition,
  visibleDiskCentersAlongTargetDiameter,
} from "./measure-body-math"

describe("measure-body-math", () => {
  it("bodyDiameterRatio divides diameters", () => {
    expect(bodyDiameterRatio(8000, 4000)).toBe(2)
  })

  it("diskCentersAlongTargetDiameter places one disk at center when ratio is 1", () => {
    const cx = 100
    const R = 40
    const Du = 80
    const centers = diskCentersAlongTargetDiameter(cx, R, Du, 1)
    expect(centers).toEqual([cx])
  })

  it("diskCentersAlongTargetDiameter tiles edge-to-edge for small integer ratios", () => {
    const cx = 50
    const R = 30
    const Du = 20
    const ratio = 3
    const centers = diskCentersAlongTargetDiameter(cx, R, Du, ratio)
    expect(centers.length).toBe(3)
    expect(centers[0]).toBeCloseTo(cx - R + Du / 2)
    expect(centers[1]).toBeCloseTo(centers[0]! + Du)
    expect(centers[2]).toBeCloseTo(centers[1]! + Du)
  })
})

describe("visibleDiskCentersAlongTargetDiameter", () => {
  it("matches full tiling when the target sits inside the viewport", () => {
    const centers = visibleDiskCentersAlongTargetDiameter(
      200,
      60,
      40,
      3,
      0,
      800
    )
    expect(centers).toEqual(diskCentersAlongTargetDiameter(200, 60, 40, 3))
  })

  it("packs unit disks against the visible right limb when the left limb is off-screen", () => {
    const radius = 2000
    const rightLimb = 120
    const cx = -radius + rightLimb
    const unit = 40
    const centers = visibleDiskCentersAlongTargetDiameter(
      cx,
      radius,
      unit,
      100,
      0,
      800
    )
    expect(centers.length).toBe(3)
    expect(centers[centers.length - 1]! + unit / 2).toBeCloseTo(rightLimb)
    expect(centers[0]! - centers[1]!).toBeCloseTo(-unit)
    for (const center of centers) {
      expect(center + unit / 2).toBeGreaterThan(0)
      expect(center - unit / 2).toBeLessThan(800)
    }
  })

  it("returns no centers when the target misses the viewport", () => {
    expect(
      visibleDiskCentersAlongTargetDiameter(50, 10, 8, 2, 200, 400)
    ).toEqual([])
  })
})

describe("measureRatioLabelPosition", () => {
  it("sits above the disk when the top and center are on screen", () => {
    const point = measureRatioLabelPosition({
      cx: 200,
      cy: 300,
      targetRadiusPx: 40,
      unitDiameterPx: 20,
      labelWidth: 32,
      labelHeight: 14,
      viewportLeft: 0,
      viewportTop: 0,
      viewportRight: 800,
      viewportBottom: 600,
    })
    expect(point.x).toBeCloseTo(200)
    expect(point.y).toBeCloseTo(300 - 40 - MEASURE_RATIO_LABEL_GAP_PX)
  })

  it("keeps the label in the visible span above the unit row when the target is clipped", () => {
    const radius = 2000
    const rightLimb = 120
    const point = measureRatioLabelPosition({
      cx: -radius + rightLimb,
      cy: 300,
      targetRadiusPx: radius,
      unitDiameterPx: 40,
      labelWidth: 36,
      labelHeight: 14,
      viewportLeft: 0,
      viewportTop: 0,
      viewportRight: 800,
      viewportBottom: 600,
    })
    expect(point.x).toBeGreaterThanOrEqual(18)
    expect(point.x).toBeLessThanOrEqual(rightLimb - 18)
    expect(point.y).toBeCloseTo(300 - 20 - MEASURE_RATIO_LABEL_GAP_PX)
    expect(point.y).toBeGreaterThan(0)
    expect(point.y).toBeLessThan(600)
  })
})
