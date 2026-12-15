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
      "Tilt",
      "Seasons",
      "Day length",
    ])
  })

  it("lists teacher pages", () => {
    expect(groupLabels("Teachers")).toEqual(["Scale prints", "Classroom demos"])
  })

  it("lists interactive lessons", () => {
    expect(groupByLabel("Interactive lessons")?.items).toEqual([
      {
        to: "/lessons/seasons",
        label: "Seasons",
        search: {},
      },
      {
        to: "/lessons/scale",
        label: "Scale",
        disabled: true,
        badge: "Coming soon",
      },
    ])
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
