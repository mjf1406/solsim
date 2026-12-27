import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import type {
  AnimationExportSettings,
  AnimationFps,
  AnimationSpeed,
  ExportTheme,
  ExportWidth,
  StillExportSettings,
  StillFormat,
} from "@/lib/export/types"
import { EXPORT_WIDTHS } from "@/lib/export/types"

function ChoiceButtons<T extends string | number>({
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
          key={String(option.id)}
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

const WIDTH_OPTIONS = EXPORT_WIDTHS.map((width) => ({
  id: width,
  label:
    width === 1280
      ? "1280×720"
      : width === 1920
        ? "1920×1080"
        : width === 2560
          ? "2560×1440"
          : "3840×2160",
}))

function ResolutionField({
  width,
  onChange,
}: {
  width: ExportWidth
  onChange: (width: ExportWidth) => void
}) {
  return (
    <fieldset className="space-y-2">
      <Label>Output resolution</Label>
      <ChoiceButtons
        value={width}
        options={WIDTH_OPTIONS}
        onChange={onChange}
      />
    </fieldset>
  )
}

function BackgroundThemeFields({
  background,
  theme,
  backgroundId,
  noBackgroundNote,
  onBackgroundChange,
  onThemeChange,
}: {
  background: boolean
  theme: ExportTheme
  backgroundId: string
  noBackgroundNote: string
  onBackgroundChange: (background: boolean) => void
  onThemeChange: (theme: ExportTheme) => void
}) {
  return (
    <>
      <fieldset className="space-y-2">
        <Label id={backgroundId}>Background</Label>
        <ChoiceButtons
          value={background ? "bg" : "none"}
          options={[
            { id: "bg", label: "BG" },
            { id: "none", label: "No BG" },
          ]}
          onChange={(value) => onBackgroundChange(value === "bg")}
        />
        {background ? null : (
          <p className="text-sm text-muted-foreground">{noBackgroundNote}</p>
        )}
      </fieldset>
      <fieldset className="space-y-2">
        <Label>Theme</Label>
        <ChoiceButtons
          value={theme}
          options={[
            { id: "light", label: "Light" },
            { id: "dark", label: "Dark" },
          ]}
          onChange={onThemeChange}
        />
      </fieldset>
    </>
  )
}

export function StillExportSettingsFields({
  settings,
  onChange,
  backgroundId,
  formats = ["png", "jpg", "webp"],
}: {
  settings: StillExportSettings
  onChange: (settings: StillExportSettings) => void
  backgroundId: string
  formats?: StillFormat[]
}) {
  return (
    <div className="grid gap-4">
      <fieldset className="space-y-2">
        <Label>Image format</Label>
        <ChoiceButtons
          value={settings.format}
          options={formats.map((format) => ({
            id: format,
            label: format.toUpperCase(),
          }))}
          onChange={(format: StillFormat) => onChange({ ...settings, format })}
        />
      </fieldset>
      <BackgroundThemeFields
        background={settings.background}
        theme={settings.theme}
        backgroundId={backgroundId}
        noBackgroundNote={
          settings.format === "jpg"
            ? "JPG cannot be transparent, so it uses the theme fill"
            : "Transparent PNG or WEBP"
        }
        onBackgroundChange={(background) =>
          onChange({ ...settings, background })
        }
        onThemeChange={(theme) => onChange({ ...settings, theme })}
      />
      <ResolutionField
        width={settings.width}
        onChange={(width) => onChange({ ...settings, width })}
      />
    </div>
  )
}

export function AnimationExportSettingsFields({
  settings,
  onChange,
  backgroundId,
}: {
  settings: AnimationExportSettings
  onChange: (settings: AnimationExportSettings) => void
  backgroundId: string
}) {
  return (
    <div className="grid gap-4">
      <fieldset className="space-y-2">
        <Label>Animation format</Label>
        <ChoiceButtons
          value={settings.format}
          options={[
            { id: "mp4", label: "MP4" },
            { id: "gif", label: "GIF" },
            { id: "webm", label: "WEBM" },
          ]}
          onChange={(format) => onChange({ ...settings, format })}
        />
      </fieldset>
      <BackgroundThemeFields
        background={settings.background}
        theme={settings.theme}
        backgroundId={backgroundId}
        noBackgroundNote="Video uses the theme fill"
        onBackgroundChange={(background) =>
          onChange({ ...settings, background })
        }
        onThemeChange={(theme) => onChange({ ...settings, theme })}
      />
      <ResolutionField
        width={settings.width}
        onChange={(width) => onChange({ ...settings, width })}
      />
      <fieldset className="space-y-2">
        <Label>Speed</Label>
        <ChoiceButtons
          value={settings.speed}
          options={[
            { id: 0.5, label: "0.5x" },
            { id: 1, label: "1x" },
            { id: 2, label: "2x" },
          ]}
          onChange={(speed: AnimationSpeed) => onChange({ ...settings, speed })}
        />
      </fieldset>
      <fieldset className="space-y-2">
        <Label>Frames per second</Label>
        <ChoiceButtons
          value={settings.fps}
          options={[
            { id: 12, label: "12" },
            { id: 24, label: "24" },
            { id: 30, label: "30" },
            { id: 60, label: "60" },
          ]}
          onChange={(fps: AnimationFps) => onChange({ ...settings, fps })}
        />
      </fieldset>
    </div>
  )
}
