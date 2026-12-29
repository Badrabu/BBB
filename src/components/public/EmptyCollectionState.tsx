import { Link } from "react-router";
import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyCollectionStateProps {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onReset?: () => void;
  resetLabel?: string;
}

export function EmptyCollectionState({
  icon: Icon,
  eyebrow,
  title,
  description,
  actionLabel,
  actionTo,
  onReset,
  resetLabel = "Clear filters",
}: EmptyCollectionStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-silver bg-pure/70 px-6 py-14 text-center sm:px-10">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-silver bg-ivory text-forest">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.2em] text-forest">
        {eyebrow}
      </p>
      <h2 className="mt-2 font-display text-xl font-semibold text-ink sm:text-2xl">
        {title}
      </h2>
      <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onReset && (
          <Button type="button" variant="outline" onClick={onReset}>
            {resetLabel}
          </Button>
        )}
        {actionLabel && actionTo && (
          <Button asChild variant="default">
            <Link to={actionTo}>
              {actionLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
