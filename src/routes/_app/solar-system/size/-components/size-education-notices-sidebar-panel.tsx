import { useReducer } from "react"

import {
  DismissibleTip,
  DismissibleTipLabel,
} from "@/components/banners/dismissible-tip"
import { WarningBanner } from "@/components/banners/warning-banner"
import { ReadingKeyword } from "@/components/reading/reading-keyword"

const HEADS_UP_DISMISSED_KEY = "solsim.solar-system.size.heads-up-dismissed"
const KEYWORD_TIP_DISMISSED_KEY =
  "solsim.solar-system.size.keyword-tip-dismissed"

const EDUCATION_NOTICE_KEYS = [
  HEADS_UP_DISMISSED_KEY,
  KEYWORD_TIP_DISMISSED_KEY,
] as const

function allEducationNoticesDismissed() {
  if (typeof window === "undefined") return false
  return EDUCATION_NOTICE_KEYS.every(
    (key) => window.localStorage.getItem(key) === "1"
  )
}

/** Education notices as a fixed overlay under the app header; individually dismissable. */
export function SizePageEducationNoticesSidebarContent() {
  const [, bumpStrip] = useReducer((count: number) => count + 1, 0)

  if (allEducationNoticesDismissed()) return null

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-[25] overflow-visible px-3 pt-2 pb-3 sm:px-4">
      <div className="pointer-events-auto mx-auto flex w-full max-w-2xl flex-col gap-2">
        <WarningBanner
          storageKey={HEADS_UP_DISMISSED_KEY}
          dismissSrLabel="Dismiss heads up notice"
          title="Heads up"
          onDismissed={bumpStrip}
        >
          <p className="mt-1 text-sidebar-foreground/90">
            This page is only about sizes. It shows how wide the Sun, planets,
            and other bodies are.
          </p>
        </WarningBanner>

        <DismissibleTip
          storageKey={KEYWORD_TIP_DISMISSED_KEY}
          variant="sky"
          dismissSrLabel="Dismiss keyword tip"
          onDismissed={bumpStrip}
        >
          <p>
            <DismissibleTipLabel variant="sky">Tip:</DismissibleTipLabel> Key
            words look like <ReadingKeyword>this</ReadingKeyword>. Tap one to
            learn what it means.
          </p>
        </DismissibleTip>
      </div>
    </div>
  )
}
