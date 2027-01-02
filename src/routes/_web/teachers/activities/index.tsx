import { createFileRoute, Link } from "@tanstack/react-router"

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

import { FooterSection } from "../../-home-components/footer"
import { ACTIVITIES, type Activity } from "./-catalog"

function ActivityCardBody({ activity }: { activity: Activity }) {
  return (
    <CardHeader>
      <p className="text-xs font-medium tracking-wide text-muted-foreground">
        {activity.topic}
      </p>
      <CardTitle>{activity.title}</CardTitle>
      <CardDescription>{activity.summary}</CardDescription>
    </CardHeader>
  )
}

export const Route = createFileRoute("/_web/teachers/activities/")({
  component: ActivitiesIndexPage,
})

function ActivitiesIndexPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col items-stretch gap-8">
      <article className="w-full space-y-8 px-0 pt-2 pb-14">
        <header className="space-y-3">
          <p className="font-heading text-sm font-medium tracking-wide text-muted-foreground">
            Teachers
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
            Activities
          </h1>
          <p className="max-w-2xl leading-relaxed text-muted-foreground">
            Hands-on printouts for after students have used the interactive
            models. Each activity is a classroom task you can set up with paper
            and the materials already in the room.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2">
          {ACTIVITIES.map((activity) => (
            <Card
              key={activity.id}
              asChild
              className="h-full bg-muted/60 transition-shadow hover:shadow-lg dark:bg-card"
            >
              {activity.id === "walk-the-solar-system" ? (
                <Link to="/teachers/activities/walk-the-solar-system">
                  <ActivityCardBody activity={activity} />
                </Link>
              ) : (
                <Link
                  to="/teachers/activities/$activityId"
                  params={{ activityId: activity.id }}
                >
                  <ActivityCardBody activity={activity} />
                </Link>
              )}
            </Card>
          ))}
        </div>
      </article>
      <FooterSection />
    </div>
  )
}
