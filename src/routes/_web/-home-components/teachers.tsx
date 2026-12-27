import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Icon } from "@/components/ui/icon"
import { Link } from "@tanstack/react-router"
import { icons } from "lucide-react"

interface TeacherResourceProps {
  title: string
  description: string
  icon: keyof typeof icons
  to:
    | "/teachers/scale-prints"
    | "/teachers/classroom-demos"
    | "/teachers/diagrams"
    | "/teachers/worksheets"
}

const resourceList: TeacherResourceProps[] = [
  {
    title: "Scale prints",
    description:
      "Print planets, moons, and the Sun to scale on standard paper—ready for classroom walls and hands-on comparison.",
    icon: "Printer",
    to: "/teachers/scale-prints",
  },
  {
    title: "Classroom demos",
    description:
      "Flashlight and heater setups that show direct and indirect sunlight, with the distance kept the same.",
    icon: "Flashlight",
    to: "/teachers/classroom-demos",
  },
  {
    title: "Diagrams",
    description:
      "Download lesson diagrams, planet art, and animations as images or video for slides and worksheets.",
    icon: "Images",
    to: "/teachers/diagrams",
  },
  {
    title: "Worksheets",
    description:
      "Black-and-white print sheets that check the same ideas students learned on the site, with answer keys for teachers.",
    icon: "FileText",
    to: "/teachers/worksheets",
  },
]

export const TeachersSection = () => {
  return (
    <section id="teachers" className="container px-4 py-20 sm:py-28 lg:px-8">
      <h2 className="mb-2 text-center text-lg tracking-wider text-link">
        Teachers
      </h2>

      <h2 className="mb-4 text-center font-heading text-3xl font-semibold tracking-tight md:text-4xl">
        Classroom materials
      </h2>
      <h3 className="mx-auto mb-8 text-center text-xl text-muted-foreground md:w-1/2">
        Printouts and short demos that pair with the interactive models—same
        concepts, ready for off-screen learning.
      </h3>

      <div className="mx-auto grid w-full gap-4 sm:grid-cols-2 lg:w-[80%] lg:grid-cols-2">
        {resourceList.map(({ title, description, icon, to }) => (
          <Card
            key={title}
            asChild
            className="h-full bg-muted/60 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:ring-primary/25 dark:bg-card"
          >
            <Link to={to}>
              <CardHeader className="flex flex-row items-start gap-4">
                <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-primary/20 ring-8 ring-primary/10">
                  <Icon
                    name={icon}
                    color="var(--primary)"
                    size={24}
                    className="text-primary"
                  />
                </span>
                <span className="min-w-0">
                  <CardTitle>{title}</CardTitle>
                  <CardDescription className="mt-1.5">
                    {description}
                  </CardDescription>
                </span>
              </CardHeader>
            </Link>
          </Card>
        ))}
      </div>
    </section>
  )
}
