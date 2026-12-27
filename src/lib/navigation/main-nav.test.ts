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
      "Scale prints",
      "Classroom demos",
      "Diagrams",
      "Worksheets",
    ])
  })

  it("lists a Lessons group with the seasons and moon phases lessons", () => {
    expect(groupLabels("Lessons")).toEqual(["Seasons", "Moon phases"])
    expect(
      groupByLabel("Lessons")?.items.find((item) => item.label === "Seasons")
    ).toEqual({
      to: "/lessons/seasons",
      label: "Seasons",
      search: {},
    })
    expect(
      groupByLabel("Lessons")?.items.find(
        (item) => item.label === "Moon phases"
      )
    ).toEqual({
      to: "/lessons/moon-phases",
      label: "Moon phases",
      search: {},
    })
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
