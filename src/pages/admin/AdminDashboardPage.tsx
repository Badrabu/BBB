import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  Copy,
  Image as ImageIcon,
  Layers,
  Mail,
  QrCode,
  Settings,
  Wrench,
} from "lucide-react";
import type { ProfessionalProfileRecord } from "@shared/types/cms";
import { ATTRIBUTION_SOURCES } from "@shared/constants/brand";
import {
  ANALYTICS_EVENT_LABELS,
  ANALYTICS_EVENT_TYPES,
  type AnalyticsSummaryResponse,
} from "@shared/constants/analytics";
import {
  fetchAdminAnalytics,
  fetchAdminDashboard,
  fetchAdminProfiles,
  type AdminDashboardResponse,
} from "@/lib/adminApi";
import { usePageMeta } from "@/lib/seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const QR_DESTINATIONS: Record<string, { label: string; path: string }> = {
  car: { label: "Car QR", path: "/?source=car" },
  linkedin: { label: "LinkedIn Profile", path: "/?source=linkedin" },
  "business-card": {
    label: "Business Card QR",
    path: "/?source=business-card",
  },
  book: { label: "Book Edition QR", path: "/library?source=book" },
};

export function AdminDashboardPage() {
  usePageMeta({
    title: "Admin Overview",
    canonicalPath: "/admin",
    noIndex: true,
  });

  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [profiles, setProfiles] = useState<ProfessionalProfileRecord[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummaryResponse | null>(null);
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [copiedSource, setCopiedSource] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchAdminDashboard(controller.signal),
      fetchAdminProfiles(),
    ])
      .then(([dash, profs]) => {
        setData(dash);
        setProfiles(profs.items);
        setLoading(false);
      })
      .catch((err) => {
        if (err?.name !== "AbortError") {
          setError("Unable to load dashboard metrics.");
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchAdminAnalytics(days, controller.signal)
      .then((res) => setAnalytics(res))
      .catch(() => {
        // analytics panel degrades gracefully
      });
    return () => controller.abort();
  }, [days]);

  const placeholders = profiles.filter((p) => p.is_placeholder);

  const copyQrUrl = async (source: string) => {
    const target = QR_DESTINATIONS[source];
    if (!target) return;
    const url = `${window.location.origin}${target.path}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSource(source);
      window.setTimeout(() => setCopiedSource(null), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-silver pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-forest">
            Studio CMS
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">
            Dashboard Overview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage books, projects, skills, media, contact submissions, analytics,
            and site settings without deploying code.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link to="/admin/library">Manage Library</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/workshop">Manage Workshop</Link>
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[0, 1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : (
        data && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Link
              to="/admin/library"
              className="rounded-xl border border-silver bg-pure p-5 transition-colors hover:border-ink/40"
            >
              <div className="flex items-center justify-between text-forest">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <Badge variant="muted">Library</Badge>
              </div>
              <p className="mt-4 font-display text-3xl font-bold text-ink">
                {data.counts.books.total}
              </p>
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                {data.counts.books.published} live · {data.counts.books.draft} draft ·{" "}
                {data.counts.books.archived} arch
              </p>
            </Link>

            <Link
              to="/admin/workshop"
              className="rounded-xl border border-silver bg-pure p-5 transition-colors hover:border-ink/40"
            >
              <div className="flex items-center justify-between text-forest">
                <Wrench className="h-4 w-4" aria-hidden="true" />
                <Badge variant="muted">Workshop</Badge>
              </div>
              <p className="mt-4 font-display text-3xl font-bold text-ink">
                {data.counts.projects.total}
              </p>
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                {data.counts.projects.published} live · {data.counts.projects.draft}{" "}
                draft · {data.counts.projects.archived} arch
              </p>
            </Link>

            <Link
              to="/admin/expertise"
              className="rounded-xl border border-silver bg-pure p-5 transition-colors hover:border-ink/40"
            >
              <div className="flex items-center justify-between text-forest">
                <Layers className="h-4 w-4" aria-hidden="true" />
                <Badge variant="muted">Expertise</Badge>
              </div>
              <p className="mt-4 font-display text-3xl font-bold text-ink">
                {data.counts.skills.total}
              </p>
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                {data.counts.skills.published} live · {data.counts.skills.draft} draft
              </p>
            </Link>

            <Link
              to="/admin/messages"
              className="rounded-xl border border-silver bg-pure p-5 transition-colors hover:border-ink/40"
            >
              <div className="flex items-center justify-between text-forest">
                <Mail className="h-4 w-4" aria-hidden="true" />
                <Badge variant={data.counts.messages.unread > 0 ? "amber" : "muted"}>
                  {data.counts.messages.unread} new
                </Badge>
              </div>
              <p className="mt-4 font-display text-3xl font-bold text-ink">
                {data.counts.messages.total}
              </p>
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                Contact submissions
              </p>
            </Link>

            <Link
              to="/admin/media"
              className="rounded-xl border border-silver bg-pure p-5 transition-colors hover:border-ink/40"
            >
              <div className="flex items-center justify-between text-forest">
                <ImageIcon className="h-4 w-4" aria-hidden="true" />
                <Badge variant="muted">R2 Media</Badge>
              </div>
              <p className="mt-4 font-display text-3xl font-bold text-ink">
                {data.counts.media.active}
              </p>
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                Active media assets
              </p>
            </Link>
          </div>
        )
      )}

      {/* Owner Placeholder Checklist */}
      {placeholders.length > 0 && (
        <section className="rounded-xl border border-amber/40 bg-amber/10 p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-amber"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-lg font-bold text-ink">
                  Unfilled Owner Profile Placeholders ({placeholders.length})
                </h2>
                <p className="mt-1 text-sm text-navy/80">
                  These sections are saved as hidden drafts so no unverified
                  biography or claims appear publicly. Fill and publish them
                  whenever you are ready.
                </p>
                <ul className="mt-3 space-y-1.5">
                  {placeholders.map((p) => (
                    <li key={p.id} className="font-mono text-xs text-ink">
                      • {p.title} ({p.section_key})
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <Button asChild variant="outline" size="sm" className="shrink-0 bg-pure">
              <Link to="/admin/expertise">
                <span>Edit profile placeholders</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </section>
      )}

      {/* Privacy-First Analytics & QR Attribution Panel */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-silver bg-pure p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-silver pb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-forest" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-ink">
                Privacy-First Analytics (No PII)
              </h2>
            </div>
            <div className="flex gap-1">
              {([7, 30, 90] as const).map((windowDays) => (
                <button
                  key={windowDays}
                  type="button"
                  onClick={() => setDays(windowDays)}
                  className={`cursor-pointer rounded border px-2.5 py-1 font-mono text-[11px] ${
                    days === windowDays
                      ? "border-ink bg-ink text-ivory"
                      : "border-silver bg-ivory text-navy"
                  }`}
                >
                  {windowDays}d
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {ANALYTICS_EVENT_TYPES.map((eventType) => (
              <div
                key={eventType}
                className="rounded-lg border border-silver/70 bg-ivory/60 p-3.5"
              >
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  {ANALYTICS_EVENT_LABELS[eventType]}
                </p>
                <p className="mt-1.5 font-display text-2xl font-bold text-ink">
                  {analytics ? analytics.byEventType[eventType] : "—"}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-silver bg-pure p-6 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-silver pb-4">
            <QrCode className="h-4 w-4 text-amber" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-ink">
              QR & Source Attribution
            </h2>
          </div>

          <div className="mt-4 space-y-2.5">
            {ATTRIBUTION_SOURCES.map((source) => {
              const target = QR_DESTINATIONS[source];
              const count =
                analytics?.bySource.find((s) => s.source === source)?.count ?? 0;
              return (
                <div
                  key={source}
                  className="flex items-center justify-between gap-2 rounded-lg border border-silver/70 bg-ivory/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-medium text-ink">
                      {target?.label ?? source}
                    </p>
                    <p className="truncate font-mono text-[11px] text-muted-foreground">
                      {target?.path ?? `/?source=${source}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={count > 0 ? "forest" : "muted"}>
                      {count} events
                    </Badge>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Copy ${source} link`}
                      onClick={() => copyQrUrl(source)}
                    >
                      {copiedSource === source ? (
                        <Check className="h-3.5 w-3.5 text-forest" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          {analytics && analytics.bySource.length > 0 && (
            <div className="mt-4 border-t border-silver/70 pt-3">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                All Active Sources ({days}d):{" "}
                {analytics.bySource
                  .map((s) => `${s.source} (${s.count})`)
                  .join(" · ")}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Quick Workflows */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-silver bg-pure p-6">
          <h2 className="font-display text-base font-bold text-ink">
            Publishing Workflow
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Create books or projects as drafts, preview their public presentation
            before publishing, and archive old entries rather than deleting them.
          </p>
        </div>
        <div className="rounded-xl border border-silver bg-pure p-6">
          <h2 className="font-display text-base font-bold text-ink">
            Media & Assets
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Upload verified PNG, JPEG, WebP, GIF, or AVIF images to Cloudflare R2
            and replace any image in-place without breaking linked records.
          </p>
          <Link
            to="/admin/media"
            className="mt-3 inline-flex items-center gap-1 font-mono text-xs text-forest hover:underline"
          >
            <span>Open Media Library</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
        <div className="rounded-xl border border-silver bg-pure p-6">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-forest" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-ink">
              Brand & Notification Settings
            </h2>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Configure homepage copy, SEO defaults, verified social links, and
            private contact notification recipient/sender addresses.
          </p>
          <Link
            to="/admin/settings"
            className="mt-3 inline-flex items-center gap-1 font-mono text-xs text-forest hover:underline"
          >
            <span>Open Settings</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
