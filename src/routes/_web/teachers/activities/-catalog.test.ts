import { describe, expect, it } from "vite-plus/test"

import { ACTIVITIES, activityById } from "./-catalog"

describe("ACTIVITIES", () => {
  it("gives every activity a unique id", () => {
    const ids = ACTIVITIES.map((activity) => activity.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("lists Scale prints", () => {
    expect(ACTIVITIES.map((activity) => activity.id)).toEqual(["scale-prints"])
    expect(ACTIVITIES[0]?.title).toBe("Scale prints")
  })

  it("requires titles, topics, and summaries", () => {
    for (const activity of ACTIVITIES) {
      expect(activity.title.length).toBeGreaterThan(0)
      expect(activity.topic.length).toBeGreaterThan(0)
      expect(activity.summary.length).toBeGreaterThan(0)
    }
  })

  it("finds an activity by id", () => {
    expect(activityById("scale-prints")?.title).toBe("Scale prints")
    expect(activityById("missing")).toBeUndefined()
  })
})
