import { describe, expect, it } from "vite-plus/test"

import {
  bodyFitsOnDistancePage,
  convertGiven,
  distanceFitReport,
  distancePaperLandscape,
  distanceScalesFor,
  distanceWorksheetRows,
  packSizePlanets,
  resolveDistanceScale,
  sigFigs,
  sizePaperLandscape,
  sizeWorksheetRows,
  type ScaleWorksheetBody,
} from "./-scale-math"

const BODIES: ScaleWorksheetBody[] = [
  { name: "Sun", diameterKm: 1_391_400, semiMajorAxisAu: 0, dwarf: false },
  {
    name: "Mercury",
    diameterKm: 4879.4,
    semiMajorAxisAu: 0.3870984454744444,
    dwarf: false,
  },
  {
    name: "Venus",
    diameterKm: 12_103.6,
    semiMajorAxisAu: 0.7233315926243646,
    dwarf: false,
  },
  {
    name: "Earth",
    diameterKm: 12_756,
    semiMajorAxisAu: 0.9991329956272619,
    dwarf: false,
  },
  {
    name: "Mars",
    diameterKm: 6779,
    semiMajorAxisAu: 1.52363133351809,
    dwarf: false,
  },
  {
    name: "Jupiter",
    diameterKm: 139_822,
    semiMajorAxisAu: 5.202687721105246,
    dwarf: false,
  },
  {
    name: "Saturn",
    diameterKm: 116_464,
    semiMajorAxisAu: 9.544435866418237,
    dwarf: false,
  },
  {
    name: "Uranus",
    diameterKm: 50_724,
    semiMajorAxisAu: 19.27582377961679,
    dwarf: false,
  },
  {
    name: "Neptune",
    diameterKm: 49_244,
    semiMajorAxisAu: 30.09921537580294,
    dwarf: false,
  },
  {
    name: "Pluto",
    diameterKm: 2376.6,
    semiMajorAxisAu: 39.4892172633571,
    dwarf: true,
  },
]

function givenNumber(given: string): number {
  return Number(given.split(" ")[0])
}

describe("size worksheet conversions", () => {
  it("converts every metric given value back to the printed millimetre answer", () => {
    const rows = sizeWorksheetRows(BODIES, "metric")
    expect(rows).toHaveLength(9)
    expect(rows[0]?.worked).toBe(true)
    expect(rows[1]?.worked).toBe(true)
    expect(rows[2]?.worked).toBe(false)
    for (const row of rows) {
      const converted = convertGiven(givenNumber(row.given), row.factor)
      expect(converted).toBeCloseTo(row.answerValue, 5)
      expect(row.answer.endsWith(" mm")).toBe(true)
    }
    expect(rows.find((row) => row.name === "Sun")?.given).toMatch(/ m$/)
    expect(rows.find((row) => row.name === "Mercury")?.given).toMatch(/ dm$/)
    expect(rows.find((row) => row.name === "Jupiter")?.given).toMatch(/ km$/)
  })

  it("converts every imperial given value back to the printed inch answer", () => {
    const rows = sizeWorksheetRows(BODIES, "imperial")
    for (const row of rows) {
      const converted = convertGiven(givenNumber(row.given), row.factor)
      expect(Math.round(converted * 10) / 10).toBeCloseTo(row.answerValue, 6)
      expect(row.answer.endsWith(" in")).toBe(true)
    }
  })

  it("fits all eight planet circles beside the Sun edge on A4 and Letter", () => {
    const rows = sizeWorksheetRows(BODIES, "metric")
    for (const paperId of ["a4", "letter"] as const) {
      const packed = packSizePlanets(rows, sizePaperLandscape(paperId))
      expect(packed.fits, paperId).toBe(true)
      expect(packed.placements).toHaveLength(8)
    }
  })
})

describe("scale worksheet paper", () => {
  it("uses landscape paper for the size and distance sheets", () => {
    for (const paperId of ["a4", "letter"] as const) {
      const paper = sizePaperLandscape(paperId)
      expect(paper.widthMm).toBeGreaterThan(paper.heightMm)
    }
    for (const paperId of ["a3", "tabloid"] as const) {
      const paper = distancePaperLandscape(paperId)
      expect(paper.widthMm).toBeGreaterThan(paper.heightMm)
    }
  })
})

describe("distance worksheet scale and fit", () => {
  it("keeps Neptune on A3 at 1 cm = 1 AU, including Pluto", () => {
    const scale = distanceScalesFor("metric")[0]!
    const rows = distanceWorksheetRows(
      BODIES,
      scale,
      distancePaperLandscape("a3")
    )
    const report = distanceFitReport(rows)
    expect(report.every((item) => item.fits)).toBe(true)
    expect(rows.find((row) => row.name === "Pluto")?.dwarf).toBe(true)
    expect(rows.find((row) => row.name === "Sun")?.distance).toBeNull()
  })

  it("reports Neptune off the page at 1 mm = 10,000,000 km on A3", () => {
    const scale = distanceScalesFor("metric")[1]!
    const rows = distanceWorksheetRows(
      BODIES,
      scale,
      distancePaperLandscape("a3")
    )
    const neptune = rows.find((row) => row.name === "Neptune")
    expect(neptune?.fits).toBe(false)
    expect(neptune?.missMm).toBeGreaterThan(30)
    expect(neptune?.missMm).toBeLessThan(70)
    const mercury = rows.find((row) => row.name === "Mercury")
    expect(mercury?.fits).toBe(true)
  })

  it("converts distance givens back to the rounded answer", () => {
    const scale = resolveDistanceScale("metric", "cm-au", 0)
    const rows = distanceWorksheetRows(
      BODIES,
      scale,
      distancePaperLandscape("a3")
    )
    for (const row of rows) {
      if (!row.distance) continue
      const converted = convertGiven(
        givenNumber(row.distance.given),
        row.distance.factor
      )
      expect(Math.round(converted * 10) / 10).toBeCloseTo(
        row.distance.answerValue,
        5
      )
      const diameter = convertGiven(
        givenNumber(row.diameter.given),
        row.diameter.factor
      )
      expect(sigFigs(diameter, 2)).toBeCloseTo(row.diameter.answerValue, 8)
    }
  })

  it("marks a body that runs past the right margin", () => {
    const paper = distancePaperLandscape("a3")
    const fit = bodyFitsOnDistancePage(500, 1, paper)
    expect(fit.fits).toBe(false)
    expect(fit.missMm).toBeGreaterThan(0)
  })
})
