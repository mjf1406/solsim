import { createFileRoute, Link } from "@tanstack/react-router"

import { SourcesList } from "@/components/citations/sources-list"
import { Button } from "@/components/ui/button"
import { DAY_AND_NIGHT_LESSON_DEFAULT_LINK_SEARCH } from "@/routes/_app/lessons/day-and-night/-url-search"
import { ECLIPSES_LESSON_DEFAULT_LINK_SEARCH } from "@/routes/_app/lessons/eclipses/-url-search"
import { MOON_PHASES_LESSON_DEFAULT_LINK_SEARCH } from "@/routes/_app/lessons/moon-phases/-url-search"
import { SEASONS_LESSON_DEFAULT_LINK_SEARCH } from "@/routes/_app/lessons/seasons/-url-search"

import { FooterSection } from "../../-home-components/footer"

export const Route = createFileRoute("/_web/teachers/classroom-demos/")({
  component: ClassroomDemosPage,
})

function ClassroomDemosPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col items-stretch gap-8">
      <article className="w-full space-y-10 px-0 pt-2 pb-14">
        <header className="space-y-3">
          <p className="font-heading text-sm font-medium tracking-wide text-muted-foreground">
            Teachers
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
            Classroom demos
          </h1>
          <p className="max-w-2xl leading-relaxed text-muted-foreground">
            Short setups you can run in class before or after the Earth, Sun,
            and Moon lessons. Use a lamp as the Sun. Never look at the lamp, and
            never look at the real Sun without certified eclipse glasses.
          </p>
        </header>

        <section className="space-y-6">
          <div className="space-y-2">
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              Day and night: a spinning Earth
            </h2>
            <p className="max-w-2xl leading-relaxed text-muted-foreground">
              The Sun lights one half of Earth. Earth spins west to east, so a
              place moves from day into night.
            </p>
            <Button asChild>
              <Link
                to="/lessons/day-and-night"
                search={DAY_AND_NIGHT_LESSON_DEFAULT_LINK_SEARCH}
              >
                Open the day and night lesson
              </Link>
            </Button>
          </div>

          <DemoCard
            title="Lamp, globe, and a sticky-note pin"
            materials={[
              "One lamp with the shade removed, used as the Sun",
              "A globe or a ball",
              "A sticky note to mark one place",
            ]}
            safety="Keep the lamp on a stable table. Students do not look at the bulb. An adult turns the lamp on and off."
            steps={[
              "Darken the room enough that the lit half of the globe is easy to see.",
              "Put the sticky note on the globe. Turn the globe until the note is on the lit half. That place has day.",
              "Look down from above the North Pole. Turn the globe counterclockwise, from west to east, until the note moves into the dark half. That place has night.",
              "Keep turning. As the note enters the light, look from the note's spot on the globe: the lamp is to the east (sunrise). As it leaves the light, the lamp is to the west (sunset).",
            ]}
            prompts={[
              "Which half of the globe is lit?",
              "Which way did you turn the globe, west to east or east to west?",
              "When the note enters the light, which direction on the globe is the lamp: east or west?",
            ]}
            takeaway="The lamp lights one half. As the globe spins west to east, the note moves from day into night. The Sun appears to rise in the east because Earth is turning that way."
          />
        </section>

        <section className="space-y-6">
          <div className="space-y-2">
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              Seasons: direct and indirect sunlight
            </h2>
            <p className="max-w-2xl leading-relaxed text-muted-foreground">
              Direct sunlight hits a surface straight on. Indirect sunlight hits
              at a slant and spreads out, so each spot gets less light. Earth's
              tilt changes that angle through the year. Distance from the Sun
              does not.
            </p>
            <Button asChild>
              <Link
                to="/lessons/seasons"
                search={SEASONS_LESSON_DEFAULT_LINK_SEARCH}
              >
                Open the seasons lesson
              </Link>
            </Button>
          </div>

          <DemoCard
            title="Flashlight and graph paper"
            materials={[
              "One flashlight",
              "Graph paper taped flat on a table",
              "A pencil",
              "A ruler, or a stack of books about 20 cm high, so the height stays the same",
            ]}
            steps={[
              "Darken the room enough that the flashlight spot is easy to see.",
              "Hold the flashlight straight down, about 20 cm above the paper. Trace the bright spot. Count the squares inside the line.",
              "Tilt the flashlight to about 45 degrees. Keep it the same height above the table. Do not move it closer. Trace the new spot and count the squares.",
            ]}
            prompts={[
              "Which spot is smaller and brighter?",
              "Which spot covers more paper?",
              "Did the flashlight move farther from the paper, or did only the angle change?",
            ]}
            takeaway="Straight down makes a small, bright circle. A tilt makes a larger, dimmer oval. The light spread over more paper. That is indirect sunlight."
          />

          <DemoCard
            title="Electric heater at a fixed distance"
            materials={[
              "One electric heater with a steady heat setting",
              "A clear spot where students can stand and not touch the heater",
            ]}
            safety="Keep the heater on a stable table. Students stay at least an arm's length away and do not touch it. An adult turns it on and off."
            steps={[
              "Turn the heater on and leave it in one place. Students stand at the same distance and do not move their feet.",
              "Each student holds a palm flat, facing the heater. Give them a few seconds to notice the warmth.",
              "They tilt the hand so the palm is at an angle to the heater, still in the same spot. They notice the warmth again.",
            ]}
            prompts={[
              "Which hand position felt warmer?",
              "Did you move closer or farther, or did you only change the angle of your hand?",
              "How is a tilted hand like sunlight hitting the ground at a slant?",
            ]}
            takeaway="A flat palm faces the heat straight on, like direct sunlight. A tilted palm gets the same heat spread over a slanted surface, so it feels cooler. The distance never changed."
            warning="Do not have students walk closer and farther. That teaches distance, and distance is the wrong cause. Earth is closest to the Sun in early January, which is winter in the north and summer in the south."
          />
        </section>

        <section className="space-y-6">
          <div className="space-y-2">
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              Moon phases: a ball in the lamp light
            </h2>
            <p className="max-w-2xl leading-relaxed text-muted-foreground">
              The Moon stays a sphere. Students see more or less of the half
              that the lamp lights as they turn in place.
            </p>
            <Button asChild>
              <Link
                to="/lessons/moon-phases"
                search={MOON_PHASES_LESSON_DEFAULT_LINK_SEARCH}
              >
                Open the moon phases lesson
              </Link>
            </Button>
          </div>

          <DemoCard
            title="Lamp and a foam ball on a pencil"
            materials={[
              "One lamp with the shade removed, used as the Sun",
              "A white foam ball on a pencil, used as the Moon",
            ]}
            safety="Keep the lamp on a stable table. Students do not look at the bulb. An adult turns the lamp on and off."
            steps={[
              "Darken the room. Place the lamp on a table.",
              "Each student holds the ball at arm's length, a little above eye level so their head's shadow does not cover the ball.",
              "The student turns slowly in place and watches the lit part of the ball change.",
              "Stop at a thin crescent, a half-lit ball, a nearly full ball, and a dark ball facing the lamp.",
            ]}
            prompts={[
              "Does the ball change shape, or does the lit part you can see change?",
              "When the ball is between you and the lamp, how much of the near side is lit?",
              "When the lamp is behind you, how much of the near side is lit?",
            ]}
            takeaway="The ball is always round. You see more or less of the half lit by the lamp. That changing view is a moon phase."
          />
        </section>

        <section className="space-y-6">
          <div className="space-y-2">
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              Eclipses: lining up the shadows
            </h2>
            <p className="max-w-2xl leading-relaxed text-muted-foreground">
              A solar eclipse happens when the Moon's shadow falls on Earth. A
              lunar eclipse happens when Earth's shadow falls on the Moon. Most
              months the shadows miss, because the Moon's path is tilted.
            </p>
            <Button asChild>
              <Link
                to="/lessons/eclipses"
                search={ECLIPSES_LESSON_DEFAULT_LINK_SEARCH}
              >
                Open the eclipses lesson
              </Link>
            </Button>
          </div>

          <DemoCard
            title="Same lamp and ball, lined up with a shadow"
            materials={[
              "The same lamp and foam ball from the moon phases demo",
              "A second ball or a student's head, used as Earth",
            ]}
            safety="This demo uses a lamp, not the real Sun. Never look at the lamp. Never look at the real Sun without certified eclipse glasses. Regular sunglasses are not safe."
            steps={[
              "Hold the Moon ball between the lamp and the Earth ball, in a straight line. Watch the Moon ball's shadow fall on Earth. That model is a solar eclipse.",
              "Move the Moon ball to the far side of Earth, still in a straight line. Watch Earth's shadow fall on the Moon ball. That model is a lunar eclipse.",
              "Raise or lower the Moon ball a little so the three are not in a straight line. Notice that the shadows miss.",
            ]}
            prompts={[
              "Which body is in the middle during the solar eclipse model?",
              "Which body is in the middle during the lunar eclipse model?",
              "Why did the shadows miss when the Moon ball moved up or down?",
            ]}
            takeaway="Eclipses need a straight line. The Moon's path is tilted, so most months the shadows miss. This classroom lamp is only a model. Real Sun viewing needs certified eclipse glasses."
            warning="Do not use this demo as a reason to look at the real Sun. A classroom lamp is not the Sun, and looking at the Sun can hurt eyes."
          />
        </section>

        <section className="space-y-3">
          <h2 className="font-heading text-2xl font-semibold tracking-tight">
            Sources
          </h2>
          <SourcesList
            citationIds={[
              "nasa-space-place-earth",
              "nasa-space-place-days",
              "nasa-space-place-seasons",
              "nasa-earth-facts",
              "nasa-space-place-moon-phases",
              "nasa-eclipses",
              "nasa-eclipse-safety",
              "aas-eclipse-safety",
            ]}
          />
        </section>
      </article>
      <FooterSection />
    </div>
  )
}

