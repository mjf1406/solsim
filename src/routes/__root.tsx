import { createRootRoute, Outlet } from "@tanstack/react-router"

import { ExportQueueProvider } from "@/components/export/export-queue-provider"
import { AppHeaderSlotsProvider } from "@/components/navigation/app-header-slots"
import { AppHeader } from "@/components/navigation/app-header"
import { TooltipProvider } from "@/components/ui/tooltip"

function RootLayout() {
  return (
    <AppHeaderSlotsProvider>
      <TooltipProvider delayDuration={0}>
        <ExportQueueProvider>
          <AppHeader />
          <div className="flex min-h-svh flex-col pt-(--app-header-h)">
            <Outlet />
          </div>
        </ExportQueueProvider>
      </TooltipProvider>
    </AppHeaderSlotsProvider>
  )
}

export const Route = createRootRoute({ component: RootLayout })
