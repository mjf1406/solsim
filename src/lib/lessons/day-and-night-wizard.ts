import { lessonSuccess, lessonText, type LessonStep } from "./types"

export const DAY_AND_NIGHT_WIZARD_STEP_COUNT = 19

export type DayAndNightScreen =
  | "sun-earth"
  | "night-click"
  | "hemispheres"
  | "hemisphere-click"
  | "pin-day"
  | "spin-teach"
  | "spin-night"
  | "pole-pair"
  | "sunrise-yard"
  | "sunset-yard"
  | "noon-teach"
  | "noon-drag"
  | "day-pair"

export const DAY_AND_NIGHT_STEPS: LessonStep[] = [
  {
    id: 1,
    title: "The Sun and Earth",
    screen: "sun-earth",
    paragraphs: [
      lessonText("Look at the Sun and Earth."),
      lessonText("The Sun lights Earth."),
    ],
    task: { type: "none" },
  },
  {
    id: 2,
    title: "Day and night",
    screen: "sun-earth",
    paragraphs: [
      lessonText("The Sun lights one half of Earth."),
      lessonText("That half has day."),
      lessonText("The other half has night."),
    ],
    task: { type: "none" },
  },
  {
    id: 3,
    title: "Find the night side",
    screen: "night-click",
    paragraphs: [lessonText("Click the night side of Earth.")],
    hints: ["Night is the dark half, away from the Sun."],
    task: { type: "click", target: "night" },
  },
  {
    id: 4,
    title: "The equator",
    screen: "hemispheres",
    paragraphs: [
      {
        pieces: [
          { kind: "text", text: "The " },
          { kind: "keyword", word: "equator" },
          { kind: "text", text: " goes around Earth's middle." },
        ],
      },
      {
        pieces: [
          { kind: "text", text: "It splits Earth into two " },
          { kind: "keyword", word: "hemisphere" },
          { kind: "text", text: "s." },
        ],
      },
    ],
    task: { type: "none" },
  },
  {
    id: 5,
    title: "The Northern Hemisphere",
    screen: "hemisphere-click",
    paragraphs: [lessonText("Click the Northern Hemisphere.")],
    hints: ["The Northern Hemisphere is above the equator."],
    task: { type: "click", target: "north" },
  },
  {
    id: 6,
    title: "A pin marks a place",
    screen: "pin-day",
    paragraphs: [
      lessonText("The pin marks a place on Earth."),
      lessonText("That place is in the sunlight now."),
    ],
    task: { type: "none" },
  },
  {
    id: 7,
    title: "Day or night at the pin",
    screen: "pin-day",
    paragraphs: [lessonText("Is it day or night at the pin?")],
    hints: ["Look at the pin. Is it on the lit half?"],
    task: {
      type: "choice",
      answer: "Day",
      options: ["Night", "Day"],
    },
  },
  {
    id: 8,
    title: "Earth spins",
    screen: "spin-teach",
    paragraphs: [
      {
        pieces: [
          { kind: "text", text: "Earth spins on its " },
          { kind: "keyword", word: "axis" },
          { kind: "text", text: "." },
        ],
      },
      lessonText("A place can move from day into night."),
    ],
    task: { type: "none" },
  },
  {
    id: 9,
    title: "Turn the pin into night",
    screen: "spin-night",
    paragraphs: [lessonText("Drag Earth until the pin is in night.")],
    hints: ["Drag the globe. Stop when the pin is on the dark side."],
    task: { type: "reach", target: "night" },
  },
  {
    id: 10,
    title: "From above the North Pole",
    screen: "pole-pair",
    paragraphs: [
      lessonText("This view looks down on the North Pole."),
      {
        pieces: [
          { kind: "text", text: "Earth turns " },
          { kind: "keyword", word: "counterclockwise" },
          { kind: "text", text: " from here, from west to east." },
        ],
      },
    ],
    task: { type: "none" },
  },
  {
    id: 11,
    title: "Which way Earth spins",
    screen: "pole-pair",
    paragraphs: [lessonText("Which way does Earth spin?")],
    hints: ["Earth turns from west toward east."],
    task: {
      type: "choice",
      answer: "West to east",
      options: ["East to west", "West to east", "North to south"],
    },
  },
  {
    id: 12,
    title: "Sunrise",
    screen: "sunrise-yard",
    paragraphs: [
      lessonText("Earth spins west to east."),
      lessonText("The Sun appears to rise in the east."),
    ],
    task: { type: "none" },
  },
  {
    id: 13,
    title: "Where the Sun rises",
    screen: "sunrise-yard",
    paragraphs: [lessonText("Where does the Sun appear to rise?")],
    hints: ["Morning light comes from the east."],
    task: {
      type: "choice",
      answer: "East",
      options: ["West", "East", "North"],
    },
  },
  {
    id: 14,
    title: "Sunset",
    screen: "sunset-yard",
    paragraphs: [
      lessonText("Later, the Sun appears to set."),
      lessonText("It sets in the west."),
    ],
    task: { type: "none" },
  },
  {
    id: 15,
    title: "Where the Sun sets",
    screen: "sunset-yard",
    paragraphs: [lessonText("Where does the Sun appear to set?")],
    hints: ["Evening light goes down in the west."],
    task: {
      type: "choice",
      answer: "West",
      options: ["East", "West", "South"],
    },
  },
  {
    id: 16,
    title: "Noon",
    screen: "noon-teach",
    paragraphs: [
      lessonText("Noon is when a place faces the Sun."),
      lessonText("The pin is not at noon yet."),
    ],
    task: { type: "none" },
  },
  {
    id: 17,
    title: "Turn the pin to noon",
    screen: "noon-drag",
    paragraphs: [lessonText("Drag Earth until the pin is at noon.")],
    hints: ["Turn the pin to the edge facing straight toward the Sun."],
    task: { type: "reach", target: "noon" },
  },
  {
    id: 18,
    title: "One spin is one day",
    screen: "day-pair",
    paragraphs: [
      lessonText("Earth keeps spinning."),
      lessonText("One spin brings day and night back."),
    ],
    task: { type: "none" },
  },
  {
    id: 19,
    title: "How long one spin takes",
    screen: "day-pair",
    paragraphs: [lessonText("About how long does one spin take?")],
    hints: ["A day and a night together last about this long."],
    task: {
      type: "choice",
      answer: "About 24 hours",
      options: ["About 1 hour", "About 24 hours", "About 1 year"],
    },
  },
]

