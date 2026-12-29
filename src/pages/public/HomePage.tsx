import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Layers,
  Mail,
  Wrench,
} from "lucide-react";
import { BRAND } from "@shared/constants/brand";
import type { PublicOverviewResponse } from "@shared/types/cms";
import { fetchPublicOverview } from "@/lib/api";
import { usePageMeta } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Reveal } from "@/components/motion/Reveal";
import { ProjectStatusBadge } from "@/components/public/StatusBadge";

const DISCIPLINES = [
  {
    index: "01",
    key: "books" as const,
    label: "THE LIBRARY",
    path: "/library",
    icon: BookOpen,
    summary:
      "Books, publishing and educational projects crafted to spark practical understanding.",
    cta: "Browse The Library",
  },
  {
    index: "02",
    key: "projects" as const,
    label: "THE WORKSHOP",
    path: "/workshop",
    icon: Wrench,
    summary:
      "Software applications, digital products and focused experiments from concept to release.",
    cta: "Enter The Workshop",
  },
  {
    index: "03",
    key: "skills" as const,
    label: "THE EXPERTISE",
    path: "/expertise",
    icon: Layers,
    summary:
      "Verified skills, technical capabilities and concrete evidence drawn from real work.",
    cta: "Review The Expertise",
  },
];

const FOCUS_PILLARS = [
  {
    code: "01",
    name: "Technology",
    note: "Software systems, web applications, and cloud-native tools designed for clarity and longevity.",
  },
  {
    code: "02",
    name: "Finance",
    note: "Structured thinking around markets, value creation, and practical decision tools.",
  },
  {
    code: "03",
    name: "Data",
    note: "Turning complex information into legible interfaces, models, and verifiable insights.",
  },
  {
    code: "04",
    name: "Creativity",
    note: "Publishing, educational storytelling, and thoughtful human-centered craft.",
  },
];

