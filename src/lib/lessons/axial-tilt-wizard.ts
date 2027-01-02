import { lessonSuccess, lessonText, type LessonStep } from "./types"

export const AXIAL_TILT_WIZARD_STEP_COUNT = 16

export const AXIAL_TILT_REACH_DEG = 23.4
export const AXIAL_TILT_REACH_SLACK_DEG = 1.5

export type AxialTiltScreen =
  | "earth-upright"
  | "earth-spin"
  | "earth-north"
  | "earth-axis-question"
  | "earth-dashed"
  | "earth-drag"
  | "earth-tilted"
  | "axis-north-star"
  | "earth-sun-sides"
  | "tilt-compare"

export const AXIAL_TILT_COMPARE_IDS = ["199", "399", "799", "299"] as const

export const AXIAL_TILT_STEPS: LessonStep[] = [
  {
    id: 1,
    title: "The axis",
    screen: "earth-upright",
    paragraphs: [
      lessonText("Earth spins like a top."),
      {
        pieces: [
          { kind: "text", text: "It spins around its " },
          { kind: "keyword", word: "axis" },
          { kind: "text", text: "." },
        ],
      },
    ],
    task: { type: "none" },
  },
  {
    id: 2,
    title: "Earth spins",
    screen: "earth-spin",
    paragraphs: [
      lessonText("Watch Earth spin."),
      lessonText("The axis stays in place."),
    ],
    task: { type: "none" },
  },
  {
    id: 3,
    title: "The north pole",
    screen: "earth-north",
    paragraphs: [lessonText("Click the north pole.")],
    hints: [
      "The north pole is on Earth, at the top, where the axis comes out.",
    ],
    task: { type: "click", target: "north-pole" },
  },
  {
    id: 4,
    title: "What Earth spins around",
    screen: "earth-axis-question",
    paragraphs: [lessonText("What does Earth spin around?")],
    hints: ["The axis is the imaginary line through the poles."],
    task: {
      type: "choice",
      answer: "Its axis",
      options: ["The Sun", "Its axis", "The Moon"],
    },
  },
  {
    id: 5,
    title: "Straight up",
    screen: "earth-dashed",
    paragraphs: [
      lessonText("The dashed line is straight up."),
      lessonText("It rises from Earth's path around the Sun."),
    ],
    task: { type: "none" },
  },
  {
    id: 6,
    title: "The dashed line",
    screen: "earth-dashed",
    paragraphs: [lessonText("What is the dashed line?")],
    hints: ["The dashed line is not the axis."],
    task: {
      type: "choice",
      answer: "Straight up from Earth's path",
      options: ["Earth's axis", "Straight up from Earth's path", "The equator"],
    },
  },
  {
    id: 7,
    title: "Earth leans",
    screen: "earth-drag",
    paragraphs: [
      lessonText("Earth leans away from straight up."),
      lessonText("The axis is tilted."),
    ],
    task: { type: "none" },
  },
  {
    id: 8,
    title: "Drag the lean",
    screen: "earth-drag",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "Drag the axis until Earth leans about 23.4 ",
          },
          { kind: "keyword", word: "degree", display: "degrees" },
          { kind: "text", text: "." },
        ],
      },
    ],
    hints: ["Drag the gold end of the axis. Stop near 23.4 degrees."],
    task: { type: "reach", target: "tilt" },
  },
  {
    id: 9,
    title: "Axial tilt",
    screen: "earth-tilted",
    paragraphs: [
      {
        pieces: [
          { kind: "text", text: "This lean is Earth's " },
          { kind: "keyword", word: "axial tilt" },
          { kind: "text", text: "." },
        ],
      },
    ],
    task: { type: "none" },
  },
  {
    id: 10,
    title: "How far Earth leans",
    screen: "earth-tilted",
    paragraphs: [lessonText("About how far does Earth lean?")],
    hints: ["Earth leans a little more than 23 degrees."],
    task: {
      type: "choice",
      answer: "About 23.4 degrees",
      options: ["0 degrees", "About 23.4 degrees", "90 degrees"],
    },
  },
  {
    id: 11,
    title: "The North Star",
    screen: "axis-north-star",
    paragraphs: [
      lessonText("The axis keeps pointing the same way."),
      lessonText("The north end aims at the North Star."),
    ],
    task: { type: "none" },
  },
  {
    id: 12,
    title: "Where the axis points",
    screen: "axis-north-star",
    paragraphs: [lessonText("Where does the north end of the axis point?")],
    hints: ["The north end aims at a star that stays put."],
    task: {
      type: "choice",
      answer: "Toward the North Star",
      options: ["Toward the Sun", "Toward the North Star", "Toward the Moon"],
    },
  },
  {
    id: 13,
    title: "Toward and away",
    screen: "earth-sun-sides",
    paragraphs: [
      lessonText("The axis keeps pointing the same way."),
      lessonText("Half a year later, Earth is on the other side."),
    ],
    task: { type: "none" },
  },
  {
    id: 14,
    title: "The north pole and the Sun",
    screen: "earth-sun-sides",
    paragraphs: [lessonText("What happens to the north pole?")],
    hints: ["The axis does not flip. Earth moves around the Sun."],
    task: {
      type: "choice",
      answer: "It leans toward the Sun, then away",
      options: [
        "It always leans toward the Sun",
        "It leans toward the Sun, then away",
        "It stops leaning",
      ],
    },
  },
  {
    id: 15,
    title: "Worlds lean differently",
    screen: "tilt-compare",
    paragraphs: [
      lessonText("Worlds lean by different amounts."),
      lessonText("One world is tipped on its side."),
    ],
    task: { type: "none" },
  },
  {
    id: 16,
    title: "Find the tipped world",
    screen: "tilt-compare",
    paragraphs: [lessonText("Click the world that is tipped on its side.")],
    hints: ["Look for the world whose axis is nearly flat."],
    task: { type: "click", target: "799" },
  },
]

AXIAL_TILT_STEPS[2]!.paragraphs.push(
  lessonSuccess(
    "Yes. The north pole is where the axis comes out of the top of Earth."
  )
)
AXIAL_TILT_STEPS[3]!.paragraphs.push(
  lessonSuccess("Yes. Earth spins around its axis.")
)
AXIAL_TILT_STEPS[5]!.paragraphs.push(
  lessonSuccess("Yes. The dashed line is straight up from Earth's path.")
)
AXIAL_TILT_STEPS[7]!.paragraphs.push(
  lessonSuccess("Yes. Earth leans about 23.4 degrees.")
)
AXIAL_TILT_STEPS[9]!.paragraphs.push(
  lessonSuccess("Yes. Earth's axial tilt is about 23.4 degrees.")
)
AXIAL_TILT_STEPS[11]!.paragraphs.push(
  lessonSuccess("Yes. The axis points toward the North Star.")
)
AXIAL_TILT_STEPS[13]!.paragraphs.push(
  lessonSuccess("Yes. The north pole leans toward the Sun, then away.")
)
AXIAL_TILT_STEPS[15]!.paragraphs.push(
  lessonSuccess("Yes. Uranus is tipped on its side.")
)
