import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ArrowUpRight, Layers, Search, ShieldCheck } from "lucide-react";
import type {
  CategoryRecord,
  ProfessionalProfileRecord,
  SkillRecord,
} from "@shared/types/cms";
import { PROJECT_DEV_STATUS_LABELS } from "@shared/constants/brand";
import { fetchPublicExpertise } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { usePageMeta } from "@/lib/seo";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Reveal } from "@/components/motion/Reveal";
import { EmptyCollectionState } from "@/components/public/EmptyCollectionState";
import { cn } from "@/lib/utils";

export function ExpertisePage() {
  usePageMeta({
    title: "The Expertise",
    description:
      "Evidence-based skills, capabilities and professional background from BUILT BY BADRDEEN.",
    canonicalPath: "/expertise",
  });

  useEffect(() => {
    trackEvent({ eventType: "expertise_visit", path: "/expertise" });
  }, []);

  const [skills, setSkills] = useState<SkillRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [profiles, setProfiles] = useState<ProfessionalProfileRecord[]>([]);
  const [activeCategory, setActiveCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <div>
      {/* Editorial Header */}
      <section className="border-b border-silver/80 bg-ivory">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-12 sm:px-6 sm:pb-16 sm:pt-16 lg:px-8">
          <Reveal className="max-w-3xl space-y-4">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="font-mono text-xs text-slate-muted">
                03
              </span>
              <span aria-hidden="true" className="h-px w-6 bg-forest" />
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-forest">
                THE EXPERTISE
              </p>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl lg:text-5xl">
              Skills, capabilities & supporting evidence
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Capabilities documented with concrete context and links to real work
              — never arbitrary percentage bars or unverified claims.
            </p>
          </Reveal>

          {/* Search & Category Filter */}
          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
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
              <div className="flex flex-wrap items-center gap-2">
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
      </section>

      {/* Verified Published Professional Profile Sections (only shown once owner publishes non-placeholder records) */}
      {profiles.length > 0 && (
        <section className="border-b border-silver/80 bg-pure/70 py-14">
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

      {/* Skills Evidence Matrix */}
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
            eyebrow={hasFilters ? "No Matches" : "The Expertise"}
            title={
              hasFilters
                ? "No published skills match these filters"
                : "Verified capabilities will appear here"
            }
            description={
              hasFilters
                ? "Try clearing your search or category filter."
                : "Skills, supporting evidence, and professional background are curated and published directly from the Expertise CMS."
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
            actionTo="/connect"
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {skills.map((skill, idx) => (
              <Reveal key={skill.id} delay={idx * 0.04}>
                <article className="flex h-full flex-col justify-between rounded-xl border border-silver bg-pure p-7">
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

                    <h2 className="mt-3 font-display text-xl font-bold tracking-tight text-ink">
                      {skill.name}
                    </h2>

                    {skill.description && (
                      <p className="mt-2.5 text-sm leading-relaxed text-navy/85">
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
    </div>
  );
}
