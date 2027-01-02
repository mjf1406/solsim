import type { ReactNode } from "react"
import { useEffect, useState } from "react"
import { Link, useRouterState } from "@tanstack/react-router"
import { MenuIcon } from "lucide-react"

import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { useIsMobile } from "@/hooks/use-mobile"
import { ThemeToggle } from "@/components/theme/theme-toggle"
import { Badge } from "@/components/ui/badge"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { sequenceForPath } from "@/lib/lessons/sequence"
import {
  mainNav,
  type MainNavChildLink,
  type MainNavGroup,
  type MainNavLink,
  type MainNavSection,
} from "@/lib/navigation/main-nav"
import { cn } from "@/lib/utils"

/** Full desktop nav needs more room than the 768px sidebar breakpoint. */
const COMPACT_NAV_BREAKPOINT = 1024

function useIsCompactNav() {
  const [isCompact, setIsCompact] = useState(() => {
    if (typeof window === "undefined") return false
    return window.innerWidth < COMPACT_NAV_BREAKPOINT
  })

  useEffect(() => {
    const query = window.matchMedia(
      `(max-width: ${COMPACT_NAV_BREAKPOINT - 1}px)`
    )
    const onChange = () => {
      setIsCompact(window.innerWidth < COMPACT_NAV_BREAKPOINT)
    }
    query.addEventListener("change", onChange)
    return () => query.removeEventListener("change", onChange)
  }, [])

  return isCompact
}

export function NavItem({
  to,
  hash,
  search,
  params,
  children,
}: {
  to: string
  hash?: string
  search?: MainNavLink["search"]
  params?: MainNavLink["params"]
  children: ReactNode
}) {
  const base =
    "relative rounded-xl px-3 py-2 font-heading tracking-wide transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"

  const active =
    "text-foreground ring-1 ring-primary/30 shadow-[0_0_0_1px_color-mix(in_oklch,var(--primary)_55%,transparent),0_10px_30px_-18px_color-mix(in_oklch,var(--primary)_75%,transparent)] bg-[radial-gradient(120%_120%_at_50%_20%,color-mix(in_oklch,var(--primary)_22%,transparent)_0%,color-mix(in_oklch,var(--primary)_10%,transparent)_28%,transparent_70%)]"

  return (
    <Button asChild variant="ghost" className="px-0">
      <Link
        to={to}
        {...(hash != null ? { hash } : {})}
        {...(search != null ? { search } : {})}
        {...(params != null ? { params } : {})}
        className={cn(base, "text-muted-foreground hover:text-foreground")}
        activeProps={{
          className: cn(base, active),
          "aria-current": "page",
        }}
      >
        {children}
      </Link>
    </Button>
  )
}

function NavChildLabel({ item }: { item: MainNavChildLink }) {
  return (
    <>
      {item.number != null ? (
        <span className="w-4 shrink-0 text-right text-muted-foreground/70 tabular-nums">
          {item.number}
        </span>
      ) : null}
      <span>{item.label}</span>
    </>
  )
}

function DisabledNavRow({
  item,
  className,
}: {
  item: MainNavChildLink
  className: string
}) {
  return (
    <span
      aria-disabled="true"
      className={cn(
        className,
        "flex w-full cursor-default items-center justify-between gap-2"
      )}
    >
      <span className="flex min-w-0 items-baseline gap-2 opacity-40">
        <NavChildLabel item={item} />
      </span>
      {item.badge ? (
        <Badge variant="secondary" className="shrink-0">
          {item.badge}
        </Badge>
      ) : null}
    </span>
  )
}

