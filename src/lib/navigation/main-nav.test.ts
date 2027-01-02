import { describe, expect, it } from "vite-plus/test"

import { mainNav } from "./main-nav"

function groupByLabel(label: string) {
  const group = mainNav.find(
    (entry) => entry.kind === "group" && entry.label === label
  )
  if (!group || group.kind !== "group") return undefined
  return group
}

function groupLabels(label: string): string[] {
  return groupByLabel(label)?.items.map((item) => item.label) ?? []
}

describe("mainNav", () => {
  it("lists concept pages", () => {
    expect(groupLabels("Concepts")).toEqual([
      "Size",
      "Distance",
      "Orbits",
      "Tilt",
      "Seasons",
      "Moon phases",
      "Day length",
    ])
    expect(
      groupByLabel("Concepts")?.items.find((item) => item.label === "Orbits")
    ).toEqual({
      to: "/concepts/orbits",
      label: "Orbits",
      search: { labels: "on" },
    })
    expect(
      groupByLabel("Concepts")?.items.find((item) => item.label === "Seasons")
    ).toEqual({
      to: "/concepts/seasons",
      label: "Seasons",
      search: {},
    })
    expect(
      groupByLabel("Concepts")?.items.find(
        (item) => item.label === "Moon phases"
      )
    ).toEqual({
      to: "/concepts/moon-phases",
      label: "Moon phases",
      search: {},
    })
  })

  it("lists teacher pages", () => {
    expect(groupLabels("Teachers")).toEqual([
      "Activities",
      "Classroom demos",
      "Diagrams",
      "Worksheets",
    ])
  })

  it("lists Lessons as three expandable sequences", () => {
    const lessons = groupByLabel("Lessons")
    expect(lessons?.sections?.map((section) => section.label)).toEqual([
      "Earth, Sun, and Moon",
      "Scale and Motion",
      "Worlds of the Solar System",
    ])
    expect(lessons?.sections?.[0]?.items.map((item) => item.label)).toEqual([
      "Day and Night",
      "Axial Tilt",
      "Seasons",
      "Moon Phases",
      "Eclipses",
    ])
    expect(lessons?.sections?.[0]?.items.map((item) => item.number)).toEqual([
      1, 2, 3, 4, 5,
    ])
    expect(
      lessons?.sections?.[0]?.items.find((item) => item.label === "Seasons")
    ).toEqual({
      to: "/lessons/seasons",
      label: "Seasons",
      number: 3,
      search: {},
    })
    expect(
      lessons?.sections?.[0]?.items.find((item) => item.label === "Moon Phases")
    ).toEqual({
      to: "/lessons/moon-phases",
      label: "Moon Phases",
      number: 4,
      search: {},
    })
    expect(lessons?.sections?.[1]?.items).toEqual([
      {
        to: "#scale-and-motion",
        label: "Coming soon",
        disabled: true,
        badge: "Coming soon",
      },
    ])
    expect(lessons?.sections?.[2]?.items).toEqual([
      {
        to: "#worlds-of-the-solar-system",
        label: "Coming soon",
        disabled: true,
        badge: "Coming soon",
      },
    ])
    expect(groupByLabel("Interactive lessons")).toBeUndefined()
  })

  it("lists planets and dwarf planets outward from the Sun", () => {
    expect(groupLabels("Planets")).toEqual([
      "Mercury",
      "Venus",
      "Earth",
      "Mars",
      "Jupiter",
      "Saturn",
      "Uranus",
      "Neptune",
    ])
    expect(groupLabels("Dwarf planets")).toEqual([
      "Ceres",
      "Pluto",
      "Haumea",
      "Makemake",
      "Eris",
    ])
  })
})
