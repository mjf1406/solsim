import { describe, expect, it } from "vite-plus/test"

import { catalogItemById } from "@/lib/export/catalog"

import { WORKSHEETS, worksheetById, worksheetQuestions } from "./-catalog"

describe("WORKSHEETS", () => {
  it("gives every worksheet a unique id", () => {
    const ids = WORKSHEETS.map((worksheet) => worksheet.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("lists the Learn topics, including every guided lesson", () => {
    expect(WORKSHEETS.map((worksheet) => worksheet.id)).toEqual([
      "size",
      "distance",
      "orbits",
      "day-and-night",
      "tilt",
      "seasons",
      "moon-phases",
      "eclipses",
      "day-length",
    ])
  })

  it("requires titles, figures, prompts, and answers", () => {
    for (const worksheet of WORKSHEETS) {
      expect(worksheet.title.length).toBeGreaterThan(0)
      expect(worksheet.topic.length).toBeGreaterThan(0)
      expect(worksheet.summary.length).toBeGreaterThan(0)
      expect(worksheet.pages.length).toBeGreaterThan(0)
      for (const page of worksheet.pages) {
        expect(page.figures.length).toBeGreaterThan(0)
        expect(page.questions.length).toBeGreaterThan(0)
        for (const figure of page.figures) {
          expect(catalogItemById(figure.catalogId)).toBeDefined()
        }
        for (const question of page.questions) {
          expect(question.id.length).toBeGreaterThan(0)
          expect(question.prompt.length).toBeGreaterThan(0)
          expect(question.answer.length).toBeGreaterThan(0)
        }
      }
      const ids = worksheetQuestions(worksheet).map((question) => question.id)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it("finds a worksheet by id", () => {
    expect(worksheetById("seasons")?.title).toBe("Seasons")
    expect(worksheetById("missing")).toBeUndefined()
  })
})
