import { describe, expect, it } from "vite-plus/test"

import { mainNav } from "./main-nav"

function groupLabels(label: string): string[] {
  const group = mainNav.find(
    (entry) => entry.kind === "group" && entry.label === label
  )
  if (!group || group.kind !== "group") return []
  return group.items.map((item) => item.label)
}

describe("mainNav", () => {
  it("links to the tilt page", () => {
    expect(mainNav).toContainEqual({
      kind: "link",
      to: "/solar-system/tilt",
      label: "Tilt",
      search: {},
    })
  })

  it("links to the day length page", () => {
    expect(mainNav).toContainEqual({
      kind: "link",
      to: "/solar-system/day-length",
      label: "Day length",
      search: {},
    })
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