function DemoCard({
  title,
  materials,
  safety,
  steps,
  prompts,
  takeaway,
  warning,
}: {
  title: string
  materials: string[]
  safety?: string
  steps: string[]
  prompts: string[]
  takeaway: string
  warning?: string
}) {
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-6 text-card-foreground shadow-sm">
      <h3 className="font-heading text-xl font-semibold">{title}</h3>
      {safety ? (
        <p className="rounded-xl border border-amber-500/45 bg-amber-500/15 px-3 py-2 text-sm leading-snug">
          {safety}
        </p>
      ) : null}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Materials</h4>
          <ul className="list-disc space-y-1 pl-5 text-sm leading-snug text-muted-foreground">
            {materials.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Ask students</h4>
          <ul className="list-disc space-y-1 pl-5 text-sm leading-snug text-muted-foreground">
            {prompts.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="space-y-2">
        <h4 className="text-sm font-medium">Steps</h4>
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-snug">
          {steps.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      </div>
      <p className="text-sm leading-snug">
        <span className="font-medium">Takeaway. </span>
        {takeaway}
      </p>
      {warning ? (
        <p className="rounded-xl border border-amber-500/45 bg-amber-500/15 px-3 py-2 text-sm leading-snug">
          {warning}
        </p>
      ) : null}
    </section>
  )
}
