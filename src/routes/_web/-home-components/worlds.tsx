import { Link } from "@tanstack/react-router"

import { SYSTEM_REGISTRY } from "@/lib/solar-system/systems/system-registry"

import { HomeDisk } from "./home-disk"

const planets = SYSTEM_REGISTRY.filter((entry) => entry.hostKind === "planet")
const dwarfs = SYSTEM_REGISTRY.filter((entry) => entry.hostKind === "dwarf")

function WorldLink({
  name,
  slug,
  kind,
}: {
  name: string
  slug: (typeof SYSTEM_REGISTRY)[number]["slug"]
  kind: "planet" | "dwarf"
}) {
  return (
    <Link
      to="/solar-system/systems/$systemId"
      params={{ systemId: slug }}
      className="group flex flex-col items-center gap-2 rounded-2xl px-2 py-3 text-center transition-colors hover:bg-muted/70"
    >
      <span className="flex size-16 items-center justify-center overflow-visible sm:size-20">
        <HomeDisk
          name={name}
          kind={kind}
          className="size-full max-h-full max-w-full drop-shadow-md transition-transform duration-300 group-hover:scale-110"
        />
      </span>
      <span className="font-heading text-sm tracking-wide">{name}</span>
    </Link>
  )
}

export const WorldsSection = () => {
  return (
    <section id="worlds" className="container px-4 py-20 sm:py-28 lg:px-8">
      <h2 className="mb-2 text-center text-lg tracking-wider text-link">
        Worlds
      </h2>
      <h2 className="mb-4 text-center font-heading text-3xl font-semibold tracking-tight md:text-4xl">
        Visit a planet or dwarf planet
      </h2>
      <h3 className="mx-auto mb-10 max-w-2xl text-center text-xl text-muted-foreground">
        Open a world to see its moons, orbits, and facts.
      </h3>

      <div className="mx-auto grid max-w-5xl grid-cols-4 gap-2 sm:grid-cols-8 sm:gap-3">
        {planets.map((entry) => (
          <WorldLink
            key={entry.slug}
            name={entry.name}
            slug={entry.slug}
            kind="planet"
          />
        ))}
      </div>

      <div className="mx-auto mt-8 grid max-w-3xl grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3">
        {dwarfs.map((entry) => (
          <WorldLink
            key={entry.slug}
            name={entry.name}
            slug={entry.slug}
            kind="dwarf"
          />
        ))}
      </div>
    </section>
  )
}
