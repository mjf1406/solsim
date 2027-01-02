export const LESSON_GLOSSARY = {
  axis: "The imaginary line through the North Pole and the South Pole. Earth spins around this line.",
  "axial tilt":
    "The angle between a world's spin axis and straight up from its orbit. Earth is tilted about 23.4 degrees.",
  equator:
    "The imaginary line around the middle of Earth. It splits Earth into two halves.",
  hemisphere:
    "One half of Earth. The equator splits Earth into the Northern Hemisphere and the Southern Hemisphere.",
  "direct sunlight":
    "Sunlight that hits the ground nearly straight on. It lights a smaller patch, so that patch gets more heat.",
  "indirect sunlight":
    "Sunlight that hits the ground at a slant. It spreads over a bigger patch, so each spot gets less heat.",
  waxing: "The lit part of the Moon is growing.",
  waning: "The lit part of the Moon is shrinking.",
  "solar eclipse":
    "When the Moon passes between Earth and the Sun, so the Moon's shadow falls on Earth.",
  "lunar eclipse":
    "When Earth passes between the Sun and the Moon, so Earth's shadow falls on the Moon.",
  phase: "The shape of the lit part of the Moon that we see from Earth.",
  crescent: "A Moon that is less than half lit.",
  gibbous: "A Moon that is more than half lit.",
  degree: "A unit for measuring angles. A full circle is 360 degrees.",
  counterclockwise:
    "Turning the opposite way from clock hands. From above the North Pole, Earth spins counterclockwise.",
  orbit: "The path one body follows around another.",
} as const

export type LessonGlossaryWord = keyof typeof LESSON_GLOSSARY
