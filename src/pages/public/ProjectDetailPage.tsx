import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowLeft,
  BookText,
  Calendar,
  CheckCircle2,
  ExternalLink,
  GitBranch,
  MessageSquare,
  Wrench,
} from "lucide-react";
import type { ProjectRecord } from "@shared/types/cms";
import { ApiError, fetchPublicProjectBySlug } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { usePageMeta } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Reveal } from "@/components/motion/Reveal";
import { ProjectStatusBadge } from "@/components/public/StatusBadge";
import { EmptyCollectionState } from "@/components/public/EmptyCollectionState";
import { cn } from "@/lib/utils";

export function ProjectDetailPage() {
  const { slug = "" } = useParams();
  const [project, setProject] = useState<ProjectRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeImageUrl, setActiveImageUrl] = useState<string | null>(null);
  const [activeCaption, setActiveCaption] = useState<string>("");

  useEffect(() => {
    if (!slug) return;
    const controller = new AbortController();
    setLoading(true);
    setNotFound(false);
    setError(null);

    fetchPublicProjectBySlug(slug, controller.signal)
      .then((res) => {
        setProject(res.item);
        const firstUrl =
          res.item.cover_url ||
          res.item.images.find((i) => i.is_primary)?.url ||
          res.item.images[0]?.url ||
          null;
        setActiveImageUrl(firstUrl);
        setActiveCaption("");
        setLoading(false);
        trackEvent({
          eventType: "project_view",
          path: `/workshop/${res.item.slug}`,
          entityType: "project",
          entitySlug: res.item.slug,
        });
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
        } else {
          setError("Unable to load this project right now.");
        }
        setLoading(false);
      });

    return () => controller.abort();
  }, [slug]);

  usePageMeta({
    title: project ? project.seo_title || project.name : "Project",
    description: project
      ? project.seo_description || project.short_description || undefined
      : undefined,
    canonicalPath: `/workshop/${slug}`,
    ogImage: project?.social_image_url || project?.cover_url || undefined,
    ogType: "article",
    noIndex: notFound,
  });

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="mt-6 h-12 w-2/3" />
        <Skeleton className="mt-8 aspect-[16/9] w-full rounded-xl" />
      </div>
    );
  }

  if (notFound || !project) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyCollectionState
          icon={Wrench}
          eyebrow={error ? "Error" : "Not Found"}
          title={error ?? "This project is not available"}
          description="It may still be in draft, archived, or the link may have moved."
          actionLabel="Back to The Workshop"
          actionTo="/workshop"
        />
      </div>
    );
  }

  const gallery = [
    ...(project.cover_url
      ? [{ url: project.cover_url, alt: project.name, caption: "Overview" }]
      : []),
    ...project.images
      .filter((img) => img.url !== project.cover_url)
      .map((img) => ({
        url: img.url,
        alt: img.alt_text || project.name,
        caption: img.caption || "",
      })),
  ];

  const displayedUrl = activeImageUrl || gallery[0]?.url || null;

  return (
    <article>
      {/* Dark Engineering Case Study Header */}
      <header className="surface-dark border-b border-border">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-6 lg:px-8">
          <Link
            to="/workshop"
            className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-slate-muted transition-colors hover:text-ivory"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to The Workshop</span>
          </Link>

          <Reveal className="mt-8 max-w-4xl space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <ProjectStatusBadge status={project.development_status} surface="dark" />
              {project.category && (
                <span className="font-mono text-xs uppercase tracking-wider text-slate-muted">
                  {project.category.name}
                </span>
              )}
              {(project.start_date || project.update_date) && (
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-muted">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  {project.start_date && <span>Started {project.start_date}</span>}
                  {project.start_date && project.update_date && <span>·</span>}
                  {project.update_date && <span>Updated {project.update_date}</span>}
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-ivory sm:text-4xl lg:text-5xl">
              {project.name}
            </h1>

            {project.short_description && (
              <p className="max-w-3xl text-base leading-relaxed text-slate-muted sm:text-lg">
                {project.short_description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {project.live_url && (
                <Button asChild variant="accent" size="lg">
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
                  >
                    <span>Open Live Project</span>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                </Button>
              )}
              {project.github_url && (
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="border-border bg-navy text-ivory hover:bg-secondary"
                >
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
                  >
                    <GitBranch className="h-4 w-4" aria-hidden="true" />
                    <span>GitHub Repository</span>
                  </a>
                </Button>
              )}
              {project.documentation_url && (
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="border-border bg-navy text-ivory hover:bg-secondary"
                >
                  <a
                    href={project.documentation_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <BookText className="h-4 w-4" aria-hidden="true" />
                    <span>Documentation</span>
                  </a>
                </Button>
              )}
            </div>
          </Reveal>
        </div>
      </header>

      {/* Main Content & Technical Sidebar */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        {displayedUrl && (
          <Reveal className="mb-12">
            <div className="overflow-hidden rounded-xl border border-silver bg-pure">
              <img
                src={displayedUrl}
                alt={project.name}
                className="aspect-[16/9] w-full object-cover"
              />
              {activeCaption && (
                <div className="border-t border-silver bg-ivory/70 px-5 py-3 font-mono text-xs text-muted-foreground">
                  {activeCaption}
                </div>
              )}
            </div>
            {gallery.length > 1 && (
              <div
                className="mt-4 flex flex-wrap gap-2.5"
                role="group"
                aria-label="Project screenshots"
              >
                {gallery.map((img, i) => (
                  <button
                    key={`${img.url}-${i}`}
                    type="button"
                    onClick={() => {
                      setActiveImageUrl(img.url);
                      setActiveCaption(img.caption);
                    }}
                    className={cn(
                      "h-16 w-24 cursor-pointer overflow-hidden rounded-md border transition-all",
                      displayedUrl === img.url
                        ? "border-ink ring-2 ring-ink/20"
                        : "border-silver opacity-75 hover:opacity-100"
                    )}
                  >
                    <img
                      src={img.url}
                      alt={img.alt}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </Reveal>
        )}

        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-10 lg:col-span-8">
            {project.problem && (
              <div className="space-y-3">
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-forest">
                  01 · The Problem
                </p>
                <div className="text-base leading-[1.8] text-navy/85 whitespace-pre-line">
                  {project.problem}
                </div>
              </div>
            )}

            {project.product_approach && (
              <div className="space-y-3">
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-forest">
                  02 · Product Approach
                </p>
                <div className="text-base leading-[1.8] text-navy/85 whitespace-pre-line">
                  {project.product_approach}
                </div>
              </div>
            )}

            {project.key_features.length > 0 && (
              <div className="space-y-4">
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-forest">
                  03 · Key Features
                </p>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {project.key_features.map((feature, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-lg border border-silver bg-pure p-4 text-sm text-navy/85"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-forest"
                        aria-hidden="true"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {project.full_description && (
              <div className="space-y-3">
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-forest">
                  Overview
                </p>
                <div className="text-base leading-[1.8] text-navy/85 whitespace-pre-line">
                  {project.full_description}
                </div>
              </div>
            )}
          </div>

          {/* Technical Metadata Rail */}
          <aside className="space-y-6 lg:col-span-4">
            {project.tech_stack.length > 0 && (
              <div className="rounded-xl border border-silver bg-pure p-6">
                <h2 className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink">
                  Technology Stack
                </h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {project.tech_stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded border border-silver bg-ivory px-2.5 py-1 font-mono text-xs text-navy"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {project.skills.length > 0 && (
              <div className="rounded-xl border border-silver bg-pure p-6">
                <h2 className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink">
                  Related Expertise
                </h2>
                <ul className="mt-4 space-y-2.5">
                  {project.skills.map((skill) => (
                    <li key={skill.id}>
                      <Link
                        to="/expertise"
                        className="flex items-center justify-between rounded-md border border-silver/70 bg-ivory/60 px-3 py-2 text-sm text-navy transition-colors hover:border-ink/40 hover:bg-ivory"
                      >
                        <span className="font-medium">{skill.name}</span>
                        {skill.category_name && (
                          <span className="font-mono text-[10px] uppercase text-muted-foreground">
                            {skill.category_name}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-xl border border-silver bg-ivory p-6">
              <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-forest">
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Feedback</span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                Have feedback, questions, or ideas related to {project.name}?
              </p>
              <Button asChild variant="outline" className="mt-4 w-full bg-pure">
                <Link
                  to={`/connect?category=project_feedback&project=${encodeURIComponent(project.id)}`}
                >
                  Send project feedback
                </Link>
              </Button>
            </div>
          </aside>
        </div>
      </section>
    </article>
  );
}
