import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Link } from "@tanstack/react-router"

interface TeacherResourceProps {
  title: string
  description: string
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
    to: "/teachers/scale-prints",
  },
  {
    title: "Classroom demos",
    description:
      "Flashlight and heater setups that show direct and indirect sunlight, with the distance kept the same.",
    to: "/teachers/classroom-demos",
  },
  {
    title: "Diagrams",
    description:
      "Download lesson diagrams, planet art, and animations as images or video for slides and worksheets.",
    to: "/teachers/diagrams",
  },
  {
    title: "Worksheets",
    description:
      "Black-and-white print sheets that check the same ideas students learned on the site, with answer keys for teachers.",
    to: "/teachers/worksheets",
  },
]

export const TeachersSection = () => {
  return (
    <section id="teachers" className="container py-24 sm:py-32">
      <h2 className="mb-2 text-center text-lg tracking-wider text-primary">
        Teachers
      </h2>

      <h2 className="mb-4 text-center text-3xl font-bold md:text-4xl">
        Classroom materials
      </h2>
      <h3 className="mx-auto mb-8 text-center text-xl text-muted-foreground md:w-1/2">
        Printouts and short demos that pair with the interactive models—same
        concepts, ready for off-screen learning.
      </h3>

      <div className="mx-auto grid w-full gap-4 sm:grid-cols-2 lg:w-[80%] lg:grid-cols-2">
        {resourceList.map(({ title, description, to }) => (
          <Card
            key={title}
            asChild
            className="h-full bg-muted/60 transition-shadow hover:shadow-lg dark:bg-card"
          >
            <Link to={to}>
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
