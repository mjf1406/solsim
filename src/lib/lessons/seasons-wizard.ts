import { lessonSuccess, lessonText, type LessonStep } from "./types"

export const SEASONS_WIZARD_STEP_COUNT = 19

export type SeasonsScreen =
  | "four-seasons"
  | "earth-tilt"
  | "equator-axis"
  | "tilt-amount"
  | "two-colors"
  | "direct-indirect"
  | "covers-more"
  | "change-angle"
  | "heat-spread"
  | "indirect-ray"
  | "june-hemisphere"
  | "december-hemisphere"
  | "direct-color"
  | "no-tilt"
  | "summer-winter"
  | "summer-winter-question"
  | "march-september"
  | "spring-fall"
  | "spring-fall-question"

export const SEASONS_STEPS: LessonStep[] = [
  {
    id: 1,
    title: "Four seasons",
    screen: "four-seasons",
    paragraphs: [
      lessonText("Earth has four seasons."),
      lessonText("They are spring, summer, fall, and winter."),
    ],
    task: { type: "none" },
  },
  {
    id: 2,
    title: "Earth's tilt",
    screen: "earth-tilt",
    paragraphs: [
      lessonText("Earth does not stand straight up."),
      {
        pieces: [
          { kind: "text", text: "Earth has an " },
          { kind: "keyword", word: "axial tilt" },
          { kind: "text", text: "." },
        ],
      },
    ],
    task: { type: "none" },
  },
  {
    id: 3,
    title: "Equator and axis",
    screen: "equator-axis",
    paragraphs: [
      {
        pieces: [
          { kind: "text", text: "The white line across Earth is the " },
          { kind: "keyword", word: "equator" },
          { kind: "text", text: "." },
        ],
      },
      {
        pieces: [
          { kind: "text", text: "The line through Earth is the " },
          { kind: "keyword", word: "axis" },
          { kind: "text", text: "." },
        ],
      },
    ],
    task: { type: "none" },
  },
  {
    id: 4,
    title: "How far Earth tilts",
    screen: "tilt-amount",
    paragraphs: [lessonText("About how far does Earth tilt?")],
    hints: ["Earth leans a little more than 23 degrees."],
    task: {
      type: "choice",
      answer: "About 23.4 degrees",
      options: ["0 degrees", "About 23.4 degrees", "90 degrees"],
    },
  },
  {
    id: 5,
    title: "Two colors of sunlight",
    screen: "two-colors",
    paragraphs: [
      lessonText("Sunlight can hit Earth in two ways."),
      lessonText("The colors show those two ways."),
    ],
    task: { type: "none" },
  },
  {
    id: 6,
    title: "Direct and indirect",
    screen: "direct-indirect",
    paragraphs: [
      {
        pieces: [
          { kind: "keyword", word: "direct sunlight" },
          { kind: "text", text: " hits the ground straight on." },
        ],
      },
      {
        pieces: [
          { kind: "keyword", word: "indirect sunlight" },
          { kind: "text", text: " hits the ground at a slant." },
        ],
      },
    ],
    task: { type: "none" },
  },
  {
    id: 7,
    title: "Which covers more",
    screen: "covers-more",
    paragraphs: [lessonText("Which sunlight covers more ground?")],
    hints: ["Look at the two lit patches."],
    task: {
      type: "choice",
      answer: "Indirect sunlight",
      options: ["Direct sunlight", "Indirect sunlight", "They cover the same"],
    },
  },
  {
    id: 8,
    title: "Change the angle",
    screen: "change-angle",
    paragraphs: [
      lessonText("Drag the light."),
      lessonText("Watch the lit patch change size."),
    ],
    task: { type: "none" },
  },
  {
    id: 9,
    title: "What happens to the heat",
    screen: "heat-spread",
    paragraphs: [lessonText("What happens to the heat if light spreads out?")],
    hints: ["The same heat is shared by a bigger patch."],
    task: {
      type: "choice",
      answer: "Each spot gets less heat",
      options: [
        "Each spot gets more heat",
        "Each spot gets less heat",
        "The heat stays the same",
      ],
    },
  },
  {
    id: 10,
    title: "Find the indirect ray",
    screen: "indirect-ray",
    paragraphs: [
      lessonText("This is Earth in June."),
      lessonText("Click the indirect ray."),
    ],
    hints: ["Indirect sunlight makes the longest patch."],
    task: { type: "click", target: "south" },
  },
  {
    id: 11,
    title: "June sunlight",
    screen: "june-hemisphere",
    paragraphs: [lessonText("Which hemisphere gets direct sunlight in June?")],
    hints: ["In June, the Northern Hemisphere leans toward the Sun."],
    task: { type: "click", target: "upper" },
  },
  {
    id: 12,
    title: "December sunlight",
    screen: "december-hemisphere",
    paragraphs: [
      lessonText("Which hemisphere gets direct sunlight in December?"),
    ],
    hints: ["In December, the Southern Hemisphere leans toward the Sun."],
    task: { type: "click", target: "lower" },
  },
  {
    id: 13,
    title: "The direct color",
    screen: "direct-color",
    paragraphs: [lessonText("Which color is the direct sunlight?")],
    hints: ["Direct sunlight is the warmer color."],
    task: { type: "click", target: "direct" },
  },
  {
    id: 14,
    title: "No tilt, no seasons",
    screen: "no-tilt",
    paragraphs: [
      lessonText("This is June and January with no tilt."),
      lessonText("Each place would get the same sunlight all year."),
    ],
    task: { type: "none" },
  },
  {
    id: 15,
    title: "Summer and winter",
    screen: "summer-winter",
    paragraphs: [
      lessonText("Watch the tilt grow."),
      lessonText("The hemisphere toward the Sun has summer."),
    ],
    task: { type: "none" },
  },
  {
    id: 16,
    title: "Why summer and winter",
    screen: "summer-winter-question",
    paragraphs: [lessonText("Why does Earth have summer and winter?")],
    hints: ["The tilt changes which hemisphere gets direct sunlight."],
    task: {
      type: "choice",
      answer: "Earth's tilt",
      options: ["The Moon's shadow", "Earth's tilt", "Earth's spin"],
    },
  },
  {
    id: 17,
    title: "March and September",
    screen: "march-september",
    paragraphs: [
      lessonText("Earth is still tilted."),
      lessonText("In March and September, neither pole leans toward the Sun."),
    ],
    task: { type: "none" },
  },
  {
    id: 18,
    title: "Spring and fall",
    screen: "spring-fall",
    paragraphs: [
      lessonText("Both halves get the same sunlight."),
      lessonText("One half has spring. The other has fall."),
    ],
    task: { type: "none" },
  },
  {
    id: 19,
    title: "March in the north",
    screen: "spring-fall-question",
    paragraphs: [
      lessonText("In March, what season is it in the Northern Hemisphere?"),
    ],
    hints: ["March comes after winter in the north."],
    task: {
      type: "choice",
      answer: "Spring",
      options: ["Summer", "Spring", "Winter"],
    },
  },
]

SEASONS_STEPS[3]!.paragraphs.push(
  lessonSuccess("Yes. Earth tilts about 23.4 degrees.")
)
SEASONS_STEPS[6]!.paragraphs.push(
  lessonSuccess("Yes. Indirect sunlight covers more ground.")
)
SEASONS_STEPS[8]!.paragraphs.push(
  lessonSuccess("Yes. Each spot gets less heat.")
)
SEASONS_STEPS[9]!.paragraphs.push(
  lessonSuccess("Yes. That long patch is indirect sunlight.")
)
SEASONS_STEPS[10]!.paragraphs.push(
  lessonSuccess("Yes. The Northern Hemisphere gets direct sunlight in June.")
)
SEASONS_STEPS[11]!.paragraphs.push(
  lessonSuccess(
    "Yes. The Southern Hemisphere gets direct sunlight in December."
  )
)
SEASONS_STEPS[12]!.paragraphs.push(
  lessonSuccess("Yes. Orange is direct sunlight.")
)
SEASONS_STEPS[15]!.paragraphs.push(
  lessonSuccess("Yes. Earth's tilt makes summer and winter.")
)
SEASONS_STEPS[18]!.paragraphs.push(
  lessonSuccess("Yes. The Northern Hemisphere has spring in March.")
)
