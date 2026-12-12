import { createPortal } from "react-dom"
import { ExternalLink } from "lucide-react"

import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { ReadingKeyword } from "@/components/reading/reading-keyword"
import { Button } from "@/components/ui/button"
import {
  HOST_LOCAL_ID,
  satelliteLocalId,
  splitSystemBodyId,
  type PlanetarySystemModel,
  type SystemSatellite,
} from "@/lib/solar-system/systems/system-model"

function formatKm(km: number): string {
  const digits = Math.abs(km) >= 100 ? 0 : 1
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: digits }).format(km)} km`
}

function formatPeriod(seconds: number): string {
  if (!(seconds > 0)) return "Unknown"
  const minutes = seconds / 60
  if (minutes < 180) return `${minutes.toFixed(1)} min`
  const hours = seconds / 3600
  if (hours < 48)
    return `${hours < 10 ? hours.toFixed(1) : Math.round(hours)} hr`
  const days = seconds / 86_400
  if (days < 400)
    return `${days < 10 ? days.toFixed(1) : Math.round(days)} days`
  return `${(days / 365.25).toFixed(2)} yr`
}

function formatHours(hours: number): string {
  const magnitude = Math.abs(hours)
  if (magnitude < 48) return `${magnitude.toFixed(1)} hr`
  return `${(magnitude / 24).toFixed(magnitude / 24 < 10 ? 1 : 0)} days`
}

function findSatellite(
  model: PlanetarySystemModel,
  localId: string
): SystemSatellite | undefined {
  return model.satellites.find(
    (satellite) => satelliteLocalId(satellite) === localId
  )
}

function BodyDetail({
  model,
  localId,
  pxPerKmSize,
}: {
  model: PlanetarySystemModel
  localId: string
  pxPerKmSize: number
}) {
  if (localId === HOST_LOCAL_ID) {
    const pixelDiameter = model.host.diameterKm * pxPerKmSize
    return (
      <section className="rounded-xl border border-sidebar-border bg-sidebar/40 px-3 py-3">
        <h2 className="font-heading text-base font-semibold text-sidebar-foreground">
          {model.host.name}
        </h2>
        <p className="mt-2 text-sm leading-snug text-sidebar-foreground/85">
          {model.host.name} is the host of this system. The moons and spacecraft
          on the canvas orbit it.
        </p>
        <dl className="mt-3 space-y-1.5 text-xs text-sidebar-foreground/80">
          <div className="flex justify-between gap-3">
            <dt>Diameter</dt>
            <dd className="text-sidebar-foreground tabular-nums">
              {formatKm(model.host.diameterKm)}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>On screen</dt>
            <dd className="text-sidebar-foreground tabular-nums">
              {pixelDiameter >= 1
                ? `${pixelDiameter.toFixed(pixelDiameter < 10 ? 1 : 0)} px`
                : "Marker"}
            </dd>
          </div>
          {model.host.rotationPeriodH != null ? (
            <div className="flex justify-between gap-3">
              <dt>One spin</dt>
              <dd className="text-right text-sidebar-foreground">
                {model.host.rotationPeriodH < 0 ? "Retrograde, " : ""}
                {formatHours(model.host.rotationPeriodH)}
              </dd>
            </div>
          ) : null}
          {model.host.obliquityDeg != null ? (
            <div className="flex justify-between gap-3">
              <dt>Axis tilt</dt>
              <dd className="text-sidebar-foreground tabular-nums">
                {model.host.obliquityDeg.toFixed(1)}°
              </dd>
            </div>
          ) : null}
        </dl>
      </section>
    )
  }

  const satellite = findSatellite(model, localId)
  if (!satellite) return null
  const altitudeKm = satellite.semiMajorAxisKm - model.host.radiusKm
  const pixelDiameter = satellite.diameterKm * pxPerKmSize
  const kindLabel =
    satellite.category === "artificial"
      ? "spacecraft"
      : `moon of ${model.host.name}`

  return (
    <section className="rounded-xl border border-sidebar-border bg-sidebar/40 px-3 py-3">
      <h2 className="font-heading text-base font-semibold text-sidebar-foreground">
        {satellite.name}
      </h2>
      <p className="mt-2 text-sm leading-snug text-sidebar-foreground/85">
        {satellite.description ??
          `${satellite.name} is a ${kindLabel}. It orbits ${formatKm(satellite.semiMajorAxisKm)} from the center of ${model.host.name}.`}
      </p>
      <dl className="mt-3 space-y-1.5 text-xs text-sidebar-foreground/80">
        <div className="flex justify-between gap-3">
          <dt>{satellite.category === "artificial" ? "Span" : "Diameter"}</dt>
          <dd className="text-sidebar-foreground tabular-nums">
            {formatKm(satellite.diameterKm)}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>From center</dt>
          <dd className="text-sidebar-foreground tabular-nums">
            {formatKm(satellite.semiMajorAxisKm)}
          </dd>
        </div>
        {altitudeKm > 0 ? (
          <div className="flex justify-between gap-3">
            <dt>Above the surface</dt>
            <dd className="text-sidebar-foreground tabular-nums">
              {formatKm(altitudeKm)}
            </dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-3">
          <dt>One orbit</dt>
          <dd className="text-sidebar-foreground tabular-nums">
            {formatPeriod(satellite.periodSec)}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>On screen</dt>
          <dd className="text-sidebar-foreground tabular-nums">
            {pixelDiameter >= 1
              ? `${pixelDiameter.toFixed(pixelDiameter < 10 ? 1 : 0)} px`
              : "Marker"}
          </dd>
        </div>
        {satellite.rotationPeriodH != null ? (
          <div className="flex justify-between gap-3">
            <dt>One spin</dt>
            <dd className="text-right text-sidebar-foreground">
              {formatHours(satellite.rotationPeriodH)}
            </dd>
          </div>
        ) : null}
      </dl>
      {satellite.tidalLocked ? (
        <p className="mt-3 text-xs leading-snug text-sidebar-foreground/80">
          The same face points at {model.host.name}. The tick on the canvas
          marks that side.
        </p>
      ) : null}
      {satellite.referenceUrl ? (
        <a
          href={satellite.referenceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary underline underline-offset-2"
        >
          Source
          <ExternalLink aria-hidden className="size-3.5" />
          <span className="sr-only">(opens in new tab)</span>
        </a>
      ) : null}
    </section>
  )
}

function BarycenterCard({
  model,
  enabled,
  onEnabledChange,
}: {
  model: PlanetarySystemModel
  enabled: boolean
  onEnabledChange: (enabled: boolean) => void
}) {
  const offset = model.barycenter.offsetKm
  const fraction = model.barycenter.fractionOfHostRadius
  const hasOffset = offset != null && fraction != null
  const percent = hasOffset ? (fraction * 100).toFixed(1) : null
  const place = model.barycenter.isOutsideHost
    ? `outside ${model.host.name}`
    : `inside ${model.host.name}`

  return (
    <section className="rounded-xl border border-sidebar-border bg-sidebar/40 px-3 py-3">
      <h2 className="font-heading text-sm font-semibold text-sidebar-foreground">
        Barycenter orbits
      </h2>
      <p className="mt-2 text-sm leading-snug text-sidebar-foreground/85">
        A{" "}
        <ReadingKeyword
          variant="inline"
          popoverContent={
            <p className="max-w-xs text-sm leading-snug">
              The barycenter is the balance point of the system. The host and
              its main moon both orbit that point, on opposite sides.
            </p>
          }
          popoverContentProps={{
            side: "bottom",
            align: "start",
            className:
              "border border-sidebar-border bg-sidebar/95 text-sidebar-foreground backdrop-blur-sm",
          }}
        >
          barycenter
        </ReadingKeyword>{" "}
        is the balance point. Turn this on to orbit around that point instead of
        the host&apos;s center. Spacecraft stay with the host as it wobbles.
      </p>
      {hasOffset ? (
        <p className="mt-2 text-xs leading-snug text-sidebar-foreground/80">
          The balance point sits {formatKm(offset)} from the center of{" "}
          {model.host.name}. That is {percent}% of its radius, so it is {place}.
        </p>
      ) : (
        <p className="mt-2 text-xs leading-snug text-sidebar-foreground/80">
          This snapshot has no barycenter distance for {model.host.name}.
        </p>
      )}
      <Button
        type="button"
        variant={enabled ? "default" : "secondary"}
        size="sm"
        className="mt-3 w-full"
        disabled={!hasOffset}
        aria-pressed={enabled}
        onClick={() => onEnabledChange(!enabled)}
      >
        {enabled ? "Hide barycenter orbits" : "Show barycenter orbits"}
      </Button>
    </section>
  )
}

export function SystemLeftSidebarPortal({
  primary,
  systems,
  selectedBodyId,
  pxPerKmSize,
  barycenterEnabled,
  onBarycenterEnabledChange,
}: {
  primary: PlanetarySystemModel
  systems: readonly PlanetarySystemModel[]
  selectedBodyId: string | null
  pxPerKmSize: number
  barycenterEnabled: boolean
  onBarycenterEnabledChange: (enabled: boolean) => void
}) {
  const { leftSidebarContentMount } = useAppHeaderSlots()
  if (!leftSidebarContentMount) return null

  const parsed = selectedBodyId ? splitSystemBodyId(selectedBodyId) : null
  const model =
    systems.find((system) => system.slug === parsed?.slug) ?? primary
  const localId = parsed?.localId ?? HOST_LOCAL_ID

  return createPortal(
    <div className="flex flex-col gap-2">
      <BarycenterCard
        model={primary}
        enabled={barycenterEnabled}
        onEnabledChange={onBarycenterEnabledChange}
      />
      <BodyDetail model={model} localId={localId} pxPerKmSize={pxPerKmSize} />
    </div>,
    leftSidebarContentMount
  )
}
