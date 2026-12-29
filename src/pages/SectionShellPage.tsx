import { Link, useParams } from "react-router";
import { usePageMeta } from "@/lib/seo";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface SectionShellProps {
  title: string;
  sectionLabel: string;
  description: string;
  canonicalPath: string;
  phaseNote: string;
  noIndex?: boolean;
}

export function SectionShellPage({
  title,
  sectionLabel,
  description,
  canonicalPath,
  phaseNote,
  noIndex = false,
}: SectionShellProps) {
  const params = useParams();
  const slugSuffix = params.slug ? ` / ${params.slug}` : "";

  usePageMeta({
    title: `${title}${slugSuffix}`,
    description,
    canonicalPath: params.slug ? `${canonicalPath}/${params.slug}` : canonicalPath,
    noIndex,
  });

  return (
    <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="space-y-4">
        <Badge variant="forest">{sectionLabel}</Badge>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {title}
          {slugSuffix}
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>

      <Card className="mt-10 border-dashed">
        <CardHeader>
          <CardTitle className="text-base">
            Awaiting database-backed content
          </CardTitle>
          <CardDescription>{phaseNote}</CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            to="/"
            className="font-mono text-xs uppercase tracking-wider text-forest hover:underline"
          >
            Return home
          </Link>
        </CardContent>
      </Card>
    </section>
  );
}
