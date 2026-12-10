import { describe, expect, it } from "vite-plus/test"

import type { ScaleBodyRow, ScalePageModel } from "./-data"
import {
  computeDiskTiles,
  computePrintLayout,
  computeSunTiles,
  estimateLabelWidthMm,
  layoutPack,
  packingBoundsForPlacement,
  partitionBodies,
  printableRect,
} from "./-print-layout"
import {
  LABEL_HEIGHT_MM,
  MIN_LABEL_WIDTH_MM,
  MIN_PRINT_MM,
  PACK_GAP_MM,
  SCALE_BAR_BOX_WIDTH_MM,
  SCALE_BAR_HEIGHT_MM,
} from "./-print-types"
import type { FlatPrintBody, PrintBodyGroup } from "./-data"

function body(
  id: string,
  name: string,
  diameterKm: number,
  kind: ScaleBodyRow["kind"] = "planet"
): ScaleBodyRow {
  return { id, name, kind, diameterKm }
}

function defaultTestConfig(
  overrides: Partial<Parameters<typeof computePrintLayout>[1]> = {}
) {
  return {
    paperId: "a4" as const,
    orientation: "portrait" as const,
    sunMm: 1500,
    artMode: "outline" as const,
    planetLayout: "pack" as const,
    sunMode: "limb_edge" as const,
    includeMoons: false,
    includeBelts: false,
    includeAppendix: false,
    marginMm: 10,
    tileOverlapMm: 20,
    unit: "in" as const,
    ...overrides,
  }
}

function minimalModel(): ScalePageModel {
  return {
    sections: [
      { type: "sun", body: body("10", "Sun", 1_391_400, "star") },
      {
        type: "planet",
        planet: body("199", "Mercury", 4879.4),
        moons: [],
      },
      {
        type: "planet",
        planet: body("399", "Earth", 12756),
        moons: [body("301", "Moon", 3474.8, "moon")],
      },
      {
        type: "planet",
        planet: body("599", "Jupiter", 139822),
        moons: [],
      },
    ],
  }
}

describe("printableRect", () => {
  it("subtracts margins from A4 portrait", () => {
    const rect = printableRect("a4", "portrait", 10)
    expect(rect.sheetWidthMm).toBe(210)
    expect(rect.sheetHeightMm).toBe(297)
    expect(rect.printableWidthMm).toBe(190)
    expect(rect.printableHeightMm).toBe(277)
  })
})

describe("computeSunTiles", () => {
  it("computes grid for oversized Sun", () => {
    const rect = printableRect("a4", "portrait", 10)
    const sun = body("10", "Sun", 1_391_400, "star")
    const { pages, plan } = computeSunTiles(sun, 400, rect, 0)
    expect(plan.mode).toBe("tile")
    if (plan.mode === "tile") {
      expect(plan.rows).toBeGreaterThan(1)
      expect(plan.cols).toBeGreaterThan(1)
      expect(pages.length).toBe(plan.rows * plan.cols)
    }
  })
})

describe("partitionBodies", () => {
  it("omits bodies below MIN_PRINT_MM", () => {
    const sunMm = 100
    const items: FlatPrintBody[] = [
      {
        body: body("1", "Tiny", 100),
        group: "planets",
        sortOrder: 0,
      },
    ]
    const { omitted, renderable } = partitionBodies(items, sunMm)
    expect(renderable).toHaveLength(0)
    expect(omitted).toHaveLength(1)
    expect(omitted[0]!.reason).toBe("too_small")
    expect(omitted[0]!.scaledMm!).toBeLessThan(MIN_PRINT_MM)
  })
})

