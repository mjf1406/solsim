import type { ReactNode } from "react"

import { BodyTypeDisplayCollapsible } from "@/components/solar-system/body-type-display-collapsible"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import {
  BODY_TYPE_PRESET_BUTTON_WIDTH_REF,
  classifyBodyTypePreset,
  cycleBodyTypePreset,
  presetCycleButtonLabel,
  SIZE_BODY_KIND_ORDER,
  statsByKindForModelUnderFilter,
  type SizeBodyDisplayFilter,
} from "@/lib/solar-system/body-type-display"
import {
  DISTANCE_UNIT_LABELS,
  DISTANCE_UNITS,
} from "@/lib/solar-system/distance/distance-units"
import { TRAVEL_SPEED_PRESETS } from "@/lib/solar-system/distance/light-speed"
import { MOON_PHASES } from "@/lib/solar-system/moon/moon-phase-model"
import { TIME_SPEED_PRESETS } from "@/lib/solar-system/orbits/orbit-period"
import {
  pxPerKmToSliderValueMoonLadder,
  sliderValueToPxPerKmMoonLadder,
} from "@/lib/solar-system/scale/scale-presets"
import {
  classifySatellitePreset,
  cycleSatellitePreset,
  SATELLITE_KIND_LABEL,
  SATELLITE_KIND_ORDER,
  SATELLITE_PRESET_BUTTON_WIDTH_REF,
  satellitePresetButtonLabel,
  statsBySatelliteKind,
  type SatelliteDisplayFilter,
} from "@/lib/solar-system/systems/satellite-filter"
import { SYSTEM_REGISTRY } from "@/lib/solar-system/systems/system-registry"
import { SYSTEM_TIME_SPEED_PRESETS } from "@/lib/solar-system/systems/system-time"
import { SUNLIGHT_ANGLE_MAX_DEG } from "@/lib/solar-system/tilt/sunlight-spread"
import {
  TILT_SLIDER_MAX,
  TILT_SLIDER_MIN,
  TILT_YEAR_DAYS,
  sliderTiltDeg,
  type TiltBody,
} from "@/lib/solar-system/tilt/tilt-model"
import { MoonSkyViewToggle } from "@/routes/_app/concepts/moon-phases/-components/moon-sky-view-toggle"
import { SizeLayoutBar } from "@/routes/_app/concepts/size/-components/size-layout-bar"
import {
  kindLabel,
  type SizePageModel,
} from "@/routes/_app/concepts/size/-data"
import { moonViewsForItem } from "@/lib/export/export-media"
import type { ExportCatalogItem, ExportData } from "@/lib/export/types"
import type { PlanetarySystemModel } from "@/lib/solar-system/systems/system-model"

import type { SceneState } from "../-scene-state"

const SIDEBAR_BODY_KIND_ORDER = SIZE_BODY_KIND_ORDER.filter(
  (kind) => kind !== "scifi"
)

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  )
}

function ToggleRow({
  id,
  label,
  checked,
  onCheckedChange,
}: {
  id: string
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id}>{label}</Label>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  )
}

function ChoiceRow<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: Array<{ id: T; label: string }>
  onChange: (value: T) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <Button
          key={option.id}
          type="button"
          size="sm"
          variant={value === option.id ? "default" : "outline"}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </Button>
      ))}
    </div>
  )
}

function BodyTypeControls({
  model,
  filter,
  pxPerKm,
  onFilter,
}: {
  model: SizePageModel
  filter: SizeBodyDisplayFilter
  pxPerKm: number
  onFilter: (filter: SizeBodyDisplayFilter) => void
}) {
  const stats = statsByKindForModelUnderFilter(model, filter, 1, pxPerKm)
  return (
    <BodyTypeDisplayCollapsible
      title="Body types"
      modeButtonWidthRef={BODY_TYPE_PRESET_BUTTON_WIDTH_REF}
      modeButtonLabel={presetCycleButtonLabel(filter)}
      cycleAriaLabel={`Body types: ${presetCycleButtonLabel(filter)}. Cycle preset.`}
      onCycleMode={() => onFilter(cycleBodyTypePreset(filter))}
      defaultOpen
      rows={SIDEBAR_BODY_KIND_ORDER.map((kind) => ({
        kind,
        label: kindLabel(kind),
        total: stats[kind].total,
        renderable: stats[kind].renderable,
        visibility: filter.kindVisibility[kind],
        onSetVisibility: (visibility) =>
          onFilter({
            ...filter,
            kindVisibility: { ...filter.kindVisibility, [kind]: visibility },
          }),
      }))}
    />
  )
}

