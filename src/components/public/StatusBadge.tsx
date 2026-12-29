import {
  PROJECT_DEV_STATUS_LABELS,
  type ProjectDevStatus,
} from "@shared/constants/brand";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<ProjectDevStatus, string> = {
  deployed: "border-forest/40 bg-forest/15 text-forest",
  maintenance: "border-forest/30 bg-forest/10 text-forest",
  prototype: "border-amber/45 bg-amber/15 text-amber",
  in_development: "border-amber/35 bg-amber/10 text-amber",
  concept: "border-silver/60 bg-slate-muted/15 text-slate-muted",
  archived: "border-silver/50 bg-muted text-muted-foreground",
};

const LIGHT_SURFACE_OVERRIDES: Partial<Record<ProjectDevStatus, string>> = {
  prototype: "border-amber/50 bg-amber/15 text-ink",
  in_development: "border-amber/40 bg-amber/15 text-ink",
  concept: "border-silver bg-secondary text-navy/80",
};

export function ProjectStatusBadge({
  status,
  surface = "light",
  className,
}: {
  status: ProjectDevStatus;
  surface?: "light" | "dark";
  className?: string;
}) {
  const baseStyle =
    surface === "light" && LIGHT_SURFACE_OVERRIDES[status]
      ? LIGHT_SURFACE_OVERRIDES[status]
      : STATUS_STYLES[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider",
        baseStyle,
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          status === "deployed" || status === "maintenance"
            ? "bg-forest"
            : status === "prototype" || status === "in_development"
              ? "bg-amber"
              : "bg-slate-muted"
        )}
      />
      {PROJECT_DEV_STATUS_LABELS[status]}
    </span>
  );
}
