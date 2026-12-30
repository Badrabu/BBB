import { useEffect, useState } from "react";
import { Link } from "react-router";
import { motion } from "motion/react";
import { ArrowRight, BookOpen, Briefcase, Cpu } from "lucide-react";
import { BRAND } from "@shared/constants/brand";
import { fetchPublicOverview } from "@/lib/api";
import { usePageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

interface JourneyCard {
  number: string;
  label: string;
  headline: string;
  description: string;
  cta: string;
  to: string;
  icon: typeof BookOpen;
  variant: "light-books" | "light-profile" | "dark-collaborate";
}

const JOURNEY_CARDS: readonly JourneyCard[] = [
  {
    number: "01",
    label: "CHILDREN'S BOOKS",
    headline: "Looking for children's books?",
    description:
      "Discover my published children's books, explore their stories and find the right book for your child.",
    cta: "EXPLORE THE BOOKS",
    to: "/library",
    icon: BookOpen,
    variant: "light-books",
  },
  {
    number: "02",
    label: "PROFESSIONAL PROFILE",
    headline: "Hiring or exploring opportunities?",
    description:
      "Explore my background, experience and work across data, AI development, analytics and economics.",
    cta: "VIEW PROFESSIONAL PROFILE",
    to: "/expertise",
    icon: Briefcase,
    variant: "light-profile",
  },
  {
    number: "03",
    label: "COLLABORATION",
    headline: "Building in data or AI?",
    description:
      "Interested in exchanging ideas, developing projects or collaborating with other technology and data professionals?",
    cta: "LET'S COLLABORATE",
    to: "/collaborate",
    icon: Cpu,
    variant: "dark-collaborate",
  },
];

export function HomePage() {
  const [settings, setSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    const controller = new AbortController();
    fetchPublicOverview(controller.signal)
      .then((res) => setSettings(res.settings))
      .catch(() => {
        // fallback seamlessly to verified BRAND defaults
      });
    return () => controller.abort();
  }, []);

  const headline = settings.hero_headline?.trim() || BRAND.headline;
  const supporting =
    settings.hero_supporting_statement?.trim() || BRAND.supportingStatement;

  usePageMeta({
    description: settings.default_seo_description?.trim() || supporting,
    canonicalPath: "/",
  });

  return (
    <div className="mx-auto max-w-2xl px-4 pb-12 pt-7 sm:px-6 sm:pb-20 sm:pt-12">
      {/* Concise Mobile-First Editorial Header */}
      <motion.header
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
        className="mb-7 space-y-2.5 sm:mb-10 sm:space-y-3"
      >
        <h1 className="font-display text-[1.95rem] font-bold leading-[1.08] tracking-[-0.03em] text-ink sm:text-[2.75rem]">
          {headline}
        </h1>
        <p className="max-w-xl text-[15px] leading-relaxed text-navy/75 sm:text-lg">
          {supporting}
        </p>
      </motion.header>

      {/* Exactly Three Large, Vertically Stacked, Full-Width Destination Cards */}
      <section aria-label="Choose your destination" className="space-y-4 sm:space-y-5">
        {JOURNEY_CARDS.map((card, index) => {
          const Icon = card.icon;
          const isDark = card.variant === "dark-collaborate";

          return (
            <motion.div
              key={card.to}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.34,
                delay: 0.05 + index * 0.055,
                ease: EDITORIAL_EASE,
              }}
            >
              <Link
                to={card.to}
                className={cn(
                  "group relative block w-full overflow-hidden rounded-2xl border p-6 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 sm:p-8",
                  isDark
                    ? "surface-dark border-border bg-ink text-ivory shadow-[0_14px_36px_rgba(11,18,32,0.16)] hover:-translate-y-0.5 hover:border-amber/60 focus-visible:ring-amber"
                    : "border-silver bg-pure text-ink shadow-[0_2px_10px_rgba(11,18,32,0.04)] hover:-translate-y-0.5 hover:border-ink/35 hover:shadow-[0_14px_32px_rgba(11,18,32,0.08)] focus-visible:ring-ink"
                )}
              >
                {/* Subtle Editorial Hairline Accent */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100",
                    card.variant === "light-books"
                      ? "bg-amber"
                      : card.variant === "light-profile"
                        ? "bg-ink"
                        : "bg-amber"
                  )}
                />

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "font-mono text-[11px] font-medium tracking-[0.16em]",
                        isDark ? "text-amber" : "text-navy/60"
                      )}
                    >
                      {card.number}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-px w-4",
                        isDark ? "bg-amber/50" : "bg-silver"
                      )}
                    />
                    <span
                      className={cn(
                        "font-mono text-[11px] font-medium uppercase tracking-[0.16em]",
                        isDark ? "text-ivory/85" : "text-navy/75"
                      )}
                    >
                      {card.label}
                    </span>
                  </div>

                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors",
                      isDark
                        ? "border-border bg-navy text-amber group-hover:border-amber/50"
                        : card.variant === "light-books"
                          ? "border-amber/30 bg-amber/10 text-ink group-hover:bg-amber/20"
                          : "border-silver bg-ivory text-ink group-hover:bg-ink group-hover:text-ivory"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>

                <h2
                  className={cn(
                    "mt-4 font-display text-[1.375rem] font-bold leading-snug tracking-[-0.02em] sm:text-2xl",
                    isDark ? "text-ivory" : "text-ink"
                  )}
                >
                  {card.headline}
                </h2>

                <p
                  className={cn(
                    "mt-2.5 text-[15px] leading-[1.6] sm:text-base",
                    isDark ? "text-slate-muted" : "text-navy/75"
                  )}
                >
                  {card.description}
                </p>

                <div className="mt-6">
                  <span
                    className={cn(
                      "flex min-h-[48px] w-full items-center justify-between rounded-xl px-5 font-mono text-xs font-semibold uppercase tracking-[0.14em] transition-colors sm:inline-flex sm:w-auto sm:gap-3",
                      isDark
                        ? "bg-amber text-ink group-hover:bg-amber/90"
                        : "bg-ink text-ivory group-hover:bg-navy"
                    )}
                  >
                    <span>{card.cta}</span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </section>
    </div>
  );
}
