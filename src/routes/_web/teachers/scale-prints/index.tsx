import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/_web/teachers/scale-prints/")({
  beforeLoad: () => {
    throw redirect({
      to: "/teachers/activities/$activityId",
      params: { activityId: "scale-prints" },
    })
  },
})
