import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  ExternalLink,
  GitBranch,
  Search,
  Wrench,
} from "lucide-react";
import {
  PROJECT_DEV_STATUSES,
  PROJECT_DEV_STATUS_LABELS,
  type ProjectDevStatus,
} from "@shared/constants/brand";
import type { CategoryRecord, ProjectRecord } from "@shared/types/cms";
import { fetchPublicProjects } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { usePageMeta } from "@/lib/seo";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Reveal } from "@/components/motion/Reveal";
import { ProjectStatusBadge } from "@/components/public/StatusBadge";
import { EmptyCollectionState } from "@/components/public/EmptyCollectionState";
import { cn } from "@/lib/utils";

export function WorkshopPage() {
  usePageMeta({
    title: "The Workshop",
    description:
      "Software applications, digital products and experiments from BUILT BY BADRDEEN.",
    canonicalPath: "/workshop",
  });

  useEffect(() => {
    trackEvent({ eventType: "workshop_visit", path: "/workshop" });
  }, []);

  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [activeCategory, setActiveCategory] = useState("");
  const [activeDevStatus, setActiveDevStatus] = useState<"" | ProjectDevStatus>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      fetchPublicProjects(
        {
          category: activeCategory || undefined,
          devStatus: activeDevStatus || undefined,
          q: searchQuery || undefined,
        },
        controller.signal
      )
        .then((res) => {
          setProjects(res.items);
          setCategories(res.categories);
          setLoading(false);
        })
        .catch((err) => {
          if (err?.name !== "AbortError") {
            setError("Unable to load workshop projects right now.");
            setLoading(false);
          }
        });
    }, 150);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeCategory, activeDevStatus, searchQuery]);

  const hasFilters = Boolean(
    activeCategory || activeDevStatus || searchQuery.trim()
  );

  return (
    <div>
      {/* Adaptive Dark Technology Header Band */}
      <section className="surface-dark border-b border-border">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-12 sm:px-6 sm:pb-16 sm:pt-16 lg:px-8">
          <Reveal className="max-w-3xl space-y-4">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="font-mono text-xs text-slate-muted">
                02
              </span>
              <span aria-hidden="true" className="h-px w-6 bg-amber" />
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber">
                THE WORKSHOP
              </p>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-ivory sm:text-4xl lg:text-5xl">
              Software applications, products & experiments
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-slate-muted sm:text-lg">
              Every project is labeled with its exact development stage — from early
              concept and prototype through production deployment.
            </p>
          </Reveal>

          {/* Search & Status Filters */}
          <div className="mt-10 space-y-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-sm">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-muted"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search projects or technologies..."
                  aria-label="Search workshop projects"
                  className="border-border bg-navy pl-10 text-ivory placeholder:text-slate-muted"
                />
              </div>

              {categories.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveCategory("")}
                    className={cn(
                      "cursor-pointer rounded-md border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors",
                      activeCategory === ""
                        ? "border-amber bg-amber text-ink"
                        : "border-border bg-navy text-slate-muted hover:text-ivory"
                    )}
                  >
                    All Categories
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        setActiveCategory((prev) => (prev === cat.slug ? "" : cat.slug))
                      }
                      className={cn(
                        "cursor-pointer rounded-md border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors",
                        activeCategory === cat.slug
                          ? "border-amber bg-amber text-ink"
                          : "border-border bg-navy text-slate-muted hover:text-ivory"
                      )}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Filter by development status"
            >
              <span className="mr-1 font-mono text-[11px] uppercase tracking-wider text-slate-muted">
                Status:
              </span>
              <button
                type="button"
                onClick={() => setActiveDevStatus("")}
                className={cn(
                  "cursor-pointer rounded border px-2.5 py-1 font-mono text-[11px] transition-colors",
                  activeDevStatus === ""
                    ? "border-ivory bg-ivory text-ink"
                    : "border-border text-slate-muted hover:text-ivory"
                )}
              >
                Any
              </button>
              {PROJECT_DEV_STATUSES.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() =>
                    setActiveDevStatus((prev) => (prev === status ? "" : status))
                  }
                  className={cn(
                    "cursor-pointer rounded border px-2.5 py-1 font-mono text-[11px] transition-colors",
                    activeDevStatus === status
                      ? "border-ivory bg-ivory text-ink"
                      : "border-border text-slate-muted hover:text-ivory"
                  )}
                >
                  {PROJECT_DEV_STATUS_LABELS[status]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Project Grid */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        {error && (
          <div
            role="alert"
            className="mb-8 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid gap-8 md:grid-cols-2">
            {[0, 1].map((n) => (
              <div
                key={n}
                className="overflow-hidden rounded-xl border border-silver bg-pure"
              >
                <Skeleton className="aspect-[16/9] w-full rounded-none" />
                <div className="space-y-3 p-6">
                  <Skeleton className="h-5 w-28" />
                  <Skeleton className="h-7 w-2/3" />
                  <Skeleton className="h-16 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : projects.length === 0 ? (
          <EmptyCollectionState
            icon={Wrench}
            eyebrow={hasFilters ? "No Matches" : "The Workshop"}
            title={
              hasFilters
                ? "No published projects match these filters"
                : "Published projects will appear here"
            }
            description={
              hasFilters
                ? "Try clearing your status, category, or search filters."
                : "Software applications, prototypes, and technical experiments are published directly from The Workshop CMS once verified."
            }
            onReset={
              hasFilters
                ? () => {
                    setActiveCategory("");
                    setActiveDevStatus("");
                    setSearchQuery("");
                  }
                : undefined
            }
            actionLabel="Discuss a project or collaboration"
            actionTo="/connect"
          />
        ) : (
          <div className="grid gap-8 md:grid-cols-2">
            {projects.map((project, idx) => {
              const primaryImage =
                project.cover_url ||
                project.images.find((i) => i.is_primary)?.url ||
                project.images[0]?.url ||
                null;

              return (
                <Reveal key={project.id} delay={idx * 0.04}>
                  <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-silver bg-pure transition-all duration-200 hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-[0_14px_34px_rgba(11,18,32,0.06)]">
                    <Link
                      to={`/workshop/${project.slug}`}
                      className="block aspect-[16/9] w-full overflow-hidden border-b border-silver bg-ink"
                    >
                      {primaryImage ? (
                        <img
                          src={primaryImage}
                          alt={project.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col justify-between p-6 text-ivory">
                          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-amber">
                            {project.category?.name ?? "Software Project"}
                          </span>
                          <span className="font-display text-2xl font-bold tracking-tight text-ivory/90">
                            {project.name}
                          </span>
                        </div>
                      )}
                    </Link>

                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <ProjectStatusBadge
                            status={project.development_status}
                            surface="light"
                          />
                          {project.category && (
                            <span className="font-mono text-[11px] text-muted-foreground">
                              {project.category.name}
                            </span>
                          )}
                        </div>

                        <h2 className="mt-4 font-display text-xl font-bold tracking-tight text-ink">
                          <Link
                            to={`/workshop/${project.slug}`}
                            className="transition-colors hover:text-forest"
                          >
                            {project.name}
                          </Link>
                        </h2>

                        {project.short_description && (
                          <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-navy/80">
                            {project.short_description}
                          </p>
                        )}

                        {project.tech_stack.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {project.tech_stack.slice(0, 6).map((tech) => (
                              <span
                                key={tech}
                                className="rounded border border-silver/80 bg-ivory px-2 py-0.5 font-mono text-[11px] text-navy/80"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-silver/70 pt-4">
                        <Link
                          to={`/workshop/${project.slug}`}
                          className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink transition-colors hover:text-forest"
                        >
                          <span>Inspect project</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>

                        <div className="flex items-center gap-4">
                          {project.live_url && (
                            <a
                              href={project.live_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() =>
                                trackEvent({
                                  eventType: "demo_click",
                                  path: `/workshop/${project.slug}`,
                                  entityType: "project",
                                  entitySlug: project.slug,
                                })
                              }
                              className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-forest hover:underline"
                            >
                              <span>Live</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                          {project.github_url && (
                            <a
                              href={project.github_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() =>
                                trackEvent({
                                  eventType: "github_click",
                                  path: `/workshop/${project.slug}`,
                                  entityType: "project",
                                  entitySlug: project.slug,
                                })
                              }
                              className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground hover:text-ink"
                            >
                              <GitBranch className="h-3 w-3" aria-hidden="true" />
                              <span>GitHub</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
