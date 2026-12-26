import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import type {
  AnimationExportSettings,
  AnimationFps,
  AnimationScale,
  AnimationSpeed,
  ExportScale,
  StillExportSettings,
  StillFormat,
} from "@/lib/export/types"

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

export function StillExportSettingsFields({
  settings,
  onChange,
  backgroundId,
}: {
  settings: StillExportSettings
  onChange: (settings: StillExportSettings) => void
  backgroundId: string
}) {
  return (
    <div className="grid gap-4">
      <fieldset className="space-y-2">
        <Label>Image format</Label>
        <ChoiceButtons
          value={settings.format}
          options={[
            { id: "png", label: "PNG" },
            { id: "jpg", label: "JPG" },
            { id: "webp", label: "WEBP" },
          ]}
          onChange={(format: StillFormat) => onChange({ ...settings, format })}
        />
      </fieldset>
      <fieldset className="space-y-2">
        <Label htmlFor={backgroundId}>Background</Label>
        <div className="flex items-center gap-2">
          <Switch
            id={backgroundId}
            checked={settings.background}
            onCheckedChange={(background) =>
              onChange({ ...settings, background })
            }
          />
          <span className="text-sm text-muted-foreground">
            {settings.background
              ? "On"
              : settings.format === "jpg"
                ? "Off, JPG uses white"
                : "Off, transparent"}
          </span>
        </div>
      </fieldset>
      <fieldset className="space-y-2">
        <Label>Size</Label>
        <ChoiceButtons
          value={settings.scale}
          options={[
            { id: 1, label: "Screen" },
            { id: 2, label: "2x" },
            { id: 4, label: "4x" },
          ]}
          onChange={(scale: ExportScale) => onChange({ ...settings, scale })}
        />
      </fieldset>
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
      <fieldset className="space-y-2">
        <Label htmlFor={backgroundId}>Background</Label>
        <div className="flex items-center gap-2">
          <Switch
            id={backgroundId}
            checked={settings.background}
            onCheckedChange={(background) =>
              onChange({ ...settings, background })
            }
          />
          <span className="text-sm text-muted-foreground">
            {settings.background
              ? "On"
              : settings.format === "gif"
                ? "Off, GIF uses the scene fill"
                : "Off, transparent"}
          </span>
        </div>
      </fieldset>
      <fieldset className="space-y-2">
        <Label>Size</Label>
        <ChoiceButtons
          value={settings.scale}
          options={[
            { id: 1, label: "Screen" },
            { id: 2, label: "2x" },
          ]}
          onChange={(scale: AnimationScale) => onChange({ ...settings, scale })}
        />
      </fieldset>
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
          ]}
          onChange={(fps: AnimationFps) => onChange({ ...settings, fps })}
        />
      </fieldset>
    </div>
  )
}