export function HomePage() {
  const [overview, setOverview] = useState<PublicOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetchPublicOverview(controller.signal)
      .then((data) => {
        setOverview(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err?.name !== "AbortError") {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, []);

  const siteName = overview?.settings.site_name || BRAND.name;
  const heroHeadline = overview?.settings.hero_headline || BRAND.headline;
  const heroStatement =
    overview?.settings.hero_supporting_statement || BRAND.supportingStatement;

  usePageMeta({
    title: overview?.settings.default_seo_title ? undefined : undefined,
    description:
      overview?.settings.default_seo_description || BRAND.supportingStatement,
    canonicalPath: "/",
  });

  const featuredBooks = overview?.featuredBooks ?? [];
  const featuredProjects = overview?.featuredProjects ?? [];
  const counts = overview?.counts ?? { books: 0, projects: 0, skills: 0 };

  return (
    <div>
      {/* HERO SECTION — Warm Ivory Editorial Canvas + Deep Ink Studio Index Plate */}
      <section className="relative border-b border-silver/80 bg-ivory">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20 lg:px-8">
          <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-10">
            <Reveal className="space-y-7 lg:col-span-7">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="h-px w-8 bg-forest"
                />
                <p className="font-mono text-xs font-medium uppercase tracking-[0.22em] text-forest">
                  {siteName}
                </p>
              </div>

              <h1 className="font-display text-4xl font-bold leading-[1.06] tracking-[-0.03em] text-ink sm:text-5xl lg:text-[3.5rem]">
                {heroHeadline}
              </h1>

              <p className="max-w-xl text-base leading-[1.75] text-navy/80 sm:text-lg">
                {heroStatement}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button asChild size="lg" className="h-12 px-6">
                  <Link to="/workshop">
                    Explore The Workshop
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="h-12 bg-pure px-6">
                  <Link to="/library">Browse The Library</Link>
                </Button>
                <Button asChild variant="ghost" size="lg" className="h-12 px-4 text-navy">
                  <Link to="/expertise">The Expertise</Link>
                </Button>
              </div>
            </Reveal>

            {/* Architectural Studio Index Plate */}
            <Reveal delay={0.1} className="lg:col-span-5">
              <div className="surface-dark overflow-hidden rounded-xl border border-border shadow-[0_20px_50px_rgba(11,18,32,0.12)]">
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-amber">
                    Studio Directory
                  </span>
                  <span className="font-mono text-[11px] text-slate-muted">
                    LIVE INDEX
                  </span>
                </div>

                <div className="divide-y divide-border">
                  {DISCIPLINES.map((item) => {
                    const count = counts[item.key];
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        className="group flex items-center justify-between px-6 py-5 transition-colors hover:bg-navy"
                      >
                        <div className="flex items-start gap-4">
                          <span className="mt-0.5 font-mono text-xs text-slate-muted">
                            {item.index}
                          </span>
                          <div>
                            <div className="flex items-center gap-2 font-display text-sm font-semibold tracking-wider text-ivory">
                              <Icon
                                className="h-3.5 w-3.5 text-amber"
                                aria-hidden="true"
                              />
                              <span>{item.label}</span>
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-slate-muted">
                              {item.key === "books" && "Publishing & education"}
                              {item.key === "projects" && "Apps, tools & experiments"}
                              {item.key === "skills" && "Evidence-backed capabilities"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="rounded border border-border bg-ink px-2.5 py-1 font-mono text-[11px] text-ivory">
                            {loading ? "—" : count}
                          </span>
                          <ArrowUpRight
                            className="h-4 w-4 text-slate-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-amber"
                            aria-hidden="true"
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between border-t border-border bg-navy/60 px-6 py-4">
                  <span className="text-xs text-slate-muted">
                    Open to introductions & meaningful projects
                  </span>
                  <Link
                    to="/connect"
                    className="font-mono text-[11px] font-medium uppercase tracking-wider text-amber hover:underline"
                  >
                    Connect →
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* THREE MAIN SECTION CARDS */}
      <section
        aria-labelledby="sections-heading"
        className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
      >
        <Reveal className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-forest">
              Three Disciplines
            </p>
            <h2
              id="sections-heading"
              className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl"
            >
              Where ideas become tangible work
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            Every title, application, and capability listed on this site is managed
            directly and published only when verified.
          </p>
        </Reveal>

        <div className="grid gap-6 md:grid-cols-3">
          {DISCIPLINES.map((section, idx) => {
            const Icon = section.icon;
            const count = counts[section.key];
            return (
              <Reveal key={section.path} delay={idx * 0.06}>
                <Link
                  to={section.path}
                  className="group flex h-full flex-col justify-between rounded-xl border border-silver bg-pure p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-[0_12px_30px_rgba(11,18,32,0.06)]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-medium text-slate-muted">
                        {section.index}
                      </span>
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-silver bg-ivory text-forest transition-colors group-hover:bg-ink group-hover:text-amber">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>

                    <h3 className="mt-6 font-display text-xl font-bold tracking-tight text-ink">
                      {section.label}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {section.summary}
                    </p>
                  </div>

                  <div className="mt-8 flex items-center justify-between border-t border-silver/70 pt-5">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                      {loading
                        ? "Loading"
                        : count === 0
                          ? "Curating"
                          : `${count} published`}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink transition-colors group-hover:text-forest">
                      <span>{section.cta}</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ADAPTIVE DARK TECHNOLOGY BAND — Featured Workshop OR Verified Focus Pillars */}
      <section className="surface-dark border-y border-border py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {featuredProjects.length > 0 ? (
            <>
              <Reveal className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.18em] text-amber">
                    Selected From The Workshop
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ivory sm:text-3xl">
                    Featured applications & experiments
                  </h2>
                </div>
                <Link
                  to="/workshop"
                  className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-amber hover:underline"
                >
                  <span>All workshop projects</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Reveal>

              <div className="grid gap-6 md:grid-cols-3">
                {featuredProjects.map((project, idx) => (
                  <Reveal key={project.id} delay={idx * 0.06}>
                    <Link
                      to={`/workshop/${project.slug}`}
                      className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-navy transition-colors hover:border-amber/50"
                    >
                      {project.cover_url ? (
                        <div className="aspect-[16/10] w-full overflow-hidden border-b border-border bg-ink">
                          <img
                            src={project.cover_url}
                            alt={project.name}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </div>
                      ) : (
                        <div className="flex aspect-[16/10] w-full items-end border-b border-border bg-ink p-5">
                          <span className="font-mono text-[11px] uppercase tracking-widest text-slate-muted">
                            {project.category?.name ?? "Workshop Entry"}
                          </span>
                        </div>
                      )}
                      <div className="flex flex-1 flex-col justify-between p-6">
                        <div>
                          <ProjectStatusBadge
                            status={project.development_status}
                            surface="dark"
                          />
                          <h3 className="mt-4 font-display text-lg font-semibold text-ivory group-hover:text-amber">
                            {project.name}
                          </h3>
                          {project.short_description && (
                            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-muted">
                              {project.short_description}
                            </p>
                          )}
                        </div>
                        {project.tech_stack.length > 0 && (
                          <div className="mt-5 flex flex-wrap gap-1.5 border-t border-border pt-4">
                            {project.tech_stack.slice(0, 4).map((tech) => (
                              <span
                                key={tech}
                                className="rounded bg-ink px-2 py-0.5 font-mono text-[10px] text-slate-muted"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>
            </>
          ) : (
            <>
              <Reveal className="mb-12 max-w-2xl">
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-amber">
                  Areas of Exploration
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ivory sm:text-3xl">
                  Technology, finance, data and creativity — turned into useful things
                </h2>
              </Reveal>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {FOCUS_PILLARS.map((pillar, idx) => (
                  <Reveal key={pillar.code} delay={idx * 0.05}>
                    <div className="flex h-full flex-col justify-between rounded-xl border border-border bg-navy p-6">
                      <div>
                        <span className="font-mono text-xs text-amber">
                          {pillar.code}
                        </span>
                        <h3 className="mt-4 font-display text-lg font-semibold text-ivory">
                          {pillar.name}
                        </h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-slate-muted">
                          {pillar.note}
                        </p>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* FEATURED BOOKS SHELF (rendered only when published featured books exist in D1) */}
      {featuredBooks.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <Reveal className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-forest">
                Featured From The Library
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Books & educational publications
              </h2>
            </div>
            <Link
              to="/library"
              className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-forest hover:underline"
            >
              <span>View full library</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Reveal>

          <div className="grid gap-6 md:grid-cols-3">
            {featuredBooks.map((book, idx) => (
              <Reveal key={book.id} delay={idx * 0.06}>
                <Link
                  to={`/library/${book.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-xl border border-silver bg-pure transition-all hover:-translate-y-0.5 hover:border-ink/40"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden border-b border-silver bg-ivory">
                    {book.cover_url ? (
                      <img
                        src={book.cover_url}
                        alt={book.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <BookOpen className="h-8 w-8 text-silver" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      {book.format && (
                        <Badge variant="muted" className="mb-3">
                          {book.format}
                        </Badge>
                      )}
                      <h3 className="font-display text-lg font-semibold text-ink group-hover:text-forest">
                        {book.title}
                      </h3>
                      {book.subtitle && (
                        <p className="mt-1 text-xs font-medium text-muted-foreground">
                          {book.subtitle}
                        </p>
                      )}
                      {book.short_description && (
                        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                          {book.short_description}
                        </p>
                      )}
                    </div>
                    <span className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink group-hover:text-forest">
                      <span>Read details</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* CONNECT CALLOUT BAND */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-8 rounded-2xl border border-silver bg-pure p-8 sm:p-12 lg:flex-row lg:items-center">
            <div className="max-w-xl space-y-3">
              <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-forest">
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Connect</span>
              </div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Have an idea, opportunity, or book enquiry?
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Whether you are reaching out for a professional role, collaboration,
                publishing question, or project feedback, send a note directly.
              </p>
            </div>
            <div className="shrink-0">
              <Button asChild size="lg" className="h-12 px-7">
                <Link to="/connect">
                  Start a conversation
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
