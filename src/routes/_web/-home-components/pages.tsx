import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Link } from "@tanstack/react-router"

import { DAY_LENGTH_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/solar-system/day-length/-url-search"
import { SIZE_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/solar-system/size/-url-search"
import { DISTANCE_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/solar-system/distance/-url-search"
import { TILT_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/solar-system/tilt/-url-search"
import { SEASONS_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/solar-system/seasons/-url-search"
import { MOON_PHASES_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/solar-system/moon-phases/-url-search"
import { ORBITS_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/solar-system/orbits/-url-search"

interface LearningPageProps {
  title: string
  description: string
  to:
    | "/solar-system/size"
    | "/solar-system/distance"
    | "/solar-system/orbits"
    | "/solar-system/tilt"
    | "/solar-system/seasons"
    | "/solar-system/moon-phases"
    | "/solar-system/day-length"
  search:
    | typeof SIZE_PAGE_DEFAULT_LINK_SEARCH
    | typeof DISTANCE_PAGE_DEFAULT_LINK_SEARCH
    | typeof ORBITS_PAGE_DEFAULT_LINK_SEARCH
    | typeof TILT_PAGE_DEFAULT_LINK_SEARCH
    | typeof SEASONS_PAGE_DEFAULT_LINK_SEARCH
    | typeof MOON_PHASES_PAGE_DEFAULT_LINK_SEARCH
    | typeof DAY_LENGTH_PAGE_DEFAULT_LINK_SEARCH
}

const pageList: LearningPageProps[] = [
  {
    title: "Solar System Size",
    description:
      "Compare planets, moons, and the Sun at different scales to build intuition for sizes.",
    to: "/solar-system/size",
    search: SIZE_PAGE_DEFAULT_LINK_SEARCH,
  },
  {
    title: "Solar System Distance",
    description:
      "Explore how far apart objects are and how distance scales change what you notice.",
    to: "/solar-system/distance",
    search: DISTANCE_PAGE_DEFAULT_LINK_SEARCH,
  },
  {
    title: "Solar System Orbits",
    description:
      "See planet orbits to scale, compare round and stretched paths, and watch how long each year lasts.",
    to: "/solar-system/orbits",
    search: ORBITS_PAGE_DEFAULT_LINK_SEARCH,
  },
  {
    title: "Axial tilt",
    description: "Compare how far each world leans.",
    to: "/solar-system/tilt",
    search: TILT_PAGE_DEFAULT_LINK_SEARCH,
  },
  {
    title: "Seasons",
    description:
      "Follow Earth's year and see why tilt, not distance, changes the seasons.",
    to: "/solar-system/seasons",
    search: SEASONS_PAGE_DEFAULT_LINK_SEARCH,
  },
  {
    title: "Moon phases",
    description:
      "See why the Moon looks new, crescent, quarter, gibbous, and full as it goes around Earth.",
    to: "/solar-system/moon-phases",
    search: MOON_PHASES_PAGE_DEFAULT_LINK_SEARCH,
  },
  {
    title: "Day length",
    description:
      "Compare how long each world takes to spin, from real time to a faster clock.",
    to: "/solar-system/day-length",
    search: DAY_LENGTH_PAGE_DEFAULT_LINK_SEARCH,
  },
]

export const PagesSection = () => {
  return (
    <section id="pages" className="container py-24 sm:py-32">
      <h2 className="mb-2 text-center text-lg tracking-wider text-primary">
        Learn
      </h2>

      <h2 className="mb-4 text-center text-3xl font-bold md:text-4xl">
        Choose what to learn
      </h2>
      <h3 className="mx-auto mb-8 text-center text-xl text-muted-foreground md:w-1/2">
        From interactive models to leveled texts, choose how to learn about the
        Solar System.
      </h3>

      <div className="mx-auto grid w-full gap-4 sm:grid-cols-2 lg:w-[70%]">
        {pageList.map(({ title, description, to, search }) => (
          <Card
            key={title}
            asChild
            className="h-full bg-muted/60 transition-shadow hover:shadow-lg dark:bg-card"
          >
            <Link to={to} search={search}>
              <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
            </Link>
          </Card>
        ))}
      </div>
    </section>
  )
}
