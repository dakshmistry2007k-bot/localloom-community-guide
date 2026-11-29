import type { OpenStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STYLES: Record<OpenStatus["state"], string> = {
  open: "bg-success-soft text-success",
  closing_soon: "bg-warning-soft text-warning",
  closed: "bg-muted text-muted-foreground",
  unknown: "bg-secondary text-secondary-foreground border border-dashed border-border",
  out_of_season: "bg-muted text-muted-foreground",
  closed_permanently: "bg-destructive/10 text-destructive",
};

export function OpenBadge({ status, className }: { status: OpenStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", STYLES[status.state], className)}>
      <span className={cn("size-1.5 rounded-full bg-current", status.state === "unknown" && "opacity-50")} aria-hidden="true" />
      {status.label}
    </span>
  );
}
