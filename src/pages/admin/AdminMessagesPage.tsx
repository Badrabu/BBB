import { useCallback, useEffect, useState } from "react";
import { Mail, MessageSquare } from "lucide-react";
import type {
  ContactSubmissionRecord,
  ProjectFeedbackRecord,
} from "@shared/types/cms";
import { CONTACT_CATEGORY_LABELS } from "@shared/constants/brand";
import {
  fetchAdminFeedback,
  fetchAdminMessages,
  patchAdminFeedbackStatus,
  patchAdminMessageStatus,
} from "@/lib/adminApi";
import { usePageMeta } from "@/lib/seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function AdminMessagesPage() {
  usePageMeta({
    title: "Contact Inbox",
    canonicalPath: "/admin/messages",
    noIndex: true,
  });

  const [tab, setTab] = useState<"messages" | "feedback">("messages");
  const [statusFilter, setStatusFilter] = useState("all");
  const [messages, setMessages] = useState<ContactSubmissionRecord[]>([]);
  const [feedback, setFeedback] = useState<ProjectFeedbackRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [msgRes, fbRes] = await Promise.all([
        fetchAdminMessages(tab === "messages" ? statusFilter : "all"),
        fetchAdminFeedback(tab === "feedback" ? statusFilter : "all"),
      ]);
      setMessages(msgRes.items);
      setFeedback(fbRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load inbox.");
    } finally {
      setLoading(false);
    }
  }, [tab, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="space-y-8">
      <div className="border-b border-silver pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-forest">
          Admin · Inbox
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">
          Contact Inbox & Feedback
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review stored contact submissions, Resend email delivery state, QR
          source attribution, and project feedback.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setTab("messages");
              setStatusFilter("all");
            }}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 font-mono text-xs uppercase tracking-wider ${
              tab === "messages"
                ? "bg-ink text-ivory"
                : "bg-pure text-navy hover:bg-secondary"
            }`}
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Contact Messages ({messages.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("feedback");
              setStatusFilter("all");
            }}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 font-mono text-xs uppercase tracking-wider ${
              tab === "feedback"
                ? "bg-ink text-ivory"
                : "bg-pure text-navy hover:bg-secondary"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Project Feedback ({feedback.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(tab === "messages"
            ? ["all", "new", "read", "replied", "archived"]
            : ["all", "new", "reviewed", "archived"]
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`cursor-pointer rounded-md border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider ${
                statusFilter === st
                  ? "border-ink bg-ink text-ivory"
                  : "border-silver bg-pure text-navy/75"
              }`}
            >
              {st}
            </button>
          ))}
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
        <p className="text-sm text-muted-foreground">Loading inbox...</p>
      ) : tab === "messages" ? (
        messages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-silver bg-pure/70 p-12 text-center">
            <Mail className="mx-auto h-8 w-8 text-silver" aria-hidden="true" />
            <p className="mt-3 font-display text-base font-semibold text-ink">
              No contact messages yet
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Submissions from /connect will be stored in D1 and listed here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => (
              <article
                key={msg.id}
                className="rounded-xl border border-silver bg-pure p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-bold text-ink">
                        {msg.subject || CONTACT_CATEGORY_LABELS[msg.category]}
                      </h2>
                      <Badge
                        variant={
                          msg.status === "new"
                            ? "amber"
                            : msg.status === "replied"
                              ? "forest"
                              : "muted"
                        }
                      >
                        {msg.status}
                      </Badge>
                      <Badge variant="outline">
                        {CONTACT_CATEGORY_LABELS[msg.category]}
                      </Badge>
                      <Badge
                        variant={
                          msg.email_delivery_status === "sent"
                            ? "forest"
                            : msg.email_delivery_status === "failed"
                              ? "amber"
                              : "muted"
                        }
                      >
                        Email: {msg.email_delivery_status}
                      </Badge>
                      {msg.source_attribution && (
                        <Badge variant="secondary">
                          source: {msg.source_attribution}
                        </Badge>
                      )}
                    </div>
                    <p className="font-mono text-xs text-muted-foreground">
                      From {msg.name} &lt;{msg.email}&gt;
                      {msg.organization ? ` · ${msg.organization}` : ""} ·{" "}
                      {new Date(msg.created_at).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(["read", "replied", "archived"] as const).map((nextSt) => (
                      <Button
                        key={nextSt}
                        type="button"
                        size="sm"
                        variant={msg.status === nextSt ? "default" : "outline"}
                        onClick={async () => {
                          await patchAdminMessageStatus(msg.id, nextSt);
                          await loadData();
                        }}
                      >
                        {nextSt}
                      </Button>
                    ))}
                  </div>
                </div>

                <p className="mt-4 rounded-lg border border-silver/70 bg-ivory/70 p-4 text-sm leading-relaxed text-navy whitespace-pre-line">
                  {msg.message}
                </p>

                {msg.email_error && (
                  <p className="mt-2 font-mono text-xs text-destructive">
                    Email error: {msg.email_error}
                  </p>
                )}
              </article>
            ))}
          </div>
        )
      ) : feedback.length === 0 ? (
        <div className="rounded-xl border border-dashed border-silver bg-pure/70 p-12 text-center">
          <MessageSquare className="mx-auto h-8 w-8 text-silver" aria-hidden="true" />
          <p className="mt-3 font-display text-base font-semibold text-ink">
            No project feedback yet
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {feedback.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-silver bg-pure p-6"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-bold text-ink">
                      {item.project_name ?? "General Project Feedback"}
                    </h2>
                    <Badge variant={item.status === "new" ? "amber" : "muted"}>
                      {item.status}
                    </Badge>
                  </div>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">
                    By {item.author_name}
                    {item.author_email ? ` <${item.author_email}>` : ""} ·{" "}
                    {new Date(item.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {(["reviewed", "archived"] as const).map((nextSt) => (
                    <Button
                      key={nextSt}
                      type="button"
                      size="sm"
                      variant={item.status === nextSt ? "default" : "outline"}
                      onClick={async () => {
                        await patchAdminFeedbackStatus(item.id, nextSt);
                        await loadData();
                      }}
                    >
                      {nextSt}
                    </Button>
                  ))}
                </div>
              </div>
              <p className="mt-4 rounded-lg border border-silver/70 bg-ivory/70 p-4 text-sm leading-relaxed text-navy whitespace-pre-line">
                {item.message}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
