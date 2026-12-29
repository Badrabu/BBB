import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Layers,
  Sparkles,
} from "lucide-react";
import type { BookRecord } from "@shared/types/cms";
import { ApiError, fetchPublicBookBySlug } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { usePageMeta } from "@/lib/seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Reveal } from "@/components/motion/Reveal";
import { EmptyCollectionState } from "@/components/public/EmptyCollectionState";
import { cn } from "@/lib/utils";

export function BookDetailPage() {
  const { slug = "" } = useParams();
  const [book, setBook] = useState<BookRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activePreviewUrl, setActivePreviewUrl] = useState<string | null>(null);
  const [activePreviewCaption, setActivePreviewCaption] = useState<string>("");

  useEffect(() => {
    if (!slug) return;
    const controller = new AbortController();
    setLoading(true);
    setNotFound(false);
    setError(null);

    fetchPublicBookBySlug(slug, controller.signal)
      .then((res) => {
        setBook(res.item);
        setActivePreviewUrl(res.item.cover_url);
        setActivePreviewCaption("");
        setLoading(false);
        trackEvent({
          eventType: "book_view",
          path: `/library/${res.item.slug}`,
          entityType: "book",
          entitySlug: res.item.slug,
        });
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
        } else {
          setError("Unable to load this book right now.");
        }
        setLoading(false);
      });

    return () => controller.abort();
  }, [slug]);

  usePageMeta({
    title: book ? book.seo_title || book.title : "Book",
    description: book
      ? book.seo_description || book.short_description || undefined
      : undefined,
    canonicalPath: `/library/${slug}`,
    ogImage: book?.social_image_url || book?.cover_url || undefined,
    ogType: "book",
    noIndex: notFound,
  });

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <Skeleton className="h-5 w-32" />
        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <Skeleton className="aspect-[3/4] rounded-xl lg:col-span-5" />
          <div className="space-y-4 lg:col-span-7">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-40 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !book) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyCollectionState
          icon={BookOpen}
          eyebrow={error ? "Error" : "Not Found"}
          title={error ?? "This book is not available"}
          description="It may still be in draft, archived, or the link may have changed."
          actionLabel="Back to The Library"
          actionTo="/library"
        />
      </div>
    );
  }

  const allVisuals = [
    ...(book.cover_url
      ? [{ url: book.cover_url, alt: book.title, caption: "Cover", kind: "Cover" }]
      : []),
    ...book.gallery
      .filter((g) => g.url)
      .map((g) => ({
        url: g.url!,
        alt: g.alt_text || book.title,
        caption: g.caption || "Gallery",
        kind: "Gallery",
      })),
    ...book.interior_previews
      .filter((p) => p.url)
      .map((p) => ({
        url: p.url!,
        alt: p.alt_text || `${book.title} interior preview`,
        caption: p.caption || "Interior Preview",
        kind: "Interior",
      })),
  ];

  const displayedUrl = activePreviewUrl || allVisuals[0]?.url || null;

  return (
    <article>
      <div className="border-b border-silver/80 bg-ivory">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-6 lg:px-8">
          <Link
            to="/library"
            className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-muted-foreground transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to The Library</span>
          </Link>

          <div className="mt-8 grid items-start gap-10 lg:grid-cols-12">
            {/* Visual Showcase */}
            <Reveal className="lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-silver bg-pure">
                {displayedUrl ? (
                  <img
                    src={displayedUrl}
                    alt={book.title}
                    className="aspect-[4/5] w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-3 bg-ivory p-8 text-center">
                    <BookOpen className="h-10 w-10 text-forest/60" aria-hidden="true" />
                    <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                      {book.format || "Published Edition"}
                    </span>
                  </div>
                )}
                {activePreviewCaption && (
                  <div className="border-t border-silver bg-ivory/60 px-4 py-2.5 font-mono text-xs text-muted-foreground">
                    {activePreviewCaption}
                  </div>
                )}
              </div>

              {allVisuals.length > 1 && (
                <div
                  className="mt-4 flex flex-wrap gap-2.5"
                  role="group"
                  aria-label="Book images and interior previews"
                >
                  {allVisuals.map((visual, i) => (
                    <button
                      key={`${visual.url}-${i}`}
                      type="button"
                      onClick={() => {
                        setActivePreviewUrl(visual.url);
                        setActivePreviewCaption(visual.caption);
                      }}
                      className={cn(
                        "group relative h-16 w-16 cursor-pointer overflow-hidden rounded-md border transition-all",
                        displayedUrl === visual.url
                          ? "border-ink ring-2 ring-ink/20"
                          : "border-silver opacity-75 hover:opacity-100"
                      )}
                      aria-label={`View ${visual.caption}`}
                    >
                      <img
                        src={visual.url}
                        alt={visual.alt}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </Reveal>

            {/* Editorial Details */}
            <Reveal delay={0.06} className="space-y-6 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                {book.featured && <Badge variant="amber">Featured</Badge>}
                {book.format && <Badge variant="muted">{book.format}</Badge>}
                {book.age_range && <Badge variant="outline">{book.age_range}</Badge>}
                {book.categories.map((cat) => (
                  <Badge key={cat.id} variant="forest">
                    {cat.name}
                  </Badge>
                ))}
              </div>

              <div>
                <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl lg:text-[2.75rem]">
                  {book.title}
                </h1>
                {book.subtitle && (
                  <p className="mt-2.5 text-lg font-medium text-muted-foreground">
                    {book.subtitle}
                  </p>
                )}
              </div>

              {book.short_description && (
                <p className="text-base leading-[1.75] text-navy/85 sm:text-lg">
                  {book.short_description}
                </p>
              )}

              {/* Primary Outbound Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {book.amazon_url && (
                  <Button asChild size="lg">
                    <a
                      href={book.amazon_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackEvent({
                          eventType: "book_purchase_click",
                          path: `/library/${book.slug}`,
                          entityType: "book",
                          entitySlug: book.slug,
                        })
                      }
                    >
                      <span>View on Amazon</span>
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </Button>
                )}
                {book.landing_page_url && (
                  <Button asChild variant="outline" size="lg" className="bg-pure">
                    <a
                      href={book.landing_page_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackEvent({
                          eventType: "book_purchase_click",
                          path: `/library/${book.slug}`,
                          entityType: "book",
                          entitySlug: book.slug,
                        })
                      }
                    >
                      <span>Book Landing Page</span>
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </Button>
                )}
                <Button asChild variant="ghost" size="lg">
                  <Link to="/connect">Book enquiry</Link>
                </Button>
              </div>

              {/* Structured Metadata Strip */}
              {(book.publication_date || book.format || book.age_range) && (
                <dl className="grid grid-cols-2 gap-4 rounded-xl border border-silver bg-pure p-5 sm:grid-cols-3">
                  {book.format && (
                    <div>
                      <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        <Layers className="h-3 w-3" aria-hidden="true" />
                        <span>Format</span>
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-ink">
                        {book.format}
                      </dd>
                    </div>
                  )}
                  {book.age_range && (
                    <div>
                      <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        <span>Age Range</span>
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-ink">
                        {book.age_range}
                      </dd>
                    </div>
                  )}
                  {book.publication_date && (
                    <div>
                      <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        <span>Published</span>
                      </dt>
                      <dd className="mt-1 font-mono text-sm text-ink">
                        {book.publication_date}
                      </dd>
                    </div>
                  )}
                </dl>
              )}
            </Reveal>
          </div>
        </div>
      </div>

      {/* Full Description, Learning Objectives & Activity Highlights */}
      {(book.full_description ||
        book.learning_objectives.length > 0 ||
        book.activity_highlights.length > 0) && (
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            {book.full_description && (
              <div className="space-y-4 lg:col-span-7">
                <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
                  About this book
                </h2>
                <div className="space-y-4 text-base leading-[1.8] text-navy/85 whitespace-pre-line">
                  {book.full_description}
                </div>
              </div>
            )}

            <div className="space-y-6 lg:col-span-5">
              {book.learning_objectives.length > 0 && (
                <div className="rounded-xl border border-silver bg-pure p-6">
                  <h2 className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-forest">
                    Learning Objectives
                  </h2>
                  <ul className="mt-4 space-y-3">
                    {book.learning_objectives.map((obj, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-navy/85">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-forest"
                          aria-hidden="true"
                        />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {book.activity_highlights.length > 0 && (
                <div className="rounded-xl border border-silver bg-pure p-6">
                  <h2 className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-amber">
                    Activity Highlights
                  </h2>
                  <ul className="mt-4 space-y-3">
                    {book.activity_highlights.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-navy/85">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
