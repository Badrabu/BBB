import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { ArrowUpRight, Info, Mail, Send } from "lucide-react";
import {
  CONTACT_CATEGORIES,
  CONTACT_CATEGORY_LABELS,
  type ContactCategory,
} from "@shared/constants/brand";
import { fetchPublicOverview } from "@/lib/api";
import { usePageMeta } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Reveal } from "@/components/motion/Reveal";

function parseInitialCategory(raw: string | null): ContactCategory {
  if (raw && (CONTACT_CATEGORIES as readonly string[]).includes(raw)) {
    return raw as ContactCategory;
  }
  return "general_introduction";
}

export function ConnectPage() {
  usePageMeta({
    title: "Connect",
    description:
      "Reach out to BUILT BY BADRDEEN for introductions, professional opportunities, collaborations, book enquiries, or project feedback.",
    canonicalPath: "/connect",
  });

  const [searchParams] = useSearchParams();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [category, setCategory] = useState<ContactCategory>(() =>
    parseInitialCategory(searchParams.get("category"))
  );
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [socialLinks, setSocialLinks] = useState<{
    linkedin: string;
    github: string;
  }>({ linkedin: "", github: "" });

  useEffect(() => {
    const controller = new AbortController();
    fetchPublicOverview(controller.signal)
      .then((res) => {
        setSocialLinks({
          linkedin: res.settings.social_linkedin_url || "",
          github: res.settings.social_github_url || "",
        });
      })
      .catch(() => {
        // optional social links fail gracefully
      });
    return () => controller.abort();
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(
      "Contact submission storage (D1), Turnstile verification, and Resend email notifications are scheduled for Phase 5. Your message has not been sent yet."
    );
  };

  return (
    <div>
      {/* Editorial Header */}
      <section className="border-b border-silver/80 bg-ivory">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-12 sm:px-6 sm:pb-16 sm:pt-16 lg:px-8">
          <Reveal className="max-w-3xl space-y-4">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="font-mono text-xs text-slate-muted">
                04
              </span>
              <span aria-hidden="true" className="h-px w-6 bg-amber" />
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-forest">
                CONNECT
              </p>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl lg:text-5xl">
              Introductions, opportunities & enquiries
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Reach out regarding professional opportunities, creative technology
              collaborations, published books, or thoughtful feedback on projects
              from The Workshop.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Left Editorial Guide Rail */}
          <Reveal className="space-y-6 lg:col-span-4">
            <div className="rounded-xl border border-silver bg-pure p-6">
              <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-forest">
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Topics Welcomed</span>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-navy/85">
                {CONTACT_CATEGORIES.map((cat) => (
                  <li key={cat} className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-amber"
                    />
                    <span>{CONTACT_CATEGORY_LABELS[cat]}</span>
                  </li>
                ))}
              </ul>
            </div>

            {(socialLinks.linkedin || socialLinks.github) && (
              <div className="rounded-xl border border-silver bg-pure p-6">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  Verified Channels
                </p>
                <div className="mt-4 flex flex-col gap-2.5">
                  {socialLinks.linkedin && (
                    <a
                      href={socialLinks.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-between rounded-md border border-silver bg-ivory px-3.5 py-2.5 font-mono text-xs text-ink transition-colors hover:border-ink/40"
                    >
                      <span>LinkedIn</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  {socialLinks.github && (
                    <a
                      href={socialLinks.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-between rounded-md border border-silver bg-ivory px-3.5 py-2.5 font-mono text-xs text-ink transition-colors hover:border-ink/40"
                    >
                      <span>GitHub</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </Reveal>

          {/* Main Contact Form Card */}
          <Reveal delay={0.06} className="lg:col-span-8">
            <form
              onSubmit={handleSubmit}
              className="space-y-6 rounded-xl border border-silver bg-pure p-6 sm:p-8"
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <label
                    htmlFor="contact-name"
                    className="block font-mono text-xs uppercase tracking-wider text-navy"
                  >
                    Name <span className="text-destructive">*</span>
                  </label>
                  <Input
                    id="contact-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    autoComplete="name"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="contact-email"
                    className="block font-mono text-xs uppercase tracking-wider text-navy"
                  >
                    Email <span className="text-destructive">*</span>
                  </label>
                  <Input
                    id="contact-email"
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
                    htmlFor="contact-organization"
                    className="block font-mono text-xs uppercase tracking-wider text-navy"
                  >
                    Organization (Optional)
                  </label>
                  <Input
                    id="contact-organization"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Company, team, or publication"
                    autoComplete="organization"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="contact-category"
                    className="block font-mono text-xs uppercase tracking-wider text-navy"
                  >
                    Inquiry Type <span className="text-destructive">*</span>
                  </label>
                  <select
                    id="contact-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ContactCategory)}
                    className="flex h-10 w-full rounded-md border border-input bg-card px-3.5 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {CONTACT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {CONTACT_CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="contact-subject"
                  className="block font-mono text-xs uppercase tracking-wider text-navy"
                >
                  Subject
                </label>
                <Input
                  id="contact-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of your note"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="contact-message"
                  className="block font-mono text-xs uppercase tracking-wider text-navy"
                >
                  Message <span className="text-destructive">*</span>
                </label>
                <Textarea
                  id="contact-message"
                  required
                  minLength={10}
                  rows={6}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share context, goals, timeline, or questions..."
                />
              </div>

              {notice && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-lg border border-amber/40 bg-amber/10 p-4 text-sm text-ink"
                >
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden="true" />
                  <span>{notice}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <p className="font-mono text-[11px] text-muted-foreground">
                  Protected by Turnstile & Resend email routing in Phase 5.
                </p>
                <Button type="submit" size="lg">
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Send Message</span>
                </Button>
              </div>
            </form>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
