import { ChevronDown } from "lucide-react"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { cn } from "@/lib/utils"
import type {
  TopicId,
  TopicLesson,
} from "@/lib/solar-system/systems/system-topics"

export function SystemExploreTopics({
  topics,
  activeTopicId,
  onSelectTopic,
}: {
  topics: readonly TopicLesson[]
  activeTopicId: TopicId | null
  onSelectTopic: (topicId: TopicId) => void
}) {
  if (topics.length === 0) return null

  return (
    <Collapsible
      defaultOpen
      className="group/topics rounded-xl border border-sidebar-border bg-sidebar/40 px-3 py-2"
    >
      <div className="flex items-center gap-2">
        <CollapsibleTrigger className="rounded-md px-1 py-1 text-left text-sm font-medium text-sidebar-foreground outline-none hover:bg-sidebar-accent/60 focus-visible:ring-2 focus-visible:ring-sidebar-ring">
          Explore topics
        </CollapsibleTrigger>
        <span className="text-xs text-sidebar-foreground/60">
          {topics.length}
        </span>
        <CollapsibleTrigger
          className="ml-auto flex size-8 items-center justify-center rounded-md text-sidebar-foreground outline-none hover:bg-sidebar-accent/60 focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          aria-label="Show or hide topics"
        >
          <ChevronDown
            aria-hidden
            className="size-4 transition-transform duration-200 group-data-[state=open]/topics:rotate-180"
          />
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent>
        <ul className="mt-2 space-y-1 border-t border-sidebar-border/80 pt-2">
          {topics.map((topic) => {
            const active = topic.id === activeTopicId
            return (
              <li key={topic.id}>
                <button
                  type="button"
                  aria-pressed={active}
                  className={cn(
                    "w-full rounded-md px-2 py-1.5 text-left text-sm leading-snug",
                    active
                      ? "bg-sidebar-accent text-sidebar-foreground"
                      : "text-sidebar-foreground/85 hover:bg-sidebar-accent/60"
                  )}
                  onClick={() => onSelectTopic(topic.id)}
                >
                  {topic.title}
                </button>
              </li>
            )
          })}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  )
}
