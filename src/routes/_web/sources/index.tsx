import { createFileRoute, Link } from "@tanstack/react-router"

import { SourcesList } from "@/components/citations/sources-list"
import { TEACHING_SIMPLIFICATIONS } from "@/lib/citations/concept-sources"
import { CITATION_GROUPS, citationIdsInGroup } from "@/lib/citations/registry"

import { FooterSection } from "../-home-components/footer"

export const Route = createFileRoute("/_web/sources/")({
  component: SourcesPage,
})

function SourcesPage() {
  return (
    <div className="mx-auto flex w-full flex-col items-stretch">
      <article className="w-full max-w-3xl self-center px-6 pt-6 pb-14 lg:px-8">
        <header className="mb-10 space-y-2">
          <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
            Sources
          </h1>
          <p className="leading-relaxed text-muted-foreground">
            Science facts, diagrams, and classroom models on SolSim are tied to
            NASA, JPL, and other classroom-trusted references. Students can keep
            exploring. Teachers and families can open any source below.
          </p>
        </header>

        <div className="space-y-10">
          {CITATION_GROUPS.map((group) => {
            const citationIds = citationIdsInGroup(group.id)
            if (citationIds.length === 0) return null
            return (
              <section key={group.id} className="space-y-3">
                <h2 className="font-heading text-2xl font-semibold tracking-tight">
                  {group.title}
                </h2>
                <SourcesList citationIds={citationIds} showAllLink={false} />
              </section>
            )
          })}

          <section className="space-y-3">
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              Teaching models and simplifications
            </h2>
            <p className="leading-relaxed text-muted-foreground">
              Some classroom models round a number or enlarge a small angle so
              the idea is easier to see. These notes name those choices.
            </p>
            <dl className="space-y-4">
              {TEACHING_SIMPLIFICATIONS.map((item) => (
                <div key={item.title}>
                  <dt className="font-medium">{item.title}</dt>
                  <dd className="mt-1 leading-relaxed text-muted-foreground">
                    {item.detail}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <p className="text-sm text-muted-foreground">
            Art credits and how the simulation is built are on the{" "}
            <Link
              to="/about"
              className="text-link underline underline-offset-2"
            >
              About
            </Link>{" "}
            page.
          </p>
        </div>
      </article>
      <FooterSection layout="narrow" />
    </div>
  )
}
