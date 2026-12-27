import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router"

import { cn } from "@/lib/utils"

export const Route = createFileRoute("/_web")({
  component: RouteComponent,
})

function RouteComponent() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  const isHome = pathname === "/"

  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 scrollbar-stable flex-col overflow-y-auto",
        !isHome && "p-4 lg:p-8"
      )}
    >
      <Outlet />
    </div>
  )
}
