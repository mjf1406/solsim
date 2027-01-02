import type { Worksheet, WorksheetQuestion } from "./-types"

const unlabeledMoon = {
  moonShowPhaseName: false,
  moonShowLitPercent: false,
  moonShowWaxingWaning: false,
  moonSkyView: "north" as const,
}

export const WORKSHEETS: readonly Worksheet[] = [
  {
    id: "size",
    title: "Solar System size",
    topic: "Size",
    summary: "Compare planet widths and say what a bigger circle means.",
    relatedLabel: "Size",
    sourceIds: ["jpl-phys-par", "nasa-solar-system"],
    pages: [
      {
        stackFigures: true,
        figures: [
          {
            catalogId: "size-default",
            caption: "The planets, drawn to scale by width.",
            heightMm: 88,
            patch: {
              sizeLayout: "size",
              sizeLabels: "on",
              sizeHideStar: true,
              sizeEarthPx: 12,
            },
          },
          {
            catalogId: "art-diameter",
            caption: "Radius and diameter of a planet, shown on Earth.",
            heightMm: 34,
          },
        ],
        questions: [
          {
            id: "size-circle",
            prompt: "On this page, what does a bigger circle mean?",
            answer: "The object is wider.",
            lines: 2,
          },
          {
            id: "size-order",
            prompt:
              "Order these planets from smallest to largest: Earth, Jupiter, Mercury, Neptune.",
            answer: "Mercury, Earth, Neptune, Jupiter.",
            lines: 2,
          },
          {
            id: "size-earth-mars",
            prompt: "Which is wider, Earth or Mars?",
            answer: "Earth.",
          },
          {
            id: "size-diameter",
            prompt: "What does the line across the circle show?",
            answer: "The diameter, or width, of the object.",
            lines: 2,
          },
        ],
      },
    ],
  },
  {
    id: "distance",
    title: "Solar System distance",
    topic: "Distance",
    summary:
      "Order the planets from the Sun and notice the empty space between them.",
    relatedLabel: "Distance",
    sourceIds: ["jpl-horizons", "nasa-solar-system"],
    pages: [
      {
        figures: [
          {
            catalogId: "distance-default",
            caption: "Inner planets. The gaps are to scale.",
            heightMm: 62,
            patch: { distanceFit: "inner" },
          },
          {
            catalogId: "distance-default",
            caption:
              "The whole planetary system. Most of the map is empty space.",
            heightMm: 62,
            patch: { distanceFit: "outer" },
          },
        ],
        questions: [
          {
            id: "distance-order",
            prompt:
              "Write the eight planets in order from the Sun, starting with Mercury.",
            answer:
              "Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune.",
            lines: 2,
          },
          {
            id: "distance-neighbors",
            prompt: "Which planet is between Earth and Jupiter?",
            answer: "Mars.",
          },
          {
            id: "distance-earth",
            prompt: "Is Earth closer to Mars or to Jupiter?",
            answer: "Mars.",
          },
          {
            id: "distance-empty",
            prompt: "Why does the outer map look mostly empty?",
            answer:
              "The planets are tiny compared with the distances between them.",
            lines: 2,
          },
        ],
      },
    ],
  },
  {
    id: "orbits",
    title: "Solar System orbits",
    topic: "Orbits",
    summary: "A year is one trip around the Sun. Inner planets finish sooner.",
    relatedLabel: "Orbits",
    sourceIds: ["jpl-horizons", "nasa-orbits"],
    pages: [
      {
        figures: [
          {
            catalogId: "orbits-default",
            caption: "Inner planet paths. Venus is nearly a circle.",
            heightMm: 78,
            patch: { orbitsFit: "inner" },
          },
          {
            catalogId: "orbits-default",
            caption: "Outer planet paths. These trips are much longer.",
            heightMm: 78,
            patch: { orbitsFit: "outer" },
          },
        ],
        questions: [
          {
            id: "orbits-period",
            prompt: "What is an orbital period?",
            answer:
              "The time one full trip around the Sun takes. That trip is the world's year.",
            lines: 2,
          },
          {
            id: "orbits-sooner",
            prompt:
              "Which planet finishes a trip around the Sun sooner, Mercury or Neptune?",
            answer: "Mercury.",
          },
          {
            id: "orbits-longer",
            prompt: "Why does Neptune's year last longer than Mercury's year?",
            answer: "Neptune has a longer path around the Sun.",
            lines: 2,
          },
          {
            id: "orbits-venus",
            prompt: "Is Venus's path nearly a circle, or a long oval?",
            answer: "Nearly a circle.",
          },
        ],
      },
    ],
  },
  {
    id: "day-and-night",
    title: "Day and night",
    topic: "Day and night",
    summary:
      "The Sun lights one half of Earth. Earth spins, so a place moves from day into night.",
    relatedLabel: "Day and Night",
    sourceIds: [
      "nasa-space-place-earth",
      "nasa-space-place-days",
      "nasa-earth-facts",
    ],
    pages: [
      {
        figures: [
          {
            catalogId: "day-night-earth",
            caption: "The Sun lights one half of Earth. The pin marks a place.",
            heightMm: 64,
          },
          {
            catalogId: "diagram-sunrise-yard",
            caption: "The Sun appears to rise in the east.",
            heightMm: 52,
          },
        ],
        questions: [
          {
            id: "day-night-halves",
            prompt: "Which half of Earth has day? Which half has night?",
            answer:
              "The half facing the Sun has day. The half facing away from the Sun has night.",
            lines: 2,
          },
          {
            id: "day-night-equator",
            prompt: "What does the equator divide Earth into?",
            answer:
              "Two hemispheres: the Northern Hemisphere and the Southern Hemisphere.",
            lines: 2,
          },
          {
            id: "day-night-spin",
            prompt:
              "Which way does Earth spin? From above the North Pole, which way does that look?",
            answer:
              "Earth spins west to east. From above the North Pole, that looks counterclockwise.",
            lines: 2,
          },
          {
            id: "day-night-sunrise",
            prompt:
              "Why does the Sun appear to rise in the east and set in the west?",
            answer:
              "Earth spins west to east, so a place turns toward the Sun in the east and away from the Sun in the west.",
            lines: 3,
          },
        ],
      },
      {
        figures: [
          {
            catalogId: "diagram-sunset-yard",
            caption: "The Sun appears to set in the west.",
            heightMm: 52,
          },
        ],
        questions: [
          {
            id: "day-night-length",
            prompt: "About how long does one spin of Earth take?",
            answer: "About 24 hours. That is one day.",
            lines: 2,
          },
        ],
      },
    ],
  },
  {
    id: "tilt",
    title: "Axial tilt",
    topic: "Tilt",
    summary: "Earth is tilted. Other worlds lean by different amounts.",
    relatedLabel: "Tilt",
    sourceIds: ["nasa-earth-facts", "jpl-phys-par"],
    pages: [
      {
        figures: [
          {
            catalogId: "tilt-default",
            caption:
              "Each planet uses its own axial tilt. The larger tick is north.",
            heightMm: 72,
          },
        ],
        questions: [
          {
            id: "tilt-earth",
            prompt: "About how far is Earth tilted?",
            answer: "About 23.4 degrees.",
          },
          {
            id: "tilt-match",
            prompt:
              "Match each description to a planet: almost straight up; tilted like Earth; on its side; almost upside down.",
            answer:
              "Almost straight up: Mercury. Tilted like Earth: Earth or Mars. On its side: Uranus. Almost upside down: Venus.",
            lines: 4,
          },
          {
            id: "tilt-uranus",
            prompt: "Which planet is tipped onto its side?",
            answer: "Uranus.",
          },
          {
            id: "tilt-axis",
            prompt:
              "As Earth goes around the Sun, does its axis keep pointing the same way?",
            answer: "Yes. The axis keeps pointing the same way.",
            lines: 2,
          },
        ],
      },
    ],
  },
  {
    id: "seasons",
    title: "Seasons",
    topic: "Seasons",
    summary:
      "Tilt, not distance, changes the seasons. Direct sunlight is more concentrated.",
    relatedLabel: "Seasons lesson",
    sourceIds: ["nasa-space-place-seasons", "nasa-earth-facts"],
    pages: [
      {
        figures: [
          {
            catalogId: "seasons-sunlight-compare",
            caption:
              "Direct sunlight hits a smaller area. Indirect sunlight spreads out.",
            heightMm: 64,
            patch: { sunlightCompact: true },
          },
          {
            catalogId: "seasons-june-closeup",
            caption: "Earth in June. The rays are labeled A, B, and C.",
            heightMm: 64,
            patch: { seasonsLabelRays: true },
          },
        ],
        questions: [
          {
            id: "seasons-direct",
            prompt: "How is direct sunlight different from indirect sunlight?",
            answer:
              "Direct sunlight hits straight on and covers a smaller area. Indirect sunlight hits at a slant and spreads out.",
            lines: 3,
          },
          {
            id: "seasons-ray",
            prompt:
              "In the June close-up, which labeled ray is indirect sunlight? How can you tell?",
            answer: "Ray C. It spreads over a bigger patch of Earth.",
            lines: 2,
          },
          {
            id: "seasons-june-hemi",
            prompt:
              "In June, which hemisphere leans toward the Sun and gets summer?",
            answer: "The Northern Hemisphere.",
          },
        ],
      },
      {
        stackFigures: true,
        figures: [
          {
            catalogId: "seasons-june-january-pair",
            caption:
              "June and January. Earth is closest to the Sun in early January.",
            heightMm: 58,
          },
          {
            catalogId: "seasons-equinox-pair",
            caption: "March and September. Neither pole leans toward the Sun.",
            heightMm: 58,
          },
        ],
        questions: [
          {
            id: "seasons-january",
            prompt:
              "In January, which hemisphere has summer? Which has winter?",
            answer:
              "The Southern Hemisphere has summer. The Northern Hemisphere has winter.",
            lines: 2,
          },
          {
            id: "seasons-distance",
            prompt:
              "Earth is closest to the Sun in early January. Why is that not the cause of northern winter?",
            answer:
              "The Northern Hemisphere leans away from the Sun in January. Distance does not make the seasons. Axial tilt does.",
            lines: 3,
          },
          {
            id: "seasons-equinox",
            prompt:
              "In March, what season is it in the Northern Hemisphere? What about the Southern Hemisphere?",
            answer: "North: spring. South: fall.",
            lines: 2,
          },
        ],
      },
    ],
  },
  {
    id: "moon-phases",
    title: "Moon phases",
    topic: "Moon phases",
    summary:
      "The Moon stays a sphere. We see more or less of the half lit by the Sun.",
    relatedLabel: "Moon phases lesson",
    sourceIds: ["nasa-space-place-moon-phases", "nasa-moon-phases"],
    pages: [
      {
        stackFigures: true,
        figures: [
          {
            catalogId: "moon-overview",
            caption:
              "Eight moon phases from the Northern Hemisphere. Write each name.",
            heightMm: 78,
            patch: unlabeledMoon,
          },
          {
            catalogId: "moon-compare-shadow",
            caption: "One picture is a real crescent. The other is not.",
            heightMm: 46,
          },
        ],
        questions: [
          {
            id: "moon-shape",
            prompt: "Does the Moon change shape during the month?",
            answer:
              "No. The Moon is always a sphere. We see more or less of the half lit by the Sun.",
            lines: 2,
          },
          {
            id: "moon-names",
            prompt: "Name the eight phases in order, starting with New Moon.",
            answer:
              "New Moon, Waxing Crescent, First Quarter, Waxing Gibbous, Full Moon, Waning Gibbous, Third Quarter, Waning Crescent.",
            lines: 3,
          },
          {
            id: "moon-shadow",
            prompt:
              "Which picture shows a real crescent: the one with a smooth curve, or the one with a round bite missing? Why?",
            answer:
              "The smooth curve. Earth's shadow covers the Moon only during a rare lunar eclipse. Phases happen every month.",
            lines: 3,
          },
        ],
      },
      {
        figures: [
          {
            catalogId: "moon-space",
            caption: "The Sun, Earth, and Moon from above.",
            heightMm: 64,
            patch: { ...unlabeledMoon, moonView: "space" },
          },
          {
            catalogId: "moon-direction-teach",
            caption: "Waxing and waning from the Northern Hemisphere.",
            heightMm: 64,
            patch: {
              moonSkyView: "north",
              moonShowLitPercent: false,
            },
          },
        ],
        questions: [
          {
            id: "moon-above",
            prompt: "In the view from above, which half of every Moon is lit?",
            answer:
              "The half facing the Sun. A phase is how much of that lit half we can see from Earth.",
            lines: 2,
          },
          {
            id: "moon-waxing",
            prompt:
              "In the Northern Hemisphere, which side is lit on a waxing Moon? What does waxing mean?",
            answer: "The right side. Waxing means the lit part is growing.",
            lines: 2,
          },
          {
            id: "moon-south",
            prompt:
              "In the Southern Hemisphere, is a waxing Moon lit on the same side as in the north?",
            answer: "No. In the south, waxing lights the left side.",
            lines: 2,
          },
        ],
      },
    ],
  },
  {
    id: "eclipses",
    title: "Eclipses",
    topic: "Eclipses",
    summary:
      "A solar eclipse happens when the Moon's shadow falls on Earth. A lunar eclipse happens when Earth's shadow falls on the Moon.",
    relatedLabel: "Eclipses",
    sourceIds: [
      "nasa-eclipses",
      "nasa-moon-eclipses",
      "nasa-eclipse-safety",
      "aas-eclipse-safety",
    ],
    pages: [
      {
        figures: [
          {
            catalogId: "diagram-solar-eclipse-geometry",
            caption: "The Moon is between the Sun and Earth.",
            heightMm: 58,
          },
          {
            catalogId: "diagram-lunar-eclipse-geometry",
            caption: "Earth is between the Sun and the Moon.",
            heightMm: 58,
          },
        ],
        questions: [
          {
            id: "eclipse-solar",
            prompt:
              "When the Moon's shadow falls on Earth, what is that called?",
            answer: "A solar eclipse.",
          },
          {
            id: "eclipse-lunar",
            prompt:
              "When Earth's shadow falls on the Moon, what is that called?",
            answer: "A lunar eclipse.",
          },
          {
            id: "eclipse-middle",
            prompt:
              "Which body is in the middle during a solar eclipse? Which body is in the middle during a lunar eclipse?",
            answer:
              "Solar eclipse: the Moon is in the middle. Lunar eclipse: Earth is in the middle.",
            lines: 2,
          },
        ],
      },
      {
        figures: [
          {
            catalogId: "diagram-moon-orbit-tilt",
            caption:
              "The Moon's path is tilted about 5 degrees. The tilt is drawn bigger so it is easy to see.",
            heightMm: 58,
          },
        ],
        questions: [
          {
            id: "eclipse-not-monthly",
            prompt: "Why is there not an eclipse every month?",
            answer:
              "The Moon's path is tilted, so the Sun, Earth, and Moon do not always line up.",
            lines: 2,
          },
          {
            id: "eclipse-safety",
            prompt:
              "During a solar eclipse, why are regular sunglasses not safe? What should you use instead?",
            answer:
              "Regular sunglasses do not block enough sunlight. Use certified eclipse glasses or a pinhole viewer.",
            lines: 3,
          },
        ],
      },
    ],
  },
  {
    id: "day-length",
    title: "Day length",
    topic: "Day length",
    summary:
      "Every circle is the same size. The mark shows how fast each world spins.",
    relatedLabel: "Day length",
    sourceIds: ["nasa-space-place-days", "jpl-phys-par"],
    pages: [
      {
        figures: [
          {
            catalogId: "day-length-default",
            caption:
              "The marks started at the top. This picture is after two Earth days.",
            heightMm: 96,
            patch: { dayLengthSimTimeSec: 172_800 },
          },
        ],
        questions: [
          {
            id: "day-same-size",
            prompt: "Why is every circle the same size on this page?",
            answer: "The circles show spin, not how big the world is.",
            lines: 2,
          },
          {
            id: "day-earth",
            prompt: "About how long does Earth take to spin once?",
            answer: "About 24 hours.",
          },
          {
            id: "day-jupiter",
            prompt:
              "After the same time, which has spun more times, Earth or Jupiter?",
            answer: "Jupiter. It spins faster than Earth.",
            lines: 2,
          },
          {
            id: "day-venus",
            prompt: "How is Venus's spin different from most planets?",
            answer:
              "Venus spins the other way, and one spin takes longer than a day on Earth.",
            lines: 2,
          },
        ],
      },
    ],
  },
]

export function worksheetById(id: string): Worksheet | undefined {
  return WORKSHEETS.find((worksheet) => worksheet.id === id)
}

export function worksheetQuestions(worksheet: Worksheet): WorksheetQuestion[] {
  return worksheet.pages.flatMap((page) => page.questions)
}
