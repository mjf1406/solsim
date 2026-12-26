import { Link } from "@tanstack/react-router"
import { Download } from "lucide-react"

import {
  HeaderSlotPortal,
  useAppHeaderSlots,
} from "@/components/navigation/app-header-slots"
import { Button } from "@/components/ui/button"
import type { PageExportTarget } from "@/lib/export/page-export-target"

export function PageExportButton({
  target,
  className,
}: {
  target: PageExportTarget
  className?: string
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className={className}
      asChild
    >
      <Link
        to="/teachers/diagrams/$itemId"
        params={{ itemId: target.itemId }}
        search={target.search ?? {}}
      >
        <Download />
        Export
      </Link>
    </Button>
  )
}

export function PageExportHeaderButton({
  target,
}: {
  target: PageExportTarget
}) {
  const { rightMount } = useAppHeaderSlots()
  return (
    <HeaderSlotPortal side="right" mount={rightMount}>
      <PageExportButton target={target} />
    </HeaderSlotPortal>
  )
}