describe("computePrintLayout", () => {
  it("packs planets on fewer pages than one-per-page", () => {
    const model = minimalModel()
    const packed = computePrintLayout(
      model,
      defaultTestConfig({ planetLayout: "pack" })
    )
    const oneEach = computePrintLayout(
      model,
      defaultTestConfig({ planetLayout: "one_per_page" })
    )
    expect(packed.summary.planetPages).toBeLessThan(oneEach.summary.planetPages)
  })

  it("uses single Sun page when fit_if_possible and Sun fits", () => {
    const model = minimalModel()
    const rect = printableRect("a4", "portrait", 10)
    const shortEdge = Math.min(rect.printableWidthMm, rect.printableHeightMm)
    const result = computePrintLayout(
      model,
      defaultTestConfig({
        sunMm: shortEdge - 1,
        sunMode: "fit_if_possible",
      })
    )
    expect(result.sunSection?.mode).toBe("single")
    expect(result.summary.sunPages).toBe(1)
  })

  it("limb edge always produces one Sun page", () => {
    const model = minimalModel()
    const result = computePrintLayout(model, defaultTestConfig({ sunMm: 2000 }))
    expect(result.sunSection?.mode).toBe("limb")
    expect(result.summary.sunPages).toBe(1)
  })

  it("tiles oversized planets in one_per_page layout", () => {
    const model: ScalePageModel = {
      sections: [
        { type: "sun", body: body("10", "Sun", 1_391_400, "star") },
        {
          type: "planet",
          planet: body("599", "Jupiter", 139822),
          moons: [],
        },
      ],
    }
    const result = computePrintLayout(
      model,
      defaultTestConfig({
        sunMm: 2500,
        artMode: "full",
        planetLayout: "one_per_page",
      })
    )
    const planetPages = result.pages.filter((p) => p.section === "planets")
    const tilePlacements = planetPages.flatMap((p) =>
      p.placements.filter((pl) => pl.kind === "body_tile")
    )
    expect(tilePlacements.length).toBeGreaterThan(1)
    expect(planetPages.length).toBeGreaterThan(1)
  })

  it("fits small planets on a single body page", () => {
    const model: ScalePageModel = {
      sections: [
        { type: "sun", body: body("10", "Sun", 1_391_400, "star") },
        {
          type: "planet",
          planet: body("199", "Mercury", 4879.4),
          moons: [],
        },
      ],
    }
    const result = computePrintLayout(
      model,
      defaultTestConfig({
        sunMm: 900,
        planetLayout: "one_per_page",
      })
    )
    const planetPages = result.pages.filter((p) => p.section === "planets")
    expect(planetPages).toHaveLength(1)
    expect(planetPages[0]!.placements[0]!.kind).toBe("body")
  })

  it("packs moons on the same page as planets in pack mode", () => {
    const model = minimalModel()
    const result = computePrintLayout(
      model,
      defaultTestConfig({ includeMoons: true })
    )
    const bodyPages = result.pages.filter((p) => p.section === "planets")
    const pageWithMoon = bodyPages.find((page) =>
      page.placements.some((p) => p.body?.name === "Moon")
    )
    expect(pageWithMoon).toBeDefined()
    expect(
      pageWithMoon!.placements.some((p) => p.body?.kind === "planet")
    ).toBe(true)
    expect(result.summary.moonPages).toBeGreaterThan(0)
  })

  it("uses fewer body pages when moons pack with planets", () => {
    const model = minimalModel()
    const packedWithMoons = computePrintLayout(
      model,
      defaultTestConfig({ includeMoons: true, planetLayout: "pack" })
    )
    const onePerPageWithMoons = computePrintLayout(
      model,
      defaultTestConfig({ includeMoons: true, planetLayout: "one_per_page" })
    )
    expect(packedWithMoons.summary.planetPages).toBeLessThan(
      onePerPageWithMoons.summary.planetPages
    )
  })

  it("omits appendix pages when includeAppendix is false", () => {
    const model = minimalModel()
    const result = computePrintLayout(
      model,
      defaultTestConfig({ sunMm: 50, includeAppendix: false })
    )
    expect(result.summary.appendixPages).toBe(0)
    expect(result.pages.every((p) => p.section !== "appendix")).toBe(true)
    expect(result.omitted.length).toBeGreaterThan(0)
  })

  it("lays out appendix in two columns when enabled", () => {
    const model = minimalModel()
    const result = computePrintLayout(
      model,
      defaultTestConfig({
        sunMm: 50,
        includeAppendix: true,
        includeMoons: true,
        includeBelts: true,
      })
    )
    const appendixPage = result.pages.find((p) => p.section === "appendix")
    expect(appendixPage).toBeDefined()
    const bodyLines = appendixPage!.placements.filter((p) =>
      p.label.startsWith("•")
    )
    expect(bodyLines.length).toBeGreaterThan(1)
    const xs = new Set(bodyLines.map((p) => p.centerXMm))
    expect(xs.size).toBeGreaterThanOrEqual(2)
  })

  it("skips the Sun when sunMode is none", () => {
    const result = computePrintLayout(
      minimalModel(),
      defaultTestConfig({ sunMode: "none", sunMm: 120 })
    )
    expect(result.sunSection).toEqual({ mode: "none", pages: 0 })
    expect(result.summary.sunPages).toBe(0)
    expect(result.pages.every((page) => page.section !== "sun")).toBe(true)
  })

  it("packs a small body into the white space of a single Sun page", () => {
    const model: ScalePageModel = {
      sections: [
        { type: "sun", body: body("10", "Sun", 1_391_400, "star") },
        {
          type: "planet",
          planet: body("199", "Mercury", 200_000),
          moons: [],
        },
      ],
    }
    const result = computePrintLayout(
      model,
      defaultTestConfig({
        sunMm: 120,
        sunMode: "fit_if_possible",
        planetLayout: "pack",
      })
    )
    const sunPage = result.pages.find((page) => page.section === "sun")
    const sun = sunPage?.placements.find(
      (placement) => placement.kind === "sun_single"
    )
    const mercury = sunPage?.placements.find(
      (placement) => placement.body?.name === "Mercury"
    )
    expect(sun).toBeDefined()
    expect(mercury).toBeDefined()
    expect(result.summary.planetPages).toBe(0)
    expect(sun!.centerYMm).toBeCloseTo(10 + 60, 5)
    const dist = Math.hypot(
      mercury!.centerXMm - sun!.centerXMm,
      mercury!.centerYMm - sun!.centerYMm
    )
    expect(dist).toBeGreaterThan(sun!.diameterMm / 2 + mercury!.diameterMm / 2)
    expect(footprintsOverlap(mercury!, sunPage!.scaleCheckBar!)).toBe(false)
  })

  it("packs a small body into Sun limb white space", () => {
    const model: ScalePageModel = {
      sections: [
        { type: "sun", body: body("10", "Sun", 1_391_400, "star") },
        {
          type: "planet",
          planet: body("199", "Mercury", 250_000),
          moons: [],
        },
      ],
    }
    const result = computePrintLayout(
      model,
      defaultTestConfig({
        sunMm: 100,
        sunMode: "limb_edge",
        planetLayout: "pack",
      })
    )
    const sunPage = result.pages.find((page) => page.section === "sun")
    const limb = sunPage?.placements.find(
      (placement) => placement.kind === "sun_limb"
    )
    const mercury = sunPage?.placements.find(
      (placement) => placement.body?.name === "Mercury"
    )
    expect(limb).toBeDefined()
    expect(mercury).toBeDefined()
    const dist = Math.hypot(
      mercury!.centerXMm - limb!.centerXMm,
      mercury!.centerYMm - limb!.centerYMm
    )
    expect(dist).toBeGreaterThan(limb!.diameterMm / 2 + mercury!.diameterMm / 2)
    expect(footprintsOverlap(mercury!, sunPage!.scaleCheckBar!)).toBe(false)
  })

  it("keeps a fitted Sun centered when planets are one per page", () => {
    const result = computePrintLayout(
      minimalModel(),
      defaultTestConfig({
        sunMm: 80,
        sunMode: "fit_if_possible",
        planetLayout: "one_per_page",
      })
    )
    const sun = result.pages[0]?.placements[0]
    expect(sun?.kind).toBe("sun_single")
    expect(sun?.centerYMm).toBeCloseTo(10 + 277 / 2, 5)
  })

  it("prints a scale check bar that matches the selected unit", () => {
    const inches = computePrintLayout(
      minimalModel(),
      defaultTestConfig({ sunMm: 100, sunMode: "fit_if_possible", unit: "in" })
    )
    const centimeters = computePrintLayout(
      minimalModel(),
      defaultTestConfig({ sunMm: 100, sunMode: "fit_if_possible", unit: "cm" })
    )
    expect(inches.pages[0]?.scaleCheckBar?.lengthMm).toBeCloseTo(50.8, 5)
    expect(inches.pages[0]?.scaleCheckBar?.label).toContain("2 in")
    expect(centimeters.pages[0]?.scaleCheckBar?.lengthMm).toBe(50)
    expect(centimeters.pages[0]?.scaleCheckBar?.label).toContain("5 cm")
  })

  it("packs bodies into partial Sun tiles without crossing the disk or glue strips", () => {
    const model: ScalePageModel = {
      sections: [
        { type: "sun", body: body("10", "Sun", 1_391_400, "star") },
        {
          type: "planet",
          planet: body("199", "Mercury", 180_000),
          moons: [body("301", "Moon", 80_000, "moon")],
        },
      ],
    }
    const result = computePrintLayout(
      model,
      defaultTestConfig({
        sunMm: 420,
        sunMode: "tile",
        planetLayout: "pack",
        includeMoons: true,
        tileOverlapMm: 20,
      })
    )
    const sunTiles = result.pages.filter((page) =>
      page.placements.some((placement) => placement.kind === "sun_tile")
    )
    expect(sunTiles.length).toBeGreaterThan(0)
    expect(
      sunTiles.some((page) => page.placements[0]?.tileCoverage === "partial")
    ).toBe(true)
    expect(
      sunTiles.some((page) =>
        page.placements.some((placement) => placement.kind === "body")
      )
    ).toBe(true)

    for (const page of sunTiles) {
      const tile = page.placements.find(
        (placement) => placement.kind === "sun_tile"
      )!
      const bounds = packingBoundsForPlacement(tile, {
        x: page.marginMm,
        y: page.marginMm,
        w: page.printableWidthMm,
        h: page.printableHeightMm,
      })
      if (tile.tileNeighbors?.left) {
        expect(bounds.x).toBeGreaterThanOrEqual(
          (tile.clipLeftMm ?? 0) + 20 - 0.01
        )
      }
      for (const packed of page.placements.filter(
        (placement) => placement.kind === "body"
      )) {
        const footprint = placementFootprint(packed)
        expect(footprint.x).toBeGreaterThanOrEqual(bounds.x - 0.05)
        expect(footprint.y).toBeGreaterThanOrEqual(bounds.y - 0.05)
        expect(footprint.x + footprint.w).toBeLessThanOrEqual(
          bounds.x + bounds.w + 0.05
        )
        expect(footprint.y + footprint.h).toBeLessThanOrEqual(
          bounds.y + bounds.h + 0.05
        )
        const dist = Math.hypot(
          packed.centerXMm - tile.centerXMm,
          packed.centerYMm - tile.centerYMm
        )
        expect(dist).toBeGreaterThan(
          tile.diameterMm / 2 + packed.diameterMm / 2
        )
      }
    }
  })
})