function LessonSectionList({
  sections,
  pathname,
  linkClass,
  onNavigate,
}: {
  sections: MainNavSection[]
  pathname: string
  linkClass: string
  onNavigate?: () => void
}) {
  const openId = sequenceForPath(pathname)?.id ?? sections[0]?.id
  return (
    <Accordion
      type="single"
      collapsible
      defaultValue={openId}
      className="w-full rounded-none border-0"
    >
      {sections.map((section) => (
        <AccordionItem
          key={section.id}
          value={section.id}
          className="border-0 not-last:border-b-0"
        >
          <AccordionTrigger className="rounded-xl px-3 py-2 font-heading text-sm hover:no-underline">
            {section.label}
          </AccordionTrigger>
          <AccordionContent className="px-0 pb-2">
            <ul className="flex flex-col gap-0.5">
              {section.items.map((item) => (
                <li key={item.to}>
                  {item.disabled ? (
                    <DisabledNavRow
                      item={item}
                      className={cn(linkClass, "py-2 text-muted-foreground")}
                    />
                  ) : (
                    <Link
                      to={item.to}
                      {...(item.search != null ? { search: item.search } : {})}
                      {...(item.hash != null ? { hash: item.hash } : {})}
                      {...(item.params != null ? { params: item.params } : {})}
                      onClick={onNavigate}
                      className={cn(
                        linkClass,
                        "flex items-baseline gap-2 py-2 text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                      )}
                      activeProps={{
                        className: cn(
                          linkClass,
                          "flex items-baseline gap-2 py-2",
                          "bg-[radial-gradient(120%_120%_at_50%_20%,color-mix(in_oklch,var(--primary)_22%,transparent)_0%,color-mix(in_oklch,var(--primary)_10%,transparent)_28%,transparent_70%)] text-foreground shadow-[0_0_0_1px_color-mix(in_oklch,var(--primary)_55%,transparent),0_10px_30px_-18px_color-mix(in_oklch,var(--primary)_75%,transparent)] ring-1 ring-primary/30"
                        ),
                        "aria-current": "page",
                      }}
                    >
                      <NavChildLabel item={item} />
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}

function GroupItems({
  group,
  pathname,
  linkClass,
  onNavigate,
}: {
  group: MainNavGroup
  pathname: string
  linkClass: string
  onNavigate?: () => void
}) {
  if (group.sections) {
    return (
      <LessonSectionList
        sections={group.sections}
        pathname={pathname}
        linkClass={linkClass}
        onNavigate={onNavigate}
      />
    )
  }
  return (
    <ul className="flex flex-col gap-0.5">
      {group.items.map((item) => (
        <li
          key={[
            item.to,
            item.label,
            item.hash ?? "",
            item.params?.systemId ?? "",
          ].join("|")}
        >
          {item.disabled ? (
            <DisabledNavRow
              item={item}
              className={cn(linkClass, "py-2 text-muted-foreground")}
            />
          ) : (
            <Link
              to={item.to}
              {...(item.search != null ? { search: item.search } : {})}
              {...(item.hash != null ? { hash: item.hash } : {})}
              {...(item.params != null ? { params: item.params } : {})}
              onClick={onNavigate}
              className={cn(
                linkClass,
                "flex items-baseline gap-2 py-2 text-muted-foreground hover:bg-accent/50 hover:text-foreground"
              )}
              activeProps={{
                className: cn(linkClass, "flex items-baseline gap-2 py-2"),
                "aria-current": "page",
              }}
            >
              <NavChildLabel item={item} />
            </Link>
          )}
        </li>
      ))}
    </ul>
  )
}

function MobileMainNavSheet() {
  const [open, setOpen] = useState(false)
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  const navLinkClass =
    "relative flex w-full rounded-xl px-3 py-3 font-heading tracking-wide transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"

  const navLinkActive =
    "text-foreground ring-1 ring-primary/30 shadow-[0_0_0_1px_color-mix(in_oklch,var(--primary)_55%,transparent),0_10px_30px_-18px_color-mix(in_oklch,var(--primary)_75%,transparent)] bg-[radial-gradient(120%_120%_at_50%_20%,color-mix(in_oklch,var(--primary)_22%,transparent)_0%,color-mix(in_oklch,var(--primary)_10%,transparent)_28%,transparent_70%)]"

  const close = () => setOpen(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="shrink-0"
        aria-label="Open menu"
        onClick={() => setOpen(true)}
      >
        <MenuIcon className="size-5" />
      </Button>
      <SheetContent
        side="left"
        className="flex w-[min(20rem,calc(100vw-2rem))] flex-col gap-0 p-0 sm:max-w-sm"
      >
        <SheetHeader className="border-b px-6 py-4 text-left">
          <SheetTitle className="font-heading">Menu</SheetTitle>
          <SheetDescription className="sr-only">
            Site navigation links
          </SheetDescription>
        </SheetHeader>
        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 py-4 pb-8 font-heading">
          {mainNav.map((entry) =>
            entry.kind === "link" ? (
              <Link
                key={entry.to + (entry.hash ?? "")}
                to={entry.to}
                {...(entry.hash != null ? { hash: entry.hash } : {})}
                {...(entry.search != null ? { search: entry.search } : {})}
                {...(entry.params != null ? { params: entry.params } : {})}
                onClick={close}
                className={cn(
                  navLinkClass,
                  "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                )}
                activeProps={{
                  className: cn(navLinkClass, navLinkActive),
                  "aria-current": "page",
                }}
              >
                {entry.label}
              </Link>
            ) : (
              <Accordion
                key={entry.label}
                type="single"
                collapsible
                className="rounded-2xl border bg-muted/30"
              >
                <AccordionItem value={entry.label} className="border-0">
                  <AccordionTrigger className="rounded-2xl px-3 py-3 font-heading hover:no-underline">
                    {entry.label}
                  </AccordionTrigger>
                  <AccordionContent className="px-0 pb-3">
                    <div className="px-3">
                      <GroupItems
                        group={entry}
                        pathname={pathname}
                        linkClass={navLinkClass}
                        onNavigate={close}
                      />
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            )
          )}
        </nav>
      </SheetContent>
    </Sheet>
  )
}

export function AppHeader() {
  const isMobile = useIsMobile()
  const isCompactNav = useIsCompactNav()
  const { setLeftMount, setRightMount, leftSlotOccupied, rightSlotOccupied } =
    useAppHeaderSlots()
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  const navTriggerClass = cn(
    navigationMenuTriggerStyle(),
    "font-heading tracking-wide text-muted-foreground hover:text-foreground data-open:text-foreground"
  )

  const navLinkClass =
    "relative rounded-xl px-3 py-2 font-heading tracking-wide transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"

  const navLinkActive =
    "text-foreground ring-1 ring-primary/30 shadow-[0_0_0_1px_color-mix(in_oklch,var(--primary)_55%,transparent),0_10px_30px_-18px_color-mix(in_oklch,var(--primary)_75%,transparent)] bg-[radial-gradient(120%_120%_at_50%_20%,color-mix(in_oklch,var(--primary)_22%,transparent)_0%,color-mix(in_oklch,var(--primary)_10%,transparent)_28%,transparent_70%)]"

  const gridCols = cn(
    "grid h-full items-center gap-2 px-2 sm:px-3",
    !leftSlotOccupied && !rightSlotOccupied && "grid-cols-[0fr_1fr_auto]",
    leftSlotOccupied &&
      !rightSlotOccupied &&
      "grid-cols-[minmax(2.25rem,auto)_1fr_auto]",
    !leftSlotOccupied &&
      rightSlotOccupied &&
      "grid-cols-[0fr_1fr_minmax(2.25rem,auto)]",
    leftSlotOccupied &&
      rightSlotOccupied &&
      "grid-cols-[minmax(2.25rem,auto)_1fr_minmax(2.25rem,auto)]"
  )

  const slotCell = (occupied: boolean, align: "start" | "end") =>
    cn(
      "flex min-h-9 items-center overflow-hidden transition-[min-width,opacity] duration-150",
      occupied ? "min-w-9" : "pointer-events-none max-w-0 min-w-0 opacity-0",
      align === "start" ? "justify-start" : "justify-end"
    )

  return (
    <header className="fixed inset-x-0 top-0 z-30 h-(--app-header-h) border-b bg-background/70 text-sm shadow-sm backdrop-blur">
      {isCompactNav ? (
        <div className="flex h-full items-center gap-2 px-2 sm:px-3">
          {isMobile ? null : (
            <div
              ref={setLeftMount}
              className={slotCell(leftSlotOccupied, "start")}
            />
          )}
          <MobileMainNavSheet />
          <div className="min-w-0 flex-1" aria-hidden />
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
            <ThemeToggle />
            <div
              ref={setRightMount}
              className={slotCell(rightSlotOccupied, "end")}
            />
          </div>
        </div>
      ) : (
        <div className={cn("grid h-full", gridCols)}>
          <div
            ref={setLeftMount}
            className={slotCell(leftSlotOccupied, "start")}
          />

          <nav
            className="flex min-w-0 flex-wrap items-center justify-center gap-x-1 gap-y-0.5 sm:gap-2"
            aria-label="Main"
          >
            {mainNav.map((entry) =>
              entry.kind === "link" ? (
                <NavItem
                  key={entry.to + (entry.hash ?? "")}
                  to={entry.to}
                  hash={entry.hash}
                  search={entry.search}
                  params={entry.params}
                >
                  {entry.label}
                </NavItem>
              ) : (
                <NavigationMenu key={entry.label} viewport={false}>
                  <NavigationMenuList className="gap-0">
                    <NavigationMenuItem>
                      <NavigationMenuTrigger className={navTriggerClass}>
                        {entry.label}
                      </NavigationMenuTrigger>
                      <NavigationMenuContent className="font-heading">
                        <div
                          className={cn(
                            "w-[min(20rem,calc(100vw-2rem))]",
                            entry.sections &&
                              "max-h-[min(32rem,calc(100svh-6rem))] overflow-y-auto"
                          )}
                        >
                          {entry.sections ? (
                            <LessonSectionList
                              sections={entry.sections}
                              pathname={pathname}
                              linkClass={navLinkClass}
                            />
                          ) : (
                            <ul className="grid gap-0.5">
                              {entry.items.map((item) => (
                                <li
                                  key={
                                    item.to +
                                    (item.hash ?? "") +
                                    String(item.params?.systemId ?? "")
                                  }
                                >
                                  {item.disabled ? (
                                    <DisabledNavRow
                                      item={item}
                                      className={cn(
                                        navLinkClass,
                                        "text-muted-foreground"
                                      )}
                                    />
                                  ) : (
                                    <NavigationMenuLink asChild>
                                      <Link
                                        to={item.to}
                                        {...(item.search != null
                                          ? { search: item.search }
                                          : {})}
                                        {...(item.hash != null
                                          ? { hash: item.hash }
                                          : {})}
                                        {...(item.params != null
                                          ? { params: item.params }
                                          : {})}
                                        className={cn(
                                          navLinkClass,
                                          "text-muted-foreground hover:text-foreground"
                                        )}
                                        activeProps={{
                                          className: cn(
                                            navLinkClass,
                                            navLinkActive
                                          ),
                                          "aria-current": "page",
                                        }}
                                      >
                                        {item.label}
                                      </Link>
                                    </NavigationMenuLink>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </NavigationMenuContent>
                    </NavigationMenuItem>
                  </NavigationMenuList>
                </NavigationMenu>
              )
            )}
          </nav>

          <div className="flex min-h-9 items-center justify-end gap-0.5 sm:gap-1">
            <ThemeToggle />
            <div
              ref={setRightMount}
              className={slotCell(rightSlotOccupied, "end")}
            />
          </div>
        </div>
      )}
    </header>
  )
}