// Success lines live on the task cards.
DAY_AND_NIGHT_STEPS[2]!.paragraphs.push(
  lessonSuccess("Yes. The night side faces away from the Sun.")
)
DAY_AND_NIGHT_STEPS[4]!.paragraphs.push(
  lessonSuccess("Yes. The Northern Hemisphere is above the equator.")
)
DAY_AND_NIGHT_STEPS[6]!.paragraphs.push(
  lessonSuccess("Yes. It is day. The pin faces the Sun.")
)
DAY_AND_NIGHT_STEPS[8]!.paragraphs.push(
  lessonSuccess("Yes. The pin is in night now.")
)
DAY_AND_NIGHT_STEPS[10]!.paragraphs.push(
  lessonSuccess("Yes. Earth spins west to east.")
)
DAY_AND_NIGHT_STEPS[12]!.paragraphs.push(
  lessonSuccess("Yes. The Sun appears to rise in the east.")
)
DAY_AND_NIGHT_STEPS[14]!.paragraphs.push(
  lessonSuccess("Yes. The Sun appears to set in the west.")
)
DAY_AND_NIGHT_STEPS[16]!.paragraphs.push(
  lessonSuccess("Yes. The pin is at noon.")
)
DAY_AND_NIGHT_STEPS[18]!.paragraphs.push(
  lessonSuccess("Yes. One spin is about 24 hours. That is one day.")
)