function placementFootprint(placement: {
  centerXMm: number
  centerYMm: number
  diameterMm: number
  labelWidthMm?: number
}) {
  const width = placement.labelWidthMm ?? placement.diameterMm
  return {
    x: placement.centerXMm - width / 2,
    y: placement.centerYMm - placement.diameterMm / 2,
    w: width,
    h: placement.diameterMm + LABEL_HEIGHT_MM,
  }
}

function footprintsOverlap(
  placement: {
    centerXMm: number
    centerYMm: number
    diameterMm: number
    labelWidthMm?: number
  },
  bar: { xMm: number; yMm: number }
) {
  const footprint = placementFootprint(placement)
  const barRight = bar.xMm + SCALE_BAR_BOX_WIDTH_MM
  const barBottom = bar.yMm + SCALE_BAR_HEIGHT_MM
  return !(
    footprint.x + footprint.w <= bar.xMm ||
    barRight <= footprint.x ||
    footprint.y + footprint.h <= bar.yMm ||
    barBottom <= footprint.y
  )
}

function packItem(
  name: string,
  diameterMm: number,
  group: PrintBodyGroup = "planets"
) {
  return {
    body: body(name, name, diameterMm * 1000),
    group,
    diameterMm,
    label: name,
    subtitle: "",
  }
}

