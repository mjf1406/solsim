import { lessonSuccess, lessonText, type LessonStep } from "./types"

export const SEASONS_WIZARD_STEP_COUNT = 22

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
  | "daylight-hours"
  | "daylight-question"
  | "not-distance"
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
      lessonText("Many places on Earth have four seasons."),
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
    title: "Two ways sunlight hits Earth",
    screen: "two-colors",
    paragraphs: [
      lessonText("Sunlight can hit Earth in two ways."),
      lessonText("The colors show those two ways."),
      lessonText("Real sunlight does not change color."),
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
          { kind: "text", text: " hits the ground nearly straight on." },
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
    paragraphs: [
      lessonText("Which hemisphere gets more direct sunlight in June?"),
    ],
    hints: ["In June, the Northern Hemisphere leans toward the Sun."],
    task: { type: "click", target: "upper" },
  },
  {
    id: 12,
    title: "December sunlight",
    screen: "december-hemisphere",
    paragraphs: [
      lessonText("Which hemisphere gets more direct sunlight in December?"),
    ],
    hints: ["In December, the Southern Hemisphere leans toward the Sun."],
    task: { type: "click", target: "lower" },
  },
  {
    id: 13,
    title: "Find more direct sunlight",
    screen: "direct-color",
    paragraphs: [
      lessonText("Click the band of more direct sunlight on Earth."),
    ],
    hints: ["Look for the smaller, warmer-colored patch."],
    task: { type: "click", target: "direct" },
  },
  {
    id: 14,
    title: "Longer and shorter days",
    screen: "daylight-hours",
    paragraphs: [
      lessonText("Earth's tilt also changes how long the day lasts."),
      lessonText("In summer, a hemisphere has longer days."),
      lessonText("Longer days give the ground more hours to warm up."),
      lessonText("In winter, the days are shorter."),
    ],
    task: { type: "none" },
  },
  {
    id: 15,
    title: "Summer day length",
    screen: "daylight-question",
    paragraphs: [
      lessonText("In summer, what happens to the length of the day?"),
    ],
    hints: ["Summer days last longer than winter days."],
    task: {
      type: "choice",
      answer: "Days are longer",
      options: ["Days are shorter", "Days are longer", "Days stay the same"],
    },
  },
  {
    id: 16,
    title: "Not the distance",
    screen: "not-distance",
    paragraphs: [
      lessonText(
        "Some people think summer happens when Earth is closer to the Sun."
      ),
      lessonText("It does not."),
      lessonText(
        "Earth is actually closest to the Sun in early January, when the Northern Hemisphere has winter!"
      ),
    ],
    task: { type: "none" },
  },
  {
    id: 17,
    title: "No tilt, no seasons",
    screen: "no-tilt",
    paragraphs: [
      lessonText("This is June and January with no tilt."),
      lessonText("Each place would get the same sunlight all year."),
      lessonText("Every place would have 12 hours of daylight all year."),
    ],
    task: { type: "none" },
  },
  {
    id: 18,
    title: "Summer and winter",
    screen: "summer-winter",
    paragraphs: [
      lessonText("Watch the tilt grow."),
      lessonText("The hemisphere toward the Sun has summer."),
      lessonText("That hemisphere gets more direct sunlight and longer days."),
    ],
    task: { type: "none" },
  },
  {
    id: 19,
    title: "Why summer and winter",
    screen: "summer-winter-question",
    paragraphs: [lessonText("Why does Earth have summer and winter?")],
    hints: ["The tilt changes which hemisphere gets more direct sunlight."],
    task: {
      type: "choice",
      answer: "Earth's tilt",
      options: [
        "Earth's distance from the Sun",
        "Earth's tilt",
        "Earth's spin",
      ],
    },
  },
  {
    id: 20,
    title: "March and September",
    screen: "march-september",
    paragraphs: [
      lessonText("Earth is still tilted."),
      lessonText("In March and September, neither pole leans toward the Sun."),
    ],
    task: { type: "none" },
  },
  {
    id: 21,
    title: "Spring and fall",
    screen: "spring-fall",
    paragraphs: [
      lessonText("Both halves get the same sunlight."),
      lessonText(
        "In March, the Northern Hemisphere has spring and the Southern Hemisphere has fall."
      ),
      lessonText("In September, they trade."),
    ],
    task: { type: "none" },
  },
  {
    id: 22,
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

function pushSuccess(id: number, text: string) {
  const step = SEASONS_STEPS.find((item) => item.id === id)
  if (!step) return
  step.paragraphs.push(lessonSuccess(text))
}

pushSuccess(4, "Yes. Earth tilts about 23.4 degrees.")
pushSuccess(7, "Yes. Indirect sunlight covers more ground.")
pushSuccess(9, "Yes. Each spot gets less heat.")
pushSuccess(10, "Yes. That long patch is indirect sunlight.")
pushSuccess(
  11,
  "Yes. The Northern Hemisphere gets more direct sunlight in June."
)
pushSuccess(
  12,
  "Yes. The Southern Hemisphere gets more direct sunlight in December."
)
pushSuccess(
  13,
  "Yes. That orange band is more direct sunlight. Orange is a diagram color."
)
pushSuccess(15, "Yes. Days are longer in summer.")
pushSuccess(19, "Yes. Earth's tilt makes summer and winter.")
pushSuccess(22, "Yes. The Northern Hemisphere has spring in March.")
