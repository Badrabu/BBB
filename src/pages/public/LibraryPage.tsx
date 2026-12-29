import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  BookOpen,
  ExternalLink,
  Search,
  Sparkles,
} from "lucide-react";
import type { BookRecord, CategoryRecord } from "@shared/types/cms";
import { fetchPublicBooks } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { usePageMeta } from "@/lib/seo";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Reveal } from "@/components/motion/Reveal";
import { EmptyCollectionState } from "@/components/public/EmptyCollectionState";
import { cn } from "@/lib/utils";

export function LibraryPage() {
  usePageMeta({
    title: "The Library",
    description:
      "Books, publishing and educational projects from BUILT BY BADRDEEN.",
    canonicalPath: "/library",
  });

  useEffect(() => {
    trackEvent({ eventType: "library_visit", path: "/library" });
  }, []);

  const [books, setBooks] = useState<BookRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      fetchPublicBooks(
        {
          category: activeCategory || undefined,
          q: searchQuery || undefined,
          featured: featuredOnly ? true : undefined,
        },
        controller.signal
      )
        .then((res) => {
          setBooks(res.items);
          setCategories(res.categories);
          setLoading(false);
        })
        .catch((err) => {
          if (err?.name !== "AbortError") {
            setError("Unable to load library catalog right now.");
            setLoading(false);
          }
        });
    }, 150);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeCategory, searchQuery, featuredOnly]);

  const hasFilters = Boolean(activeCategory || searchQuery.trim() || featuredOnly);

  return (
    <div>
      {/* Editorial Header */}
      <section className="border-b border-silver/80 bg-ivory">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-12 sm:px-6 sm:pb-16 sm:pt-16 lg:px-8">
          <Reveal className="max-w-3xl space-y-4">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="font-mono text-xs text-slate-muted">
                01
              </span>
              <span aria-hidden="true" className="h-px w-6 bg-forest" />
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-forest">
                THE LIBRARY
              </p>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl lg:text-5xl">
              Books, publishing & educational work
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Published titles, activity books, and educational editions designed to
              make curiosity practical and rewarding.
            </p>
          </Reveal>

          {/* Search & Filter Toolbar */}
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
                placeholder="Search titles or topics..."
                aria-label="Search books"
                className="pl-10"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFeaturedOnly((prev) => !prev)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors",
                  featuredOnly
                    ? "border-amber bg-amber/20 text-ink"
                    : "border-silver bg-pure text-navy/75 hover:border-ink/40"
                )}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Featured</span>
              </button>

              {categories.length > 0 && (
                <>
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
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Grid */}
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
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((n) => (
              <div
                key={n}
                className="overflow-hidden rounded-xl border border-silver bg-pure"
              >
                <Skeleton className="aspect-[4/3] w-full rounded-none" />
                <div className="space-y-3 p-6">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-16 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : books.length === 0 ? (
          <EmptyCollectionState
            icon={BookOpen}
            eyebrow={hasFilters ? "No Matches" : "The Library"}
            title={
              hasFilters
                ? "No published books match these filters"
                : "Published books will appear here"
            }
            description={
              hasFilters
                ? "Try broadening your search terms or clearing active category filters."
                : "Books are managed directly through the BUILT BY BADRDEEN publishing CMS and appear here once verified and published."
            }
            onReset={
              hasFilters
                ? () => {
                    setActiveCategory("");
                    setSearchQuery("");
                    setFeaturedOnly(false);
                  }
                : undefined
            }
            actionLabel="Enquire about upcoming titles"
            actionTo="/connect"
          />
        ) : (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {books.map((book, idx) => (
              <Reveal key={book.id} delay={idx * 0.04}>
                <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-silver bg-pure transition-all duration-200 hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-[0_14px_34px_rgba(11,18,32,0.06)]">
                  <Link
                    to={`/library/${book.slug}`}
                    className="block aspect-[4/3] w-full overflow-hidden border-b border-silver bg-ivory"
                  >
                    {book.cover_url ? (
                      <img
                        src={book.cover_url}
                        alt={book.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center">
                        <BookOpen
                          className="h-8 w-8 text-forest/60"
                          aria-hidden="true"
                        />
                        <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                          {book.format || "Edition"}
                        </span>
                      </div>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {book.featured && <Badge variant="amber">Featured</Badge>}
                        {book.format && <Badge variant="muted">{book.format}</Badge>}
                        {book.age_range && (
                          <Badge variant="outline">{book.age_range}</Badge>
                        )}
                      </div>

                      <h2 className="mt-4 font-display text-xl font-bold leading-snug text-ink">
                        <Link
                          to={`/library/${book.slug}`}
                          className="transition-colors hover:text-forest"
                        >
                          {book.title}
                        </Link>
                      </h2>
                      {book.subtitle && (
                        <p className="mt-1 text-sm font-medium text-muted-foreground">
                          {book.subtitle}
                        </p>
                      )}
                      {book.short_description && (
                        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-navy/80">
                          {book.short_description}
                        </p>
                      )}

                      {book.categories.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {book.categories.map((cat) => (
                            <span
                              key={cat.id}
                              className="rounded bg-ivory px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
                            >
                              {cat.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-silver/70 pt-4">
                      <Link
                        to={`/library/${book.slug}`}
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink transition-colors hover:text-forest"
                      >
                        <span>View book</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      {book.amazon_url && (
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
                          className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-forest hover:underline"
                        >
                          <span>Amazon</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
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
    </div>
  );
}