function ScaleSlider({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <Field label={label}>
      <Slider
        min={0}
        max={1}
        step={0.01}
        value={[pxPerKmToSliderValueMoonLadder(value)]}
        onValueChange={(next) => {
          const slider = next[0]
          if (slider == null) return
          onChange(sliderValueToPxPerKmMoonLadder(slider))
        }}
      />
    </Field>
  )
}

function LogScaleSlider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  const lo = Math.log(Math.max(min, Number.EPSILON))
  const hi = Math.log(Math.max(max, min * 1.01))
  const t = (Math.log(Math.max(value, min)) - lo) / (hi - lo)
  return (
    <Field label={label}>
      <Slider
        min={0}
        max={1}
        step={0.01}
        value={[Math.min(1, Math.max(0, t))]}
        onValueChange={(next) => {
          const slider = next[0]
          if (slider == null) return
          onChange(Math.exp(lo + slider * (hi - lo)))
        }}
      />
    </Field>
  )
}

export function EditorControls({
  state,
  data,
  systemModel,
  defaultDistancePx,
  defaultOrbitsPx,
  defaultSystemSizePx,
  defaultSystemDistancePx,
  exportKind,
  item,
  onChange,
}: {
  state: SceneState
  data: ExportData
  systemModel: PlanetarySystemModel | null
  defaultDistancePx: number
  defaultOrbitsPx: number
  defaultSystemSizePx: number
  defaultSystemDistancePx: number
  exportKind: "still" | "animation"
  item: ExportCatalogItem
  onChange: (state: SceneState) => void
}) {
  const showMotion = exportKind === "animation"
  if (state.scene === "size") {
    return (
      <div className="space-y-4">
        <SizeLayoutBar
          mode={state.layout}
          canReset={false}
          onMode={(layout) => onChange({ ...state, layout })}
          onReset={() => undefined}
        />
        <Field label="Labels">
          <ChoiceRow
            value={state.labels}
            options={[
              { id: "on", label: "On" },
              { id: "auto", label: "Auto" },
              { id: "off", label: "Off" },
            ]}
            onChange={(labels) => onChange({ ...state, labels })}
          />
        </Field>
        <ScaleSlider
          label="Scale"
          value={state.pxPerKm}
          onChange={(pxPerKm) => onChange({ ...state, pxPerKm })}
        />
        <BodyTypeControls
          model={data.sizeModel}
          filter={state.filter}
          pxPerKm={state.pxPerKm}
          onFilter={(filter) => onChange({ ...state, filter })}
        />
        <p className="text-xs text-muted-foreground">
          Drag the preview to pan. Scroll or pinch to zoom.
          {classifyBodyTypePreset(state.filter) === "custom"
            ? " Custom body types are on."
            : ""}
        </p>
      </div>
    )
  }

  if (state.scene === "distance") {
    const pxSize = state.pxPerKmSize ?? defaultDistancePx
    const pxDistance = state.pxPerKmDistance ?? defaultDistancePx
    return (
      <div className="space-y-4">
        <ToggleRow
          id="distance-story"
          label="Story notes"
          checked={state.storyOn}
          onCheckedChange={(storyOn) => onChange({ ...state, storyOn })}
        />
        <ToggleRow
          id="distance-orbit"
          label="Orbit range"
          checked={state.orbitOn}
          onCheckedChange={(orbitOn) => onChange({ ...state, orbitOn })}
        />
        {showMotion ? (
          <>
            <ToggleRow
              id="distance-travel"
              label="Travel"
              checked={state.travel}
              onCheckedChange={(travel) => onChange({ ...state, travel })}
            />
            {state.travel ? (
              <Field label="Travel speed">
                <ChoiceRow
                  value={state.travelPresetId}
                  options={TRAVEL_SPEED_PRESETS.map((preset) => ({
                    id: preset.id,
                    label: preset.shortLabel,
                  }))}
                  onChange={(travelPresetId) =>
                    onChange({ ...state, travelPresetId })
                  }
                />
              </Field>
            ) : null}
          </>
        ) : null}
        <Field label="Ruler unit">
          <select
            className="h-9 w-full rounded-md border bg-background px-2 text-sm"
            value={state.rulerUnit}
            onChange={(event) =>
              onChange({
                ...state,
                rulerUnit: event.target.value as typeof state.rulerUnit,
              })
            }
          >
            <option value="all">All</option>
            {DISTANCE_UNITS.map((unit) => (
              <option key={unit} value={unit}>
                {DISTANCE_UNIT_LABELS[unit]}
              </option>
            ))}
          </select>
        </Field>
        <LogScaleSlider
          label="Diameter scale"
          value={pxSize}
          min={defaultDistancePx / 32}
          max={defaultDistancePx * 32}
          onChange={(pxPerKmSize) => onChange({ ...state, pxPerKmSize })}
        />
        <LogScaleSlider
          label="Distance scale"
          value={pxDistance}
          min={defaultDistancePx / 32}
          max={defaultDistancePx * 32}
          onChange={(pxPerKmDistance) =>
            onChange({ ...state, pxPerKmDistance })
          }
        />
        <BodyTypeControls
          model={data.sizeModel}
          filter={state.filter}
          pxPerKm={pxSize}
          onFilter={(filter) => onChange({ ...state, filter })}
        />
      </div>
    )
  }

  if (state.scene === "orbits") {
    const pxSize = state.pxPerKmSize ?? defaultOrbitsPx
    const pxDistance = state.pxPerKmDistance ?? defaultOrbitsPx
    return (
      <div className="space-y-4">
        <Field label="Orbit paths">
          <ChoiceRow
            value={state.orbitModel}
            options={[
              { id: "circle", label: "Circular" },
              { id: "kepler", label: "Keplerian" },
            ]}
            onChange={(orbitModel) => onChange({ ...state, orbitModel })}
          />
        </Field>
        {showMotion ? (
          <>
            <ToggleRow
              id="orbits-playing"
              label="Motion"
              checked={state.playing}
              onCheckedChange={(playing) => onChange({ ...state, playing })}
            />
            <Field label="Speed">
              <ChoiceRow
                value={String(state.speed)}
                options={TIME_SPEED_PRESETS.map((preset) => ({
                  id: String(preset.simSecondsPerWallSecond),
                  label: preset.label,
                }))}
                onChange={(speed) =>
                  onChange({ ...state, speed: Number(speed) })
                }
              />
            </Field>
          </>
        ) : null}
        <Field label="Start time (days)">
          <Slider
            min={0}
            max={365}
            step={1}
            value={[state.simTimeSec / 86_400]}
            onValueChange={(next) => {
              const days = next[0]
              if (days == null) return
              onChange({ ...state, simTimeSec: days * 86_400 })
            }}
          />
        </Field>
        <LogScaleSlider
          label="Size scale"
          value={pxSize}
          min={defaultOrbitsPx / 32}
          max={defaultOrbitsPx * 32}
          onChange={(pxPerKmSize) => onChange({ ...state, pxPerKmSize })}
        />
        <LogScaleSlider
          label="Distance scale"
          value={pxDistance}
          min={defaultOrbitsPx / 32}
          max={defaultOrbitsPx * 32}
          onChange={(pxPerKmDistance) =>
            onChange({ ...state, pxPerKmDistance })
          }
        />
        <BodyTypeControls
          model={data.sizeModel}
          filter={state.filter}
          pxPerKm={pxSize}
          onFilter={(filter) => onChange({ ...state, filter })}
        />
      </div>
    )
  }

  if (state.scene === "tilt") {
    const selected =
      data.tiltBodies.find((body) => body.catalogId === state.selectedId) ??
      data.tiltBodies.find((body) => state.kinds[body.kind]) ??
      null
    return (
      <div className="space-y-4">
        <Field label="Worlds">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["planet", "Planets"],
                ["dwarf", "Dwarf planets"],
                ["moon", "Moons"],
              ] as const
            ).map(([kind, label]) => (
              <Button
                key={kind}
                type="button"
                size="sm"
                variant={state.kinds[kind] ? "default" : "outline"}
                onClick={() =>
                  onChange({
                    ...state,
                    kinds: { ...state.kinds, [kind]: !state.kinds[kind] },
                  })
                }
              >
                {label}
              </Button>
            ))}
          </div>
        </Field>
        <Field label="Sort">
          <ChoiceRow
            value={state.sort}
            options={[
              { id: "sun", label: "From the Sun" },
              { id: "tilt", label: "By angle" },
            ]}
            onChange={(sort) => onChange({ ...state, sort })}
          />
        </Field>
        <Field label="World">
          <select
            className="h-9 w-full rounded-md border bg-background px-2 text-sm"
            value={selected?.catalogId ?? ""}
            onChange={(event) =>
              onChange({ ...state, selectedId: event.target.value || null })
            }
          >
            {data.tiltBodies
              .filter((body) => state.kinds[body.kind])
              .map((body) => (
                <option key={body.catalogId} value={body.catalogId}>
                  {body.name}
                </option>
              ))}
          </select>
        </Field>
        {selected ? (
          <TiltSlider
            body={selected}
            override={state.overrides[selected.catalogId]}
            onTilt={(degrees) =>
              onChange({
                ...state,
                selectedId: selected.catalogId,
                overrides: {
                  ...state.overrides,
                  [selected.catalogId]: degrees,
                },
              })
            }
            onReset={() => {
              const next = { ...state.overrides }
              delete next[selected.catalogId]
              onChange({ ...state, overrides: next })
            }}
          />
        ) : null}
      </div>
    )
  }

  if (state.scene === "seasons") {
    return (
      <div className="space-y-4">
        {state.pair ? (
          <>
            <Field label="Left caption">
              <Input
                value={state.pairLeftCaption}
                onChange={(event) =>
                  onChange({ ...state, pairLeftCaption: event.target.value })
                }
              />
            </Field>
            <Field label="Right caption">
              <Input
                value={state.pairRightCaption}
                onChange={(event) =>
                  onChange({ ...state, pairRightCaption: event.target.value })
                }
              />
            </Field>
          </>
        ) : (
          <>
            {state.stationaryQuarters ? null : (
              <Field label="Day of year">
                <Slider
                  min={1}
                  max={TILT_YEAR_DAYS}
                  step={1}
                  value={[Math.round(state.day) || 1]}
                  onValueChange={(next) => {
                    const day = next[0]
                    if (day == null) return
                    onChange({ ...state, day })
                  }}
                />
              </Field>
            )}
            {showMotion && !state.stationaryQuarters ? (
              <ToggleRow
                id="seasons-playing"
                label="Play the year"
                checked={state.playing}
                onCheckedChange={(playing) => onChange({ ...state, playing })}
              />
            ) : null}
            <ToggleRow
              id="seasons-quarters"
              label="Show all four seasons"
              checked={state.stationaryQuarters}
              onCheckedChange={(stationaryQuarters) =>
                onChange({
                  ...state,
                  stationaryQuarters,
                  showSeasonLabels: stationaryQuarters
                    ? true
                    : state.showSeasonLabels,
                })
              }
            />
            <ToggleRow
              id="seasons-spread"
              label="Close-up rays"
              checked={state.spreadRays}
              onCheckedChange={(spreadRays) =>
                onChange({ ...state, spreadRays })
              }
            />
            {state.spreadRays ? (
              <>
                <ToggleRow
                  id="seasons-color-beams"
                  label="Color the close-up beams"
                  checked={state.colorizeFocusBeams}
                  onCheckedChange={(colorizeFocusBeams) =>
                    onChange({ ...state, colorizeFocusBeams })
                  }
                />
                <ToggleRow
                  id="seasons-ray-labels"
                  label="Ray letters"
                  checked={state.labelRays}
                  onCheckedChange={(labelRays) =>
                    onChange({ ...state, labelRays })
                  }
                />
              </>
            ) : null}
            <ToggleRow
              id="seasons-omit-sun"
              label="Hide the Sun"
              checked={state.omitSun}
              onCheckedChange={(omitSun) => onChange({ ...state, omitSun })}
            />
            <ToggleRow
              id="seasons-hide-night"
              label="Hide night shade"
              checked={state.hideNight}
              onCheckedChange={(hideNight) => onChange({ ...state, hideNight })}
            />
            <ToggleRow
              id="seasons-labels"
              label="Season labels"
              checked={state.showSeasonLabels}
              onCheckedChange={(showSeasonLabels) =>
                onChange({ ...state, showSeasonLabels })
              }
            />
            <Field label="Caption">
              <Input
                value={state.caption}
                onChange={(event) =>
                  onChange({ ...state, caption: event.target.value })
                }
              />
            </Field>
          </>
        )}
        <ToggleRow
          id="seasons-tilt-labels"
          label="Tilt labels"
          checked={state.showTiltLabels}
          onCheckedChange={(showTiltLabels) =>
            onChange({ ...state, showTiltLabels })
          }
        />
        <Field label="World">
          <select
            className="h-9 w-full rounded-md border bg-background px-2 text-sm"
            value={state.bodyId ?? ""}
            onChange={(event) =>
              onChange({
                ...state,
                bodyId: event.target.value || null,
              })
            }
          >
            <option value="">Earth</option>
            {data.tiltBodies.map((body) => (
              <option key={body.catalogId} value={body.catalogId}>
                {body.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
    )
  }

  if (state.scene === "sunlight-compare") {
    return (
      <ToggleRow
        id="sunlight-compact"
        label="Compact cards"
        checked={state.compact}
        onCheckedChange={(compact) => onChange({ ...state, compact })}
      />
    )
  }

  if (state.scene === "seasons-day-length") {
    return (
      <Field label="Month">
        <ChoiceRow
          value={state.preset}
          options={[
            { id: "june", label: "June" },
            { id: "december", label: "December" },
            { id: "flat", label: "No tilt (0°)" },
          ]}
          onChange={(preset) => onChange({ ...state, preset })}
        />
      </Field>
    )
  }

  if (state.scene === "sunlight-angle") {
    return (
      <div className="space-y-4">
        <Field label="Angle from straight down">
          <Slider
            min={0}
            max={SUNLIGHT_ANGLE_MAX_DEG}
            step={1}
            value={[state.angleDeg]}
            onValueChange={(next) => {
              const angleDeg = next[0]
              if (angleDeg == null) return
              onChange({ ...state, angleDeg })
            }}
          />
          <p className="text-sm text-muted-foreground">{state.angleDeg}°</p>
        </Field>
        <ToggleRow
          id="sunlight-chrome"
          label="Show lesson controls in the figure"
          checked={state.showChrome}
          onCheckedChange={(showChrome) => onChange({ ...state, showChrome })}
        />
      </div>
    )
  }

  if (state.scene === "equinox-pair") {
    return (
      <ToggleRow
        id="equinox-pair-labels"
        label="Labels"
        checked={state.showLabels}
        onCheckedChange={(showLabels) => onChange({ ...state, showLabels })}
      />
    )
  }

  if (state.scene === "equinox-globe") {
    return (
      <div className="space-y-4">
        <Field label="Month">
          <ChoiceRow
            value={state.tip}
            options={[
              { id: "toward", label: "March" },
              { id: "away", label: "September" },
            ]}
            onChange={(tip) => onChange({ ...state, tip })}
          />
        </Field>
        <ToggleRow
          id="equinox-sun"
          label="Sun on the right"
          checked={state.sunOnRight}
          onCheckedChange={(sunOnRight) => onChange({ ...state, sunOnRight })}
        />
        <ToggleRow
          id="equinox-labels"
          label="Labels"
          checked={state.showLabels}
          onCheckedChange={(showLabels) => onChange({ ...state, showLabels })}
        />
        <ToggleRow
          id="equinox-hide-sun"
          label="Hide the Sun disk"
          checked={state.hideSunDisk}
          onCheckedChange={(hideSunDisk) => onChange({ ...state, hideSunDisk })}
        />
      </div>
    )
  }

  if (state.scene === "moon-phases") {
    const views = moonViewsForItem(item, state.view)
    const showDay =
      state.view === "orbit" ||
      state.view === "space" ||
      state.view === "earth-closeup"
    const showSky = state.view !== "space"
    const showInset = state.view === "orbit"
    const showPhaseReadouts = state.view === "orbit"
    const showWaxing = state.view === "orbit"
    const showCaption = state.view === "orbit" || state.view === "earth-closeup"
    const showPlay = item.kind === "animation" || state.view === "earth-closeup"
    return (
      <div className="space-y-4">
        {views.length > 1 ? (
          <Field label="View">
            <ChoiceRow
              value={state.view}
              options={views}
              onChange={(view) => onChange({ ...state, view })}
            />
          </Field>
        ) : null}
        {showDay ? (
          <>
            <Field label="Day of the teaching month">
              <Slider
                min={0}
                max={30}
                step={0.25}
                value={[state.day]}
                onValueChange={(next) => {
                  const day = next[0]
                  if (day == null) return
                  onChange({ ...state, day })
                }}
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              {MOON_PHASES.map((phase) => (
                <Button
                  key={phase.id}
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onChange({ ...state, day: phase.day })}
                >
                  {phase.name}
                </Button>
              ))}
            </div>
          </>
        ) : null}
        {showSky ? (
          <MoonSkyViewToggle
            view={state.skyView}
            onViewChange={(skyView) => onChange({ ...state, skyView })}
          />
        ) : null}
        {showPlay ? (
          <ToggleRow
            id="moon-playing"
            label="Play the month"
            checked={state.playing}
            onCheckedChange={(playing) => onChange({ ...state, playing })}
          />
        ) : null}
        {showInset ? (
          <ToggleRow
            id="moon-earth"
            label="Earth view inset"
            checked={state.showEarthView}
            onCheckedChange={(showEarthView) =>
              onChange({ ...state, showEarthView })
            }
          />
        ) : null}
        {showPhaseReadouts ? (
          <>
            <ToggleRow
              id="moon-phase-name"
              label="Phase name"
              checked={state.showPhaseName}
              onCheckedChange={(showPhaseName) =>
                onChange({ ...state, showPhaseName })
              }
            />
            <ToggleRow
              id="moon-lit"
              label="Lit percent"
              checked={state.showLitPercent}
              onCheckedChange={(showLitPercent) =>
                onChange({ ...state, showLitPercent })
              }
            />
          </>
        ) : null}
        {showWaxing ? (
          <ToggleRow
            id="moon-waxing"
            label="Waxing and waning labels"
            checked={state.showWaxingWaning}
            onCheckedChange={(showWaxingWaning) =>
              onChange({ ...state, showWaxingWaning })
            }
          />
        ) : null}
        {showCaption ? (
          <Field label="Caption">
            <Input
              value={state.caption}
              onChange={(event) =>
                onChange({ ...state, caption: event.target.value })
              }
            />
          </Field>
        ) : null}
      </div>
    )
  }

  if (state.scene === "day-night") {
    return (
      <div className="space-y-4">
        <Field label="Pin angle">
          <Slider
            min={0}
            max={360}
            step={1}
            value={[state.pinAngleDeg]}
            onValueChange={(next) => {
              const pinAngleDeg = next[0]
              if (pinAngleDeg == null) return
              onChange({ ...state, pinAngleDeg })
            }}
          />
        </Field>
        {exportKind === "animation" ? (
          <Field label="Spinning">
            <Switch
              checked={state.spinning}
              onCheckedChange={(spinning) => onChange({ ...state, spinning })}
            />
          </Field>
        ) : null}
      </div>
    )
  }

  if (state.scene === "tilt-earth-axis") {
    return (
      <div className="space-y-4">
        <Field label={`Tilt: ${state.tiltDeg}°`}>
          <Slider
            min={0}
            max={45}
            step={0.1}
            value={[state.tiltDeg]}
            onValueChange={(next) => {
              const tiltDeg = next[0]
              if (tiltDeg == null) return
              onChange({ ...state, tiltDeg })
            }}
          />
        </Field>
      </div>
    )
  }

  if (state.scene === "day-length") {
    return (
      <div className="space-y-4">
        <Field label="Worlds">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={state.planets ? "default" : "outline"}
              onClick={() => onChange({ ...state, planets: !state.planets })}
            >
              Planets
            </Button>
            <Button
              type="button"
              size="sm"
              variant={state.dwarfs ? "default" : "outline"}
              onClick={() => onChange({ ...state, dwarfs: !state.dwarfs })}
            >
              Dwarf planets
            </Button>
            <Button
              type="button"
              size="sm"
              variant={state.earthMoon ? "default" : "outline"}
              onClick={() =>
                onChange({ ...state, earthMoon: !state.earthMoon })
              }
            >
              The Moon
            </Button>
            <Button
              type="button"
              size="sm"
              variant={state.majorMoons ? "default" : "outline"}
              onClick={() =>
                onChange({ ...state, majorMoons: !state.majorMoons })
              }
            >
              Major moons
            </Button>
            <Button
              type="button"
              size="sm"
              variant={state.innerMoons ? "default" : "outline"}
              onClick={() =>
                onChange({ ...state, innerMoons: !state.innerMoons })
              }
            >
              Inner moons
            </Button>
            <Button
              type="button"
              size="sm"
              variant={state.outerMoons ? "default" : "outline"}
              onClick={() =>
                onChange({ ...state, outerMoons: !state.outerMoons })
              }
            >
              Outer moons
            </Button>
            <Button
              type="button"
              size="sm"
              variant={state.dwarfMoons ? "default" : "outline"}
              onClick={() =>
                onChange({ ...state, dwarfMoons: !state.dwarfMoons })
              }
            >
              Dwarf planet moons
            </Button>
          </div>
        </Field>
        <Field label="Sort">
          <ChoiceRow
            value={state.sort}
            options={[
              { id: "sun", label: "From the Sun" },
              { id: "rotation", label: "By rotation" },
            ]}
            onChange={(sort) => onChange({ ...state, sort })}
          />
        </Field>
        {showMotion ? (
          <>
            <ToggleRow
              id="day-playing"
              label="Spin"
              checked={state.playing}
              onCheckedChange={(playing) => onChange({ ...state, playing })}
            />
            <Field label="Speed">
              <ChoiceRow
                value={String(state.speed)}
                options={SYSTEM_TIME_SPEED_PRESETS.map((preset) => ({
                  id: String(preset.simSecondsPerWallSecond),
                  label: preset.label,
                }))}
                onChange={(speed) =>
                  onChange({ ...state, speed: Number(speed) })
                }
              />
            </Field>
          </>
        ) : null}
        <Field label="Start time (hours)">
          <Slider
            min={0}
            max={48}
            step={0.5}
            value={[state.simTimeSec / 3600]}
            onValueChange={(next) => {
              const hours = next[0]
              if (hours == null) return
              onChange({ ...state, simTimeSec: hours * 3600 })
            }}
          />
        </Field>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() =>
            onChange({
              ...state,
              lineupToken: state.lineupToken + 1,
              simTimeSec: 0,
            })
          }
        >
          Line up
        </Button>
      </div>
    )
  }

  if (state.scene === "system") {
    const pxSize = state.pxPerKmSize ?? defaultSystemSizePx
    const pxDistance = state.pxPerKmDistance ?? defaultSystemDistancePx
    const stats = systemModel
      ? statsBySatelliteKind(systemModel, state.filter, pxSize, pxDistance)
      : null
    return (
      <div className="space-y-4">
        {stats ? (
          <BodyTypeDisplayCollapsible
            title="Moons and craft"
            modeButtonWidthRef={SATELLITE_PRESET_BUTTON_WIDTH_REF}
            modeButtonLabel={satellitePresetButtonLabel(state.filter)}
            cycleAriaLabel={`Satellites: ${satellitePresetButtonLabel(state.filter)}. Cycle preset.`}
            onCycleMode={() =>
              onChange({
                ...state,
                filter: cycleSatellitePreset(state.filter),
              })
            }
            defaultOpen
            rows={SATELLITE_KIND_ORDER.map((kind) => ({
              kind,
              label: SATELLITE_KIND_LABEL[kind],
              total: stats[kind].total,
              renderable: stats[kind].renderable,
              visibility: state.filter.kindVisibility[kind],
              onSetVisibility: (visibility) =>
                onChange({
                  ...state,
                  filter: {
                    kindVisibility: {
                      ...state.filter.kindVisibility,
                      [kind]: visibility,
                    },
                  } satisfies SatelliteDisplayFilter,
                }),
            }))}
          />
        ) : null}
        <Field label="Orbit paths">
          <ChoiceRow
            value={state.orbitModel}
            options={[
              { id: "circle", label: "Circular" },
              { id: "kepler", label: "Keplerian" },
            ]}
            onChange={(orbitModel) => onChange({ ...state, orbitModel })}
          />
        </Field>
        <ToggleRow
          id="system-barycenter"
          label="Barycenter"
          checked={state.barycenterEnabled}
          onCheckedChange={(barycenterEnabled) =>
            onChange({ ...state, barycenterEnabled })
          }
        />
        <ToggleRow
          id="system-spin"
          label="Rotation"
          checked={state.rotationEnabled}
          onCheckedChange={(rotationEnabled) =>
            onChange({ ...state, rotationEnabled })
          }
        />
        <ToggleRow
          id="system-revolve"
          label="Revolution"
          checked={state.revolutionEnabled}
          onCheckedChange={(revolutionEnabled) =>
            onChange({ ...state, revolutionEnabled })
          }
        />
        {showMotion ? (
          <>
            <ToggleRow
              id="system-playing"
              label="Motion"
              checked={state.playing}
              onCheckedChange={(playing) => onChange({ ...state, playing })}
            />
            <Field label="Speed">
              <ChoiceRow
                value={String(state.speed)}
                options={SYSTEM_TIME_SPEED_PRESETS.map((preset) => ({
                  id: String(preset.simSecondsPerWallSecond),
                  label: preset.label,
                }))}
                onChange={(speed) =>
                  onChange({ ...state, speed: Number(speed) })
                }
              />
            </Field>
          </>
        ) : null}
        <Field label="Start time (hours)">
          <Slider
            min={0}
            max={72}
            step={0.5}
            value={[state.simTimeSec / 3600]}
            onValueChange={(next) => {
              const hours = next[0]
              if (hours == null) return
              onChange({ ...state, simTimeSec: hours * 3600 })
            }}
          />
        </Field>
        <LogScaleSlider
          label="Size scale"
          value={pxSize}
          min={defaultSystemSizePx / 16}
          max={defaultSystemSizePx * 16}
          onChange={(pxPerKmSize) => onChange({ ...state, pxPerKmSize })}
        />
        <LogScaleSlider
          label="Distance scale"
          value={pxDistance}
          min={defaultSystemDistancePx / 16}
          max={defaultSystemDistancePx * 16}
          onChange={(pxPerKmDistance) =>
            onChange({ ...state, pxPerKmDistance })
          }
        />
        <Field label="Compare with">
          <div className="flex flex-wrap gap-2">
            {SYSTEM_REGISTRY.filter((entry) => entry.slug !== state.slug).map(
              (entry) => {
                const on = state.compareSlugs.includes(entry.slug)
                return (
                  <Button
                    key={entry.slug}
                    type="button"
                    size="sm"
                    variant={on ? "default" : "outline"}
                    onClick={() =>
                      onChange({
                        ...state,
                        compareSlugs: on
                          ? state.compareSlugs.filter(
                              (slug) => slug !== entry.slug
                            )
                          : [...state.compareSlugs, entry.slug],
                      })
                    }
                  >
                    {entry.name}
                  </Button>
                )
              }
            )}
          </div>
        </Field>
        {state.compareSlugs.length > 0 ? (
          <Field label="Compare layout">
            <ChoiceRow
              value={state.compareMode}
              options={[
                { id: "sideBySide", label: "Side by side" },
                { id: "concentric", label: "Concentric" },
              ]}
              onChange={(compareMode) => onChange({ ...state, compareMode })}
            />
          </Field>
        ) : null}
        {classifySatellitePreset(state.filter) === "custom" ? (
          <p className="text-xs text-muted-foreground">
            Custom moon groups are on.
          </p>
        ) : null}
      </div>
    )
  }

  return null
}

function TiltSlider({
  body,
  override,
  onTilt,
  onReset,
}: {
  body: TiltBody
  override: number | undefined
  onTilt: (degrees: number) => void
  onReset: () => void
}) {
  const slider = sliderTiltDeg(body.obliquityDeg, override)
  return (
    <Field label={`Tilt: ${slider}°`}>
      <Slider
        min={TILT_SLIDER_MIN}
        max={TILT_SLIDER_MAX}
        step={1}
        value={[slider]}
        onValueChange={(next) => {
          const degrees = next[0]
          if (degrees == null) return
          onTilt(degrees)
        }}
      />
      <Button type="button" size="sm" variant="outline" onClick={onReset}>
        Reset to real tilt
      </Button>
    </Field>
  )
}
