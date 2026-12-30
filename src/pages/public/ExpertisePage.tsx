import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  ExternalLink,
  FileText,
  GitBranch,
  Layers,
  Mail,
  Search,
  ShieldCheck,
} from "lucide-react";
import type {
  CategoryRecord,
  ProfessionalProfileRecord,
  ProjectRecord,
  SkillRecord,
} from "@shared/types/cms";
import { PROJECT_DEV_STATUS_LABELS } from "@shared/constants/brand";
import {
  fetchPublicExpertise,
  fetchPublicOverview,
  fetchPublicProjects,
} from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { usePageMeta } from "@/lib/seo";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Reveal } from "@/components/motion/Reveal";
import { ProjectStatusBadge } from "@/components/public/StatusBadge";
import { EmptyCollectionState } from "@/components/public/EmptyCollectionState";
import { cn } from "@/lib/utils";

export function ExpertisePage() {
  usePageMeta({
    title: "Professional Profile",
    description:
      "Verified background, experience, relevant projects, skills, CV access and professional contact options across data, AI development, analytics and economics.",
    canonicalPath: "/expertise",
  });

  useEffect(() => {
    trackEvent({ eventType: "expertise_visit", path: "/expertise" });
  }, []);

  const [skills, setSkills] = useState<SkillRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [profiles, setProfiles] = useState<ProfessionalProfileRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [activeCategory, setActiveCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchPublicProjects(undefined, controller.signal).catch(() => null),
      fetchPublicOverview(controller.signal).catch(() => null),
    ]).then(([projRes, overviewRes]) => {
      if (projRes) setProjects(projRes.items);
      if (overviewRes) setSettings(overviewRes.settings);
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      fetchPublicExpertise(
        {
          category: activeCategory || undefined,
          q: searchQuery || undefined,
        },
        controller.signal
      )
        .then((res) => {
          setSkills(res.skills);
          setCategories(res.categories);
          setProfiles(res.profiles);
          setLoading(false);
        })
        .catch((err) => {
          if (err?.name !== "AbortError") {
            setError("Unable to load expertise records right now.");
            setLoading(false);
          }
        });
    }, 150);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeCategory, searchQuery]);

  const hasFilters = Boolean(activeCategory || searchQuery.trim());
  const cvUrl = settings.cv_url?.trim() || "";
  const linkedinUrl = settings.social_linkedin_url?.trim() || "";
  const githubUrl = settings.social_github_url?.trim() || "";

  return (
    <div>
      {/* Editorial Profile Header with CV Access & Hiring Actions */}
      <section className="border-b border-silver/80 bg-ivory">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14 lg:px-8">
          <Reveal className="max-w-3xl space-y-4">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="font-mono text-xs text-slate-muted">
                02
              </span>
              <span aria-hidden="true" className="h-px w-6 bg-forest" />
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-forest">
                PROFESSIONAL PROFILE
              </p>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl lg:text-5xl">
              Background, verified experience & capabilities
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Work and evidence across data, AI development, analytics, financial
              risk and economics — structured for hiring managers, recruiters and
              professional opportunities.
            </p>

            {/* Recruiter & Opportunity Action Bar */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {cvUrl ? (
                <Button asChild size="lg">
                  <a href={cvUrl} target="_blank" rel="noopener noreferrer">
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    <span>View / Download CV</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </Button>
              ) : (
                <Button asChild size="lg">
                  <Link to="/connect?category=professional_opportunity&subject=CV%20Request">
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    <span>Request CV</span>
                  </Link>
                </Button>
              )}

              <Button asChild variant="outline" size="lg" className="bg-pure">
                <Link to="/connect?category=hiring_or_collaboration">
                  <Briefcase className="h-4 w-4" aria-hidden="true" />
                  <span>Hiring & Roles</span>
                </Link>
              </Button>

              <Button asChild variant="ghost" size="lg">
                <Link to="/connect?category=professional_opportunity">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>Professional Contact</span>
                </Link>
              </Button>

              {linkedinUrl && (
                <a
                  href={linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-silver bg-pure px-3 py-2 font-mono text-xs text-ink transition-colors hover:border-ink/40"
                >
                  <span>LinkedIn</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              {githubUrl && (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-silver bg-pure px-3 py-2 font-mono text-xs text-ink transition-colors hover:border-ink/40"
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Verified Published Professional Profile Sections */}
      {profiles.length > 0 && (
        <section className="border-b border-silver/80 bg-pure/75 py-12 sm:py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 md:grid-cols-2">
              {profiles.map((profile, idx) => (
                <Reveal key={profile.id} delay={idx * 0.05}>
                  <div className="h-full rounded-xl border border-silver bg-pure p-7">
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-forest">
                      {profile.section_key.replace(/[-_]/g, " ")}
                    </p>
                    <h2 className="mt-2 font-display text-xl font-bold text-ink">
                      {profile.title}
                    </h2>
                    <p className="mt-3 text-sm leading-[1.8] text-navy/85 whitespace-pre-line">
                      {profile.content}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Skills & Verified Experience Matrix */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-forest">
              Verified Capabilities & Experience
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink">
              Skills & Supporting Evidence
            </h2>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search skills or evidence..."
                aria-label="Search skills"
                className="pl-10"
              />
            </div>

            {categories.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveCategory("")}
                  className={cn(
                    "cursor-pointer rounded-md border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors",
                    activeCategory === ""
                      ? "border-ink bg-ink text-ivory"
                      : "border-silver bg-pure text-navy/75 hover:border-ink/40"
                  )}
                >
                  All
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
                        ? "border-ink bg-ink text-ivory"
                        : "border-silver bg-pure text-navy/75 hover:border-ink/40"
                    )}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-8 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2">
            {[0, 1, 2, 3].map((n) => (
              <div key={n} className="rounded-xl border border-silver bg-pure p-6">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="mt-3 h-6 w-1/2" />
                <Skeleton className="mt-4 h-20 w-full" />
              </div>
            ))}
          </div>
        ) : skills.length === 0 ? (
          <EmptyCollectionState
            icon={Layers}
            eyebrow={hasFilters ? "No Matches" : "Professional Profile"}
            title={
              hasFilters
                ? "No published skills match these filters"
                : "Verified capabilities will appear here"
            }
            description={
              hasFilters
                ? "Try clearing your search or category filter."
                : "Skills, supporting evidence, and professional background are published directly from the Expertise CMS."
            }
            onReset={
              hasFilters
                ? () => {
                    setActiveCategory("");
                    setSearchQuery("");
                  }
                : undefined
            }
            actionLabel="Discuss opportunities"
            actionTo="/connect?category=professional_opportunity"
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {skills.map((skill, idx) => (
              <Reveal key={skill.id} delay={idx * 0.04}>
                <article className="flex h-full flex-col justify-between rounded-xl border border-silver bg-pure p-6 sm:p-7">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                        {skill.category?.name ?? "Capability"}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {skill.proficiency_label && (
                          <Badge variant="forest">{skill.proficiency_label}</Badge>
                        )}
                        {skill.featured && <Badge variant="amber">Core</Badge>}
                      </div>
                    </div>

                    <h3 className="mt-3 font-display text-xl font-bold tracking-tight text-ink">
                      {skill.name}
                    </h3>

                    {skill.description && (
                      <p className="mt-2.5 text-sm leading-relaxed text-navy/85 whitespace-pre-line">
                        {skill.description}
                      </p>
                    )}

                    {skill.supporting_evidence && (
                      <div className="mt-5 rounded-lg border border-silver/80 bg-ivory/70 p-4">
                        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-forest">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Supporting Evidence</span>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-navy/80 whitespace-pre-line">
                          {skill.supporting_evidence}
                        </p>
                      </div>
                    )}

                    {skill.related_experience && (
                      <div className="mt-4">
                        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                          Related Experience
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                          {skill.related_experience}
                        </p>
                      </div>
                    )}
                  </div>

                  {skill.related_projects.length > 0 && (
                    <div className="mt-6 border-t border-silver/70 pt-4">
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                        Applied In
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {skill.related_projects.map((proj) => (
                          <Link
                            key={proj.id}
                            to={`/workshop/${proj.slug}`}
                            className="inline-flex items-center gap-1 rounded-md border border-silver bg-ivory px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-ink/40 hover:bg-secondary"
                          >
                            <span>{proj.name}</span>
                            <span className="font-mono text-[10px] text-muted-foreground">
                              ({PROJECT_DEV_STATUS_LABELS[proj.development_status]})
                            </span>
                            <ArrowUpRight className="h-3 w-3 text-forest" aria-hidden="true" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* Relevant Projects from The Workshop */}
      {projects.length > 0 && (
        <section className="surface-dark border-y border-border py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-amber">
                  Relevant Projects
                </p>
                <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ivory">
                  Published software & technical work
                </h2>
              </div>
              <Link
                to="/workshop"
                className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-amber hover:underline"
              >
                <span>Open full Workshop</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {projects.map((project, idx) => (
                <Reveal key={project.id} delay={idx * 0.05}>
                  <article className="flex h-full flex-col justify-between rounded-xl border border-border bg-navy p-6">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <ProjectStatusBadge
                          status={project.development_status}
                          surface="dark"
                        />
                        {project.category && (
                          <span className="font-mono text-[11px] text-slate-muted">
                            {project.category.name}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-4 font-display text-xl font-bold text-ivory">
                        <Link
                          to={`/workshop/${project.slug}`}
                          className="transition-colors hover:text-amber"
                        >
                          {project.name}
                        </Link>
                      </h3>
                      {project.short_description && (
                        <p className="mt-2 text-sm leading-relaxed text-slate-muted">
                          {project.short_description}
                        </p>
                      )}
                      {project.tech_stack.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {project.tech_stack.slice(0, 6).map((tech) => (
                            <span
                              key={tech}
                              className="rounded border border-border bg-ink px-2 py-0.5 font-mono text-[11px] text-slate-muted"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                      <Link
                        to={`/workshop/${project.slug}`}
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ivory hover:text-amber"
                      >
                        <span>View case study</span>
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
                            className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-amber hover:underline"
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
                            className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-slate-muted hover:text-ivory"
                          >
                            <GitBranch className="h-3 w-3" aria-hidden="true" />
                            <span>GitHub</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Professional Contact Options Band */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 rounded-2xl border border-silver bg-pure p-7 sm:p-10 md:grid-cols-2">
          <div className="space-y-3">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-forest">
              For Recruiters & Hiring Managers
            </p>
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
              Exploring a role or team fit?
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Share role details, team context, or request my latest CV directly
              through the studio contact channel.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild>
                <Link to="/connect?category=hiring_or_collaboration">
                  <span>Start a hiring conversation</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              {cvUrl ? (
                <Button asChild variant="outline">
                  <a href={cvUrl} target="_blank" rel="noopener noreferrer">
                    <span>Download CV</span>
                  </a>
                </Button>
              ) : (
                <Button asChild variant="outline">
                  <Link to="/connect?category=professional_opportunity&subject=CV%20Request">
                    <span>Request CV</span>
                  </Link>
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-3 border-t border-silver pt-6 md:border-l md:border-t-0 md:pl-8 md:pt-0">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-amber">
              Advisory & Opportunities
            </p>
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
              Exploring a professional opportunity?
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Reach out for data, AI architecture, analytics, or economics
              conversations — or explore technical collaborations directly.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild variant="outline">
                <Link to="/connect?category=professional_opportunity">
                  <span>Explore an opportunity</span>
                </Link>
              </Button>
              <Button asChild variant="ghost">
                <Link to="/collaborate">
                  <span>Building in data or AI?</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