describe("layoutPack", () => {
  it("tucks small bodies beside tall ones instead of leaving a gap row", () => {
    const rect = printableRect("a4", "portrait", 10)
    const pages = layoutPack(
      [
        packItem("BigA", 100),
        packItem("BigB", 100),
        packItem("Small", 30, "moons"),
      ],
      "planets",
      rect,
      0,
      0
    )
    expect(pages).toHaveLength(1)
    const small = pages[0]!.placements.find((p) => p.body?.name === "Small")!
    expect(small.centerXMm).toBeGreaterThan(
      rect.marginMm + 100 + PACK_GAP_MM - 1
    )
    expect(small.centerYMm).toBeLessThan(
      rect.marginMm + 100 + LABEL_HEIGHT_MM + PACK_GAP_MM
    )
  })

  it("spaces packed labels by estimated text width not just disk diameter", () => {
    const rect = printableRect("a4", "portrait", 10)
    const pages = layoutPack(
      [packItem("Titania", 5, "moons"), packItem("Makemake", 5, "moons")],
      "planets",
      rect,
      0,
      0
    )
    const [left, right] = pages[0]!.placements
    expect(left!.labelWidthMm).toBeGreaterThanOrEqual(MIN_LABEL_WIDTH_MM)
    expect(left!.labelWidthMm).toBeGreaterThan(left!.diameterMm)
    const leftEdge = left!.centerXMm + left!.labelWidthMm! / 2
    const rightEdge = right!.centerXMm - right!.labelWidthMm! / 2
    expect(rightEdge - leftEdge).toBeGreaterThanOrEqual(PACK_GAP_MM)
  })
})

