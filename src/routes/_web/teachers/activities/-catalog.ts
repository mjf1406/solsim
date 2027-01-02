export type Activity = {
  id: string
  title: string
  topic: string
  summary: string
}

export const ACTIVITIES: readonly Activity[] = [
  {
    id: "scale-prints",
    title: "Scale prints",
    topic: "Solar System",
    summary:
      "Choose a real-world size for the Sun and print planets to scale on your chosen paper — outline spheres for coloring or full art to hang up.",
  },
  {
    id: "walk-the-solar-system",
    title: "Walk the Solar System",
    topic: "Solar System",
    summary:
      "Pick a walking space and last stop, choose whether sizes match the distances, and print a walk guide plus stop cards.",
  },
]

export function activityById(id: string): Activity | undefined {
  return ACTIVITIES.find((activity) => activity.id === id)
}
