import { Link } from "react-router";
import { ArrowRight, BookOpen, Wrench, Layers } from "lucide-react";
import { BRAND, MAIN_NAV } from "@shared/constants/brand";
import { usePageMeta } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const SECTION_ICONS = {
  "/library": BookOpen,
  "/workshop": Wrench,
  "/expertise": Layers,
} as const;

export function HomePage() {
  usePageMeta({
    canonicalPath: "/",
  });

  const sections = MAIN_NAV.filter((item) => item.path !== "/connect");

  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:px-8">
        <div className="max-w-3xl space-y-6">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-forest">
            {BRAND.name}
          </p>
          <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-6xl">
            {BRAND.headline}
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
            {BRAND.supportingStatement}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild size="lg">
              <Link to="/workshop">
                Explore The Workshop
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/library">Browse The Library</Link>
            </Button>
            <Button asChild variant="ghost" size="lg">
              <Link to="/connect">Connect</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="border-t border-silver bg-pure/60 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            {sections.map((section) => {
              const Icon =
                SECTION_ICONS[section.path as keyof typeof SECTION_ICONS];
              return (
                <Card
                  key={section.path}
                  className="flex flex-col justify-between transition-colors hover:border-navy/40"
                >
                  <CardHeader>
                    <div className="mb-3 flex items-center justify-between">
                      <Icon className="h-5 w-5 text-forest" aria-hidden="true" />
                      <Badge variant="muted">Section</Badge>
                    </div>
                    <CardTitle className="text-lg tracking-wide">
                      {section.label}
                    </CardTitle>
                    <CardDescription>{section.summary}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Link
                      to={section.path}
                      className="inline-flex items-center gap-1.5 font-mono text-xs font-medium uppercase tracking-wider text-navy hover:text-forest"
                    >
                      <span>Enter</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
