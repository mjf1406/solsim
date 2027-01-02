# Earth, Sun, and Moon lesson art

Create 8 educational SVG diagrams for SolSim lessons and replace the matching `ArtPlaceholder` ids. One React component per diagram in `src/components/lesson-art/`.

## Shared rules

- `viewBox="0 0 960 540"`, scales to fit, readable at 360 px wide above the lesson card.
- Dark background `#0f172a`. Sunlight `#fbbf24` and `#f97316`. Guides white at 45% opacity. Night `#020617` at 72%. North `#fbbf24`, south `#38bdf8`.
- Use `public/assets/stars/Sun.svg`, `public/assets/planets/Earth_north-pole.svg` or `Earth.svg`, and the Moon art already used by `moon-disk.tsx`. Do not freehand planets or continents.
- At most 4 short labels, Space Grotesk, 600 weight, at least 28 units tall.
- `role="img"` with a one-sentence `aria-label`. Unique `<defs>` ids.
- Say "Sizes are not to scale" wherever sizes are compressed.
- Add each to `src/lib/export/catalog.ts` with license `by-nc-4.0`.

## Diagrams

1. `sunrise-yard`: flat ground, house and tree silhouettes, orange-to-blue sky, Sun half above the left horizon, short upward arrow. Labels `East`, `West`; East on the left.
2. `sunset-yard`: same scene and layout, Sun half below the right horizon, downward arrow, deeper orange sky.
3. `axis-north-star`: Sun in the center, four tilted Earths on an oval path, all axes parallel, dashed lines up toward one star. Label `North Star` and note the star is very far away.
4. `earth-and-moon-shadows`: Sun at left, Earth and Moon apart, each with a cone shadow pointing directly away from the Sun. Labels `Earth's shadow`, `Moon's shadow`.
5. `solar-eclipse-geometry`: Sun, Moon, Earth in a line. Dark inner cone reaches a small spot on Earth, faint wider cone around it. Labels `Sun`, `Moon`, `Earth`.
6. `solar-eclipse-sky`: view from the ground, black disk exactly covering the Sun, soft white corona, dim blue sky. Label `Total solar eclipse`.
7. `lunar-eclipse-geometry`: Sun, Earth, Moon in a line, Moon inside Earth's shadow and tinted red-brown, with an inset close-up of the red Moon.
8. `moon-orbit-tilt`: side view, Earth's path as a level line, Moon's path crossing it at an angle, Moon shown above and below so shadows miss. Draw the angle larger than real and label it `About 5 degrees (drawn bigger)`.
