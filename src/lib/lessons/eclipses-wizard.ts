import { lessonSuccess, lessonText, type LessonStep } from "./types"

export const ECLIPSES_WIZARD_STEP_COUNT = 15

export type EclipsesScreen =
  | "moon-space"
  | "earth-and-moon-shadows"
  | "moon-orbit-teach"
  | "moon-orbit-new"
  | "solar-eclipse-geometry"
  | "solar-eclipse-sky"
  | "moon-orbit-full"
  | "lunar-eclipse-geometry"
  | "moon-orbit-tilt"
  | "both-geometry"

export const ECLIPSES_STEPS: LessonStep[] = [
  {
    id: 1,
    title: "Sun, Earth, and Moon",
    screen: "moon-space",
    paragraphs: [
      lessonText("Look at the Sun, Earth, and Moon."),
      lessonText("The Moon goes around Earth."),
    ],
    task: { type: "none" },
  },
  {
    id: 2,
    title: "Shadows",
    screen: "earth-and-moon-shadows",
    paragraphs: [
      lessonText("Earth and the Moon both block sunlight."),
      lessonText("Each one casts a shadow."),
    ],
    task: { type: "none" },
  },
  {
    id: 3,
    title: "Which way shadows point",
    screen: "earth-and-moon-shadows",
    paragraphs: [lessonText("Which way do the shadows point?")],
    hints: ["A shadow falls on the side away from the light."],
    task: {
      type: "choice",
      answer: "Away from the Sun",
      options: ["Toward the Sun", "Away from the Sun", "Toward Earth"],
    },
  },
  {
    id: 4,
    title: "The Moon orbits",
    screen: "moon-orbit-teach",
    paragraphs: [
      lessonText("The Moon goes around Earth."),
      lessonText("Sometimes it lines up with the Sun."),
    ],
    task: { type: "none" },
  },
  {
    id: 5,
    title: "Between the Sun and Earth",
    screen: "moon-orbit-new",
    paragraphs: [
      lessonText("Drag the Moon until it is between the Sun and Earth."),
    ],
    hints: ["New Moon sits between the Sun and Earth."],
    task: { type: "reach", target: "new" },
  },
  {
    id: 6,
    title: "A solar eclipse",
    screen: "solar-eclipse-geometry",
    paragraphs: [
      lessonText("The Moon's shadow can fall on Earth."),
      {
        pieces: [
          { kind: "text", text: "That is a " },
          { kind: "keyword", word: "solar eclipse" },
          { kind: "text", text: "." },
        ],
      },
    ],
    task: { type: "none" },
  },
  {
    id: 7,
    title: "Name the solar eclipse",
    screen: "solar-eclipse-geometry",
    paragraphs: [
      lessonText("The Moon's shadow is on Earth. What is that called?"),
    ],
    hints: ["The Moon is blocking the Sun."],
    task: {
      type: "choice",
      answer: "A solar eclipse",
      options: ["A lunar eclipse", "A solar eclipse", "A full moon"],
    },
  },
  {
    id: 8,
    title: "Protect your eyes",
    screen: "solar-eclipse-sky",
    paragraphs: [
      lessonText("The Sun can hurt your eyes."),
      lessonText("Never look at the Sun without eclipse glasses."),
      lessonText("Regular sunglasses are not safe."),
      lessonText(
        "Only certified eclipse glasses or a pinhole viewer protect your eyes."
      ),
    ],
    task: { type: "none" },
  },
  {
    id: 9,
    title: "Eye safety",
    screen: "solar-eclipse-sky",
    paragraphs: [lessonText("During a solar eclipse, what must you never do?")],
    hints: ["The Sun is bright enough to hurt your eyes."],
    task: {
      type: "choice",
      answer: "Look at the Sun without eclipse glasses",
      options: [
        "Wear certified eclipse glasses",
        "Look at the Sun without eclipse glasses",
        "Use a pinhole viewer",
      ],
    },
  },
  {
    id: 10,
    title: "Earth between",
    screen: "moon-orbit-full",
    paragraphs: [
      lessonText("Drag the Moon until Earth is between the Sun and the Moon."),
    ],
    hints: ["Full Moon is on the far side of Earth from the Sun."],
    task: { type: "reach", target: "full" },
  },
  {
    id: 11,
    title: "A lunar eclipse",
    screen: "lunar-eclipse-geometry",
    paragraphs: [
      lessonText("Earth's shadow can fall on the Moon."),
      {
        pieces: [
          { kind: "text", text: "That is a " },
          { kind: "keyword", word: "lunar eclipse" },
          { kind: "text", text: "." },
        ],
      },
      lessonText(
        "Earth's air bends red sunlight onto the Moon, so it can glow coppery red."
      ),
    ],
    task: { type: "none" },
  },
  {
    id: 12,
    title: "Name the lunar eclipse",
    screen: "lunar-eclipse-geometry",
    paragraphs: [
      lessonText("Earth's shadow is on the Moon. What is that called?"),
    ],
    hints: ["Earth is blocking the sunlight that hits the Moon."],
    task: {
      type: "choice",
      answer: "A lunar eclipse",
      options: ["A solar eclipse", "A lunar eclipse", "A new moon"],
    },
  },
  {
    id: 13,
    title: "A tilted path",
    screen: "moon-orbit-tilt",
    paragraphs: [
      {
        pieces: [
          { kind: "text", text: "The Moon's path is tilted about 5 " },
          { kind: "keyword", word: "degree", display: "degrees" },
          { kind: "text", text: "." },
        ],
      },
      lessonText("Most months, the shadows miss."),
    ],
    task: { type: "none" },
  },
  {
    id: 14,
    title: "Why not every month",
    screen: "moon-orbit-tilt",
    paragraphs: [lessonText("Why is there not an eclipse every month?")],
    hints: ["The Moon's path is tilted, so the three do not always line up."],
    task: {
      type: "choice",
      answer: "The Moon's path is tilted",
      options: [
        "The Moon stops moving",
        "The Moon's path is tilted",
        "The Sun turns off",
      ],
    },
  },
  {
    id: 15,
    title: "Tell the two apart",
    screen: "both-geometry",
    paragraphs: [
      lessonText(
        "When Earth sits between the Sun and the Moon and casts its shadow on the Moon, what is it?"
      ),
    ],
    hints: ["Lunar means the Moon is in Earth's shadow."],
    task: {
      type: "choice",
      answer: "A lunar eclipse",
      options: ["A solar eclipse", "A lunar eclipse", "A new month"],
    },
  },
]

ECLIPSES_STEPS[2]!.paragraphs.push(
  lessonSuccess("Yes. Shadows point away from the Sun.")
)
ECLIPSES_STEPS[4]!.paragraphs.push(
  lessonSuccess("Yes. The Moon is between the Sun and Earth.")
)
ECLIPSES_STEPS[6]!.paragraphs.push(
  lessonSuccess("Yes. That is a solar eclipse.")
)
ECLIPSES_STEPS[8]!.paragraphs.push(
  lessonSuccess("Yes. Never look at the Sun without eclipse glasses.")
)
ECLIPSES_STEPS[9]!.paragraphs.push(
  lessonSuccess("Yes. Earth is between the Sun and the Moon.")
)
ECLIPSES_STEPS[11]!.paragraphs.push(
  lessonSuccess("Yes. That is a lunar eclipse.")
)
ECLIPSES_STEPS[13]!.paragraphs.push(
  lessonSuccess("Yes. The Moon's path is tilted.")
)
ECLIPSES_STEPS[14]!.paragraphs.push(
  lessonSuccess("Yes. Earth's shadow on the Moon is a lunar eclipse.")
)
