import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Link } from "@tanstack/react-router"

import { DAY_LENGTH_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/concepts/day-length/-url-search"
import { SIZE_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/concepts/size/-url-search"
import { DISTANCE_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/concepts/distance/-url-search"
import { TILT_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/concepts/tilt/-url-search"
import { SEASONS_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/concepts/seasons/-url-search"
import { MOON_PHASES_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/concepts/moon-phases/-url-search"
import { ORBITS_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/concepts/orbits/-url-search"
import { HOME_LESSON_CARDS } from "@/lib/lessons/home-lesson-cards"
import { LESSON_DEFAULT_LINK_SEARCH } from "@/lib/lessons/url-search"
import type { LessonPath } from "@/lib/lessons/sequence"
import type { ExportData } from "@/lib/export/types"

import { HomeDiagram, useHomeExportData } from "./home-diagram"

interface ConceptPageProps {
  title: string
  description: string
  catalogId: string
  to:
    | "/concepts/size"
    | "/concepts/distance"
    | "/concepts/orbits"
    | "/concepts/tilt"
    | "/concepts/seasons"
    | "/concepts/moon-phases"
    | "/concepts/day-length"
  search:
    | typeof SIZE_PAGE_DEFAULT_LINK_SEARCH
    | typeof DISTANCE_PAGE_DEFAULT_LINK_SEARCH
    | typeof ORBITS_PAGE_DEFAULT_LINK_SEARCH
    | typeof TILT_PAGE_DEFAULT_LINK_SEARCH
    | typeof SEASONS_PAGE_DEFAULT_LINK_SEARCH
    | typeof MOON_PHASES_PAGE_DEFAULT_LINK_SEARCH
    | typeof DAY_LENGTH_PAGE_DEFAULT_LINK_SEARCH
}

const conceptList: ConceptPageProps[] = [
  {
    title: "Solar System Size",
    description:
      "Compare planets, moons, and the Sun at different scales to build intuition for sizes.",
    catalogId: "size-default",
    to: "/concepts/size",
    search: SIZE_PAGE_DEFAULT_LINK_SEARCH,
  },
  {
    title: "Solar System Distance",
    description:
      "Explore how far apart objects are and how distance scales change what you notice.",
    catalogId: "distance-default",
    to: "/concepts/distance",
    search: DISTANCE_PAGE_DEFAULT_LINK_SEARCH,
  },
  {
    title: "Solar System Orbits",
    description:
      "See planet orbits to scale, compare round and stretched paths, and watch how long each year lasts.",
    catalogId: "orbits-default",
    to: "/concepts/orbits",
    search: ORBITS_PAGE_DEFAULT_LINK_SEARCH,
  },
  {
    title: "Axial tilt",
    description: "Compare how far each world leans.",
    catalogId: "tilt-default",
    to: "/concepts/tilt",
    search: TILT_PAGE_DEFAULT_LINK_SEARCH,
  },
  {
    title: "Seasons",
    description:
      "Follow Earth's year and see why tilt, not distance, changes the seasons.",
    catalogId: "seasons-earth",
    to: "/concepts/seasons",
    search: SEASONS_PAGE_DEFAULT_LINK_SEARCH,
  },
  {
    title: "Moon phases",
    description:
      "See why the Moon looks new, crescent, quarter, gibbous, and full as it goes around Earth.",
    catalogId: "moon-overview",
    to: "/concepts/moon-phases",
    search: MOON_PHASES_PAGE_DEFAULT_LINK_SEARCH,
  },
  {
    title: "Day length",
    description:
      "Compare how long each world takes to spin, from real time to a faster clock.",
    catalogId: "day-length-default",
    to: "/concepts/day-length",
    search: DAY_LENGTH_PAGE_DEFAULT_LINK_SEARCH,
  },
]

function ConceptCard({
  title,
  description,
  catalogId,
  to,
  search,
  exportData,
}: ConceptPageProps & { exportData: ExportData | null }) {
  return (
    <Card
      asChild
      className="h-full bg-muted/60 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:ring-primary/25 dark:bg-card"
    >
      <Link to={to} search={search}>
        <span className="block px-4 pt-4">
          <HomeDiagram catalogId={catalogId} data={exportData} />
        </span>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription className="mt-1.5">{description}</CardDescription>
        </CardHeader>
      </Link>
    </Card>
  )
}

function LessonCard({
  title,
  description,
  catalogId,
  to,
  number,
  exportData,
}: {
  title: string
  description: string
  catalogId: string
  to: LessonPath
  number: number
  exportData: ExportData | null
}) {
  return (
    <Card
      asChild
      className="h-full bg-muted/60 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:ring-primary/25 dark:bg-card"
    >
      <Link to={to} search={LESSON_DEFAULT_LINK_SEARCH}>
        <span className="block px-4 pt-4">
          <HomeDiagram catalogId={catalogId} data={exportData} />
        </span>
        <CardHeader>
          <p className="text-xs font-medium tracking-wide text-muted-foreground">
            Lesson {number}
          </p>
          <CardTitle>{title}</CardTitle>
          <CardDescription className="mt-1.5">{description}</CardDescription>
        </CardHeader>
      </Link>
    </Card>
  )
}

export const PagesSection = () => {
  const exportData = useHomeExportData()

  return (
    <section id="pages" className="container px-4 py-20 sm:py-28 lg:px-8">
      <h2 className="mb-2 text-center text-lg tracking-wider text-link">
        Learn
      </h2>

      <h2 className="mb-4 text-center font-heading text-3xl font-semibold tracking-tight md:text-4xl">
        Choose what to learn
      </h2>
      <h3 className="mx-auto mb-8 text-center text-xl text-muted-foreground md:w-1/2">
        Start with a guided lesson, then explore the interactive models.
      </h3>

      <h3 className="mb-2 text-center font-heading text-xl font-semibold tracking-tight">
        Earth, Sun, and Moon
      </h3>
      <p className="mx-auto mb-4 max-w-xl text-center text-muted-foreground">
        Start here. Follow the lessons in order.
      </p>
      <div className="mx-auto grid w-full gap-4 sm:grid-cols-2 lg:w-[78%]">
        {HOME_LESSON_CARDS.map((page) => (
          <LessonCard key={page.to} {...page} exportData={exportData} />
        ))}
      </div>

      <h3 className="mt-12 mb-4 text-center font-heading text-xl font-semibold tracking-tight">
        Interactive models
      </h3>
      <div className="mx-auto grid w-full gap-4 sm:grid-cols-2 lg:w-[78%]">
        {conceptList.map((page) => (
          <ConceptCard key={page.title} {...page} exportData={exportData} />
        ))}
      </div>
    </section>
  )
}
