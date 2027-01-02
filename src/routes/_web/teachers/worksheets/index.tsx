import { createFileRoute, Link } from "@tanstack/react-router"

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

import { FooterSection } from "../../-home-components/footer"
import { WORKSHEETS } from "./-catalog"

export const Route = createFileRoute("/_web/teachers/worksheets/")({
  component: WorksheetsIndexPage,
})

function WorksheetsIndexPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col items-stretch gap-8">
      <article className="w-full space-y-8 px-0 pt-2 pb-14">
        <header className="space-y-3">
          <p className="font-heading text-sm font-medium tracking-wide text-muted-foreground">
            Teachers
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
            Worksheets
          </h1>
          <p className="max-w-2xl leading-relaxed text-muted-foreground">
            Print sheets for after students have used the interactive models.
            The topic sheets check ideas from one Learn topic. The scale sheets
            ask students to convert units, then draw the planets. Print the
            student pages, then print the answer key.
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="font-heading text-xl font-semibold">
            Hands-on scale worksheets
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card
              asChild
              className="h-full bg-muted/60 transition-shadow hover:shadow-lg dark:bg-card"
            >
              <Link to="/teachers/worksheets/planet-size">
                <CardHeader>
                  <p className="text-xs font-medium tracking-wide text-muted-foreground">
                    Size
                  </p>
                  <CardTitle>Planet size comparison</CardTitle>
                  <CardDescription>
                    Convert scaled diameters, then draw the planets with a
                    compass. A4 or Letter, landscape.
                  </CardDescription>
                </CardHeader>
              </Link>
            </Card>
            <Card
              asChild
              className="h-full bg-muted/60 transition-shadow hover:shadow-lg dark:bg-card"
            >
              <Link to="/teachers/worksheets/planet-distance">
                <CardHeader>
                  <p className="text-xs font-medium tracking-wide text-muted-foreground">
                    Distance
                  </p>
                  <CardTitle>Planet distance comparison</CardTitle>
                  <CardDescription>
                    Convert scaled distances and diameters, then draw the Solar
                    System. A3 or Tabloid, landscape.
                  </CardDescription>
                </CardHeader>
              </Link>
            </Card>
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          {WORKSHEETS.map((worksheet) => (
            <Card
              key={worksheet.id}
              asChild
              className="h-full bg-muted/60 transition-shadow hover:shadow-lg dark:bg-card"
            >
              <Link
                to="/teachers/worksheets/$worksheetId"
                params={{ worksheetId: worksheet.id }}
              >
                <CardHeader>
                  <p className="text-xs font-medium tracking-wide text-muted-foreground">
                    {worksheet.topic}
                  </p>
                  <CardTitle>{worksheet.title}</CardTitle>
                  <CardDescription>{worksheet.summary}</CardDescription>
                </CardHeader>
              </Link>
            </Card>
          ))}
        </div>
      </article>
      <FooterSection />
    </div>
  )
}
