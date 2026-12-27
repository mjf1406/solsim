import { describe, expect, it } from "vite-plus/test"

import { catalogItemById } from "./catalog"
import { defaultAnimationExportSettings } from "./export-colors"
import {
  animationExportEtaLabel,
  animationExportEtaSeconds,
  animationExportPhaseLabel,
  animationExportRatio,
  animationPercent,
  animationQueueSummary,
  animationResultTitle,
  formatAnimationExportEta,
  createAnimationExportJob,
  enqueueAnimationJob,
  jobForCatalogItem,
  nextQueuedJob,
  patchAnimationJob,
  queuedAnimationJobs,
} from "./export-queue"
import { sceneStateFromItem } from "@/routes/_web/teachers/diagrams/-scene-state"

function item(id: string) {
  const found = catalogItemById(id)
  if (!found) throw new Error(`Missing catalog item ${id}`)
  return found
}

describe("animation export queue", () => {
  it("runs jobs in enqueue order", () => {
    const first = createAnimationExportJob({
      id: "job-1",
      item: item("moon-month"),
      state: sceneStateFromItem(item("moon-month")),
      settings: defaultAnimationExportSettings(),
    })
    const second = createAnimationExportJob({
      id: "job-2",
      item: item("seasons-year"),
      state: sceneStateFromItem(item("seasons-year")),
      settings: defaultAnimationExportSettings(),
    })
    const jobs = enqueueAnimationJob(enqueueAnimationJob([], first), second)
    expect(nextQueuedJob(jobs)?.id).toBe("job-1")
    const started = patchAnimationJob(jobs, "job-1", { status: "preparing" })
    expect(nextQueuedJob(started)?.id).toBe("job-2")
    expect(queuedAnimationJobs(started).map((job) => job.id)).toEqual(["job-2"])
  })

  it("snapshots scene state and settings at enqueue time", () => {
    const catalogItem = item("orbits-motion")
    const state = sceneStateFromItem(catalogItem)
    const settings = defaultAnimationExportSettings()
    const job = createAnimationExportJob({
      item: catalogItem,
      state,
      settings,
    })
    if (state.scene !== "orbits" || job.state.scene !== "orbits") {
      throw new Error("Expected orbits scene state")
    }
    state.playing = false
    settings.format = "gif"
    settings.fps = 12
    expect(job.state.playing).toBe(true)
    expect(job.settings.format).toBe("webm")
    expect(job.settings.fps).toBe(24)
  })

  it("reports capture and encode progress on the combined scale", () => {
    expect(animationExportRatio("capturing", 0, 100)).toBe(0)
    expect(animationExportRatio("capturing", 100, 100)).toBe(0.85)
    expect(animationExportRatio("encoding", 0, 100)).toBe(0.85)
    expect(animationExportRatio("encoding", 100, 100)).toBe(1)
    expect(animationPercent(0.856)).toBe(86)
  })

  it("labels the current packaging phase", () => {
    const job = createAnimationExportJob({
      item: item("day-length-spin"),
      state: sceneStateFromItem(item("day-length-spin")),
      settings: { ...defaultAnimationExportSettings(), format: "mp4" },
    })
    expect(animationExportPhaseLabel(job)).toBe("Waiting in queue")
    expect(
      animationExportPhaseLabel({
        ...job,
        status: "capturing",
        completed: 42,
        total: 192,
      })
    ).toBe("Capturing frame 42 of 192")
    expect(
      animationExportPhaseLabel({
        ...job,
        status: "encoding",
      })
    ).toBe("Encoding MP4")
  })

  it("finds the queued or running job for a catalog item", () => {
    const moon = createAnimationExportJob({
      id: "moon",
      item: item("moon-month"),
      state: sceneStateFromItem(item("moon-month")),
      settings: defaultAnimationExportSettings(),
    })
    const seasons = createAnimationExportJob({
      id: "seasons",
      item: item("seasons-year"),
      state: sceneStateFromItem(item("seasons-year")),
      settings: defaultAnimationExportSettings(),
    })
    const jobs = patchAnimationJob(
      enqueueAnimationJob(enqueueAnimationJob([], moon), seasons),
      "moon",
      { status: "capturing" }
    )
    expect(jobForCatalogItem(jobs, "moon-month")?.id).toBe("moon")
    expect(jobForCatalogItem(jobs, "seasons-year")?.status).toBe("queued")
    expect(animationQueueSummary(queuedAnimationJobs(jobs))).toBe(
      "1 more waiting"
    )
  })

  it("summarizes finished batches", () => {
    expect(
      animationResultTitle({ succeeded: ["Earth’s seasons"], failed: [] })
    ).toBe("Downloaded Earth’s seasons")
    expect(
      animationResultTitle({
        succeeded: ["Earth’s seasons", "Planets orbiting"],
        failed: [],
      })
    ).toBe("Downloaded 2 animations")
  })

  it("estimates remaining time from the current phase", () => {
    const job = createAnimationExportJob({
      item: item("day-length-spin"),
      state: sceneStateFromItem(item("day-length-spin")),
      settings: { ...defaultAnimationExportSettings(), format: "gif", fps: 24 },
    })
    expect(job.phaseStartedAt).toBeNull()
    expect(
      animationExportEtaSeconds(
        { ...job, status: "preparing", phaseStartedAt: 0 },
        4_000
      )
    ).toBeNull()
    expect(
      animationExportEtaLabel(
        {
          ...job,
          status: "capturing",
          completed: 1,
          total: 100,
          phaseStartedAt: 0,
        },
        2_000
      )
    ).toBe("Estimating time remaining…")

    const capturingGif = {
      ...job,
      status: "capturing" as const,
      completed: 10,
      total: 100,
      phaseStartedAt: 0,
    }
    expect(animationExportEtaSeconds(capturingGif, 10_000)).toBe(90)

    const capturingWebm = {
      ...capturingGif,
      settings: { ...job.settings, format: "webm" as const },
    }
    expect(animationExportEtaSeconds(capturingWebm, 10_000)).toBeCloseTo(
      90 + 100 / 24
    )

    expect(
      animationExportEtaSeconds(
        {
          ...job,
          status: "encoding",
          completed: 20,
          total: 100,
          phaseStartedAt: 0,
        },
        4_000
      )
    ).toBe(16)

    expect(
      animationExportEtaLabel(
        { ...job, status: "saving", phaseStartedAt: 0 },
        0
      )
    ).toBe("Starting download")
  })

  it("formats remaining-time labels", () => {
    expect(formatAnimationExportEta(3)).toBe("A few seconds remaining")
    expect(formatAnimationExportEta(45)).toBe("About 45 seconds remaining")
    expect(formatAnimationExportEta(90)).toBe("About 2 minutes remaining")
    expect(formatAnimationExportEta(60)).toBe("About 1 minute remaining")
  })
})
