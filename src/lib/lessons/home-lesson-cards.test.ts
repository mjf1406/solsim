import { describe, expect, it } from "vite-plus/test"

import { catalogItemById } from "@/lib/export/catalog"

import { HOME_LESSON_CARDS } from "./home-lesson-cards"
import { EARTH_SUN_MOON_LESSONS } from "./sequence"

describe("home lesson cards", () => {
  it("lists every Earth, Sun, and Moon lesson in sequence", () => {
    expect(HOME_LESSON_CARDS.map((card) => card.to)).toEqual(
      EARTH_SUN_MOON_LESSONS.map((lesson) => lesson.to)
    )
    expect(HOME_LESSON_CARDS.map((card) => card.number)).toEqual([
      1, 2, 3, 4, 5,
    ])
    expect(HOME_LESSON_CARDS.map((card) => card.title)).toEqual(
      EARTH_SUN_MOON_LESSONS.map((lesson) => lesson.label)
    )
  })

  it("uses a catalog preview for every lesson card", () => {
    for (const card of HOME_LESSON_CARDS) {
      expect(catalogItemById(card.catalogId), card.to).toBeDefined()
      expect(card.description.length).toBeGreaterThan(0)
    }
  })

  it("does not say the Moon changes shape", () => {
    const moonCard = HOME_LESSON_CARDS.find(
      (card) => card.to === "/lessons/moon-phases"
    )
    expect(moonCard?.description.toLowerCase()).not.toContain("changes shape")
  })
})
