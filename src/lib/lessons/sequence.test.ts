import { describe, expect, it } from "vite-plus/test"

import {
  EARTH_SUN_MOON_LESSONS,
  LESSON_SEQUENCES,
  homeButtonLabel,
  lessonFinishLinks,
  nextLessonButtonLabel,
  sandboxButtonLabel,
  sequenceForPath,
} from "./sequence"

describe("lesson sequence", () => {
  it("keeps Earth, Sun, and Moon as the first sequence", () => {
    expect(LESSON_SEQUENCES.map((sequence) => sequence.label)).toEqual([
      "Earth, Sun, and Moon",
      "Scale and Motion",
      "Worlds of the Solar System",
    ])
    expect(EARTH_SUN_MOON_LESSONS.map((lesson) => lesson.to)).toEqual([
      "/lessons/day-and-night",
      "/lessons/axial-tilt",
      "/lessons/seasons",
      "/lessons/moon-phases",
      "/lessons/eclipses",
    ])
    expect(EARTH_SUN_MOON_LESSONS.map((lesson) => lesson.label)).toEqual([
      "Day and Night",
      "Axial Tilt",
      "Seasons",
      "Moon Phases",
      "Eclipses",
    ])
  })

  it("marks the later sequences as coming soon", () => {
    expect(LESSON_SEQUENCES[1]?.comingSoon).toBe(true)
    expect(LESSON_SEQUENCES[1]?.lessons).toEqual([])
    expect(LESSON_SEQUENCES[2]?.comingSoon).toBe(true)
    expect(LESSON_SEQUENCES[2]?.lessons).toEqual([])
  })

  it("links each lesson to its sandbox and the next lesson", () => {
    expect(lessonFinishLinks("/lessons/day-and-night")).toEqual({
      sandboxTo: "/concepts/day-length",
      nextLessonTo: "/lessons/axial-tilt",
      homeTo: null,
      topic: "day and night",
      nextTopic: "axial tilt",
    })
    expect(lessonFinishLinks("/lessons/axial-tilt")).toEqual({
      sandboxTo: "/concepts/tilt",
      nextLessonTo: "/lessons/seasons",
      homeTo: null,
      topic: "axial tilt",
      nextTopic: "seasons",
    })
    expect(lessonFinishLinks("/lessons/seasons")).toEqual({
      sandboxTo: "/concepts/seasons",
      nextLessonTo: "/lessons/moon-phases",
      homeTo: null,
      topic: "seasons",
      nextTopic: "moon phases",
    })
    expect(lessonFinishLinks("/lessons/moon-phases")).toEqual({
      sandboxTo: "/concepts/moon-phases",
      nextLessonTo: "/lessons/eclipses",
      homeTo: null,
      topic: "moon phases",
      nextTopic: "eclipses",
    })
  })

  it("sends the last lesson home", () => {
    expect(lessonFinishLinks("/lessons/eclipses")).toEqual({
      sandboxTo: null,
      nextLessonTo: null,
      homeTo: "/",
      topic: "eclipses",
      nextTopic: null,
    })
  })

  it("names finish buttons after the lesson topic", () => {
    expect(sandboxButtonLabel("day and night")).toBe("Day and night sandbox")
    expect(sandboxButtonLabel("axial tilt")).toBe("Axial tilt sandbox")
    expect(nextLessonButtonLabel("seasons")).toBe("Learn about seasons")
    expect(nextLessonButtonLabel("moon phases")).toBe("Learn about moon phases")
    expect(homeButtonLabel()).toBe("Go home")
  })

  it("finds the sequence for a lesson path", () => {
    expect(sequenceForPath("/lessons/day-and-night")?.id).toBe("earth-sun-moon")
    expect(sequenceForPath("/lessons/eclipses")?.id).toBe("earth-sun-moon")
    expect(sequenceForPath("/concepts/tilt")).toBeNull()
  })
})
