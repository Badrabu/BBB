import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  ExternalLink,
  GitBranch,
  Send,
  Sparkles,
  Wrench,
} from "lucide-react";
import type {
  ProfessionalProfileRecord,
  ProjectRecord,
} from "@shared/types/cms";
import {
  ApiError,
  fetchContactConfig,
  fetchPublicExpertise,
  fetchPublicProjects,
  submitContactForm,
  type ContactSubmitResponse,
} from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { usePageMeta } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Reveal } from "@/components/motion/Reveal";
import { ProjectStatusBadge } from "@/components/public/StatusBadge";
import { TurnstileWidget } from "@/components/public/TurnstileWidget";

const COLLABORATION_THEMES = [
  {
    code: "01",
    title: "Data & Analytics Systems",
    detail:
      "Exchanging ideas and building practical pipelines, dashboards and analytical tools.",
  },
  {
    code: "02",
    title: "Applied AI Development",
    detail:
      "Exploring agent workflows, retrieval systems, evaluation and useful AI-powered software.",
  },
  {
    code: "03",
    title: "Finance & Economics Tooling",
    detail:
      "Combining market, risk and economic thinking with clean, modern web engineering.",
  },
] as const;

export function CollaboratePage() {
  usePageMeta({
    title: "Collaborate",
    description:
      "Building in data or AI? Explore current projects, shared interests, collaboration opportunities and send a note directly.",
    canonicalPath: "/collaborate",
  });

  const [searchParams] = useSearchParams();
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [profiles, setProfiles] = useState<ProfessionalProfileRecord[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);

  // Simple collaboration contact form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [turnstileSiteKey, setTurnstileSiteKey] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<ContactSubmitResponse | null>(
    null
  );
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchPublicProjects(undefined, controller.signal).catch(() => null),
      fetchPublicExpertise(undefined, controller.signal).catch(() => null),
      fetchContactConfig(controller.signal).catch(() => null),
    ]).then(([projRes, expRes, configRes]) => {
      if (projRes) setProjects(projRes.items);
      if (expRes) setProfiles(expRes.profiles);
      if (configRes) setTurnstileSiteKey(configRes.turnstileSiteKey || "");
      setLoadingProjects(false);
    });
    return () => controller.abort();
  }, []);

  const collaborationProfiles = profiles.filter(
    (p) =>
      p.section_key.includes("collab") ||
      p.section_key.includes("opportunit") ||
      p.section_key.includes("focus") ||
      p.section_key.includes("capabilit")
  );

  const resolveSourceAttribution = (): string => {
    const fromQuery = searchParams.get("source")?.trim();
    if (fromQuery) return fromQuery;
    try {
      return window.sessionStorage.getItem("bbb_source_attribution") || "";
    } catch {
      return "";
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    setSubmitResult(null);

    if (turnstileSiteKey && !turnstileToken) {
      setSubmitError("Please complete the verification check before sending.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await submitContactForm({
        name,
        email,
        organization,
        category: "hiring_or_collaboration",
        subject: subject.trim() || "Data / AI Collaboration",
        message,
        source_attribution: resolveSourceAttribution(),
        turnstile_token: turnstileToken,
        website: honeypot,
      });

      setSubmitResult(response);
      setName("");
      setEmail("");
      setOrganization("");
      setSubject("");
      setMessage("");
      setTurnstileReset((n) => n + 1);
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
      } else {
        setSubmitError(
          "Unable to send your note right now. Please try again in a moment."
        );
      }
      setTurnstileReset((n) => n + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* Dark Editorial-Technology Header */}
      <section className="surface-dark border-b border-border">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14 lg:px-8">
          <Reveal className="max-w-3xl space-y-4">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="font-mono text-xs text-slate-muted">
                03
              </span>
              <span aria-hidden="true" className="h-px w-6 bg-amber" />
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber">
                COLLABORATION
              </p>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-ivory sm:text-4xl lg:text-5xl">
              Building in data or AI?
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-slate-muted sm:text-lg">
              Interested in exchanging ideas, developing projects or collaborating
              with other technology and data professionals? Explore current work
              below and start a conversation directly.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button asChild variant="accent" size="lg">
                <a href="#collaborate-form">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Start a collaboration note</span>
                </a>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="border-border bg-navy text-ivory hover:bg-secondary"
              >
                <Link to="/workshop">
                  <Wrench className="h-4 w-4" aria-hidden="true" />
                  <span>Browse The Workshop</span>
                </Link>
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Interests & Collaboration Opportunities */}
      <section className="border-b border-silver/80 bg-ivory py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-forest">
              Interests & Opportunities
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Where collaboration makes the most sense
            </h2>
          </div>

          {collaborationProfiles.length > 0 && (
            <div className="mb-8 grid gap-6 md:grid-cols-2">
              {collaborationProfiles.map((profile) => (
                <div
                  key={profile.id}
                  className="rounded-xl border border-silver bg-pure p-6 sm:p-7"
                >
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-forest">
                    {profile.section_key.replace(/[-_]/g, " ")}
                  </p>
                  <h3 className="mt-2 font-display text-xl font-bold text-ink">
                    {profile.title}
                  </h3>
                  <p className="mt-3 text-sm leading-[1.8] text-navy/85 whitespace-pre-line">
                    {profile.content}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-3">
            {COLLABORATION_THEMES.map((theme, idx) => (
              <Reveal key={theme.code} delay={idx * 0.05}>
                <div className="flex h-full flex-col justify-between rounded-xl border border-silver bg-pure p-6">
                  <div>
                    <span className="font-mono text-xs text-amber">
                      {theme.code}
                    </span>
                    <h3 className="mt-3 font-display text-lg font-bold text-ink">
                      {theme.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {theme.detail}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Current Projects from D1 */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-forest">
              Current Projects
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Active builds & experiments
            </h2>
          </div>
          <Link
            to="/workshop"
            className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-forest hover:underline"
          >
            <span>All workshop entries</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {loadingProjects ? (
          <div className="grid gap-6 md:grid-cols-2">
            <Skeleton className="h-52 rounded-xl" />
            <Skeleton className="h-52 rounded-xl" />
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-silver bg-pure/70 p-8 text-center">
            <Cpu className="mx-auto h-7 w-7 text-forest/70" aria-hidden="true" />
            <p className="mt-3 font-display text-base font-semibold text-ink">
              Published projects appear here automatically
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Have an idea in data, AI, or analytics? Reach out using the form
              below.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {projects.map((project, idx) => (
              <Reveal key={project.id} delay={idx * 0.05}>
                <article className="flex h-full flex-col justify-between rounded-xl border border-silver bg-pure p-6">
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
                    <h3 className="mt-4 font-display text-xl font-bold text-ink">
                      <Link
                        to={`/workshop/${project.slug}`}
                        className="transition-colors hover:text-forest"
                      >
                        {project.name}
                      </Link>
                    </h3>
                    {project.short_description && (
                      <p className="mt-2 text-sm leading-relaxed text-navy/80">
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
                      className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink hover:text-forest"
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
                </article>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* Simple Collaboration Contact Form */}
      <section
        id="collaborate-form"
        className="border-t border-silver/80 bg-pure/60 py-14 sm:py-16"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-forest">
              Let's Collaborate
            </p>
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Share what you're building
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Send a quick note about an idea, technical question, open-source
              experiment, or data/AI project you'd like to explore together.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-2xl border border-silver bg-pure p-6 sm:p-8"
          >
            {/* Hidden honeypot field */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="collab-website">Website</label>
              <input
                id="collab-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <label
                  htmlFor="collab-name"
                  className="block font-mono text-xs uppercase tracking-wider text-navy"
                >
                  Name <span className="text-destructive">*</span>
                </label>
                <Input
                  id="collab-name"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="collab-email"
                  className="block font-mono text-xs uppercase tracking-wider text-navy"
                >
                  Email <span className="text-destructive">*</span>
                </label>
                <Input
                  id="collab-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <label
                  htmlFor="collab-org"
                  className="block font-mono text-xs uppercase tracking-wider text-navy"
                >
                  Role or Team (Optional)
                </label>
                <Input
                  id="collab-org"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="e.g. ML Engineer, Data Scientist, Founder"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="collab-subject"
                  className="block font-mono text-xs uppercase tracking-wider text-navy"
                >
                  Topic (Optional)
                </label>
                <Input
                  id="collab-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. AI workflow prototype, data tooling"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="collab-message"
                className="block font-mono text-xs uppercase tracking-wider text-navy"
              >
                Message <span className="text-destructive">*</span>
              </label>
              <Textarea
                id="collab-message"
                required
                minLength={10}
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell me what you're working on or exploring..."
              />
            </div>

            {turnstileSiteKey && (
              <TurnstileWidget
                siteKey={turnstileSiteKey}
                onToken={setTurnstileToken}
                resetSignal={turnstileReset}
              />
            )}

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            {submitResult && (
              <div
                role="status"
                className={
                  submitResult.emailDeliveryStatus === "sent"
                    ? "flex items-start gap-2.5 rounded-lg border border-forest/40 bg-forest/10 p-4 text-sm text-forest"
                    : "flex items-start gap-2.5 rounded-lg border border-amber/45 bg-amber/15 p-4 text-sm text-ink"
                }
              >
                {submitResult.emailDeliveryStatus === "sent" ? (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-forest"
                    aria-hidden="true"
                  />
                ) : (
                  <Clock
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber"
                    aria-hidden="true"
                  />
                )}
                <div className="space-y-1">
                  <p className="font-medium">{submitResult.message}</p>
                  <p className="font-mono text-[11px] opacity-80">
                    Reference ID: {submitResult.id}
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-mono text-[11px] text-muted-foreground">
                Stored securely in the studio inbox.
              </p>
              <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={submitting}>
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? "Sending..." : "Send Collaboration Note"}</span>
              </Button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