describe("estimateLabelWidthMm", () => {
  it("is at least MIN_LABEL_WIDTH_MM for short names", () => {
    expect(estimateLabelWidthMm("Io", "1 mm")).toBeGreaterThanOrEqual(
      MIN_LABEL_WIDTH_MM
    )
  })
})

describe("computeDiskTiles", () => {
  it("produces contiguous tile centers across columns with zero overlap", () => {
    const rect = printableRect("a4", "portrait", 10)
    const jupiter = body("599", "Jupiter", 139822)
    const diameterMm = 250
    const { pages, cols } = computeDiskTiles(
      jupiter,
      diameterMm,
      rect,
      "planets",
      "Jupiter",
      "25 cm",
      "body_tile",
      0,
      0
    )
    expect(cols).toBeGreaterThan(1)
    const row0 = pages.filter((p) => p.placements[0]?.tileRow === 0)
    const col0 = row0.find((p) => p.placements[0]?.tileCol === 0)!
    const col1 = row0.find((p) => p.placements[0]?.tileCol === 1)!
    expect(
      Math.abs(col1.placements[0]!.centerXMm - col0.placements[0]!.centerXMm)
    ).toBe(rect.printableWidthMm)
  })

  it("steps tile centers by printable width minus overlap", () => {
    const rect = printableRect("a4", "portrait", 10)
    const overlap = 20
    const jupiter = body("599", "Jupiter", 139822)
    const diameterMm = 250
    const { pages, cols } = computeDiskTiles(
      jupiter,
      diameterMm,
      rect,
      "planets",
      "Jupiter",
      "25 cm",
      "body_tile",
      0,
      overlap
    )
    expect(cols).toBeGreaterThan(1)
    const row0 = pages.filter((p) => p.placements[0]?.tileRow === 0)
    const col0 = row0.find((p) => p.placements[0]?.tileCol === 0)!
    const col1 = row0.find((p) => p.placements[0]?.tileCol === 1)!
    expect(
      Math.abs(col1.placements[0]!.centerXMm - col0.placements[0]!.centerXMm)
    ).toBe(rect.printableWidthMm - overlap)
  })

  it("skips blank corner tiles and records coverage and neighbors", () => {
    const rect = printableRect("a4", "portrait", 10)
    const jupiter = body("599", "Jupiter", 139822)
    const { pages, rows, cols } = computeDiskTiles(
      jupiter,
      270,
      rect,
      "planets",
      "Jupiter",
      "27 cm",
      "body_tile",
      0,
      0
    )
    expect(rows).toBe(2)
    expect(cols).toBe(2)
    expect(pages.length).toBeLessThan(rows * cols)
    const keys = pages.map(
      (page) => `${page.placements[0]?.tileRow}:${page.placements[0]?.tileCol}`
    )
    expect(keys).not.toContain("1:1")
    const origin = pages.find(
      (page) =>
        page.placements[0]?.tileRow === 0 && page.placements[0]?.tileCol === 0
    )
    expect(origin?.placements[0]?.tileNeighbors).toEqual({
      right: "R1C2",
      bottom: "R2C1",
    })
    expect(origin?.placements[0]?.tileCoverage).toBe("partial")
    expect(
      pages.every((page) => page.placements[0]?.clipTopMm === rect.marginMm + 9)
    ).toBe(true)
  })

  it("marks interior tiles as fully inside the disk", () => {
    const rect = printableRect("a4", "portrait", 10)
    const sun = body("10", "Sun", 1_391_400, "star")
    const { pages, rows, cols } = computeDiskTiles(
      sun,
      2000,
      rect,
      "sun",
      "Sun",
      "2 m",
      "sun_tile",
      0,
      0
    )
    expect(pages.length).toBeLessThan(rows * cols)
    expect(
      pages.some((page) => page.placements[0]?.tileCoverage === "full")
    ).toBe(true)
    expect(
      pages.some((page) => page.placements[0]?.tileCoverage === "partial")
    ).toBe(true)
  })

  it("insets packing bounds on edges that meet a neighboring tile", () => {
    const rect = printableRect("a4", "portrait", 10)
    const sun = body("10", "Sun", 1_391_400, "star")
    const { pages } = computeDiskTiles(
      sun,
      2000,
      rect,
      "sun",
      "Sun",
      "2 m",
      "sun_tile",
      0,
      20
    )
    const withLeft = pages.find(
      (page) => page.placements[0]?.tileNeighbors?.left
    )
    expect(withLeft).toBeDefined()
    const tile = withLeft!.placements[0]!
    const bounds = packingBoundsForPlacement(tile, {
      x: rect.marginMm,
      y: rect.marginMm,
      w: rect.printableWidthMm,
      h: rect.printableHeightMm,
    })
    expect(bounds.x).toBeCloseTo((tile.clipLeftMm ?? 0) + 20, 5)
  })

  it("may require more tiles with overlap than without", () => {
    const rect = printableRect("a4", "portrait", 10)
    const jupiter = body("599", "Jupiter", 139822)
    const diameterMm = 360
    const withoutOverlap = computeDiskTiles(
      jupiter,
      diameterMm,
      rect,
      "planets",
      "Jupiter",
      undefined,
      "body_tile",
      0,
      0
    )
    const withOverlap = computeDiskTiles(
      jupiter,
      diameterMm,
      rect,
      "planets",
      "Jupiter",
      undefined,
      "body_tile",
      0,
      20
    )
    expect(withOverlap.pages.length).toBeGreaterThanOrEqual(
      withoutOverlap.pages.length
    )
  })
})
