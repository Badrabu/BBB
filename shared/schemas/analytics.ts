import { z } from "zod";

export const ANALYTICS_EVENT_TYPES = [
  "library_visit",
  "book_view",
  "book_purchase_click",
  "workshop_visit",
  "project_view",
  "demo_click",
  "github_click",
  "expertise_visit",
  "contact_submission",
] as const;

export type AnalyticsEventType = (typeof ANALYTICS_EVENT_TYPES)[number];

export const ANALYTICS_EVENT_LABELS: Record<AnalyticsEventType, string> = {
  library_visit: "Library visits",
  book_view: "Book views",
  book_purchase_click: "Book purchase clicks",
  workshop_visit: "Workshop visits",
  project_view: "Project views",
  demo_click: "Demo clicks",
  github_click: "GitHub clicks",
  expertise_visit: "Expertise visits",
  contact_submission: "Contact submissions",
};

export const analyticsEventInputSchema = z.object({
  event_type: z.enum(ANALYTICS_EVENT_TYPES),
  path: z
    .string()
    .trim()
    .max(200)
    .default("/")
    .transform((p) => {
      const noQuery = p.split(/[?#]/)[0] || "/";
      return noQuery.startsWith("/") ? noQuery : `/${noQuery}`;
    }),
  entity_type: z.enum(["book", "project", "page", "contact"]).default("page"),
  entity_slug: z
    .string()
    .trim()
    .max(120)
    .default("")
    .transform((s) => s.toLowerCase().replace(/[^a-z0-9-]/g, "")),
  source_attribution: z
    .string()
    .trim()
    .max(60)
    .default("")
    .transform((s) => normalizeAttributionSource(s)),
});

export function normalizeAttributionSource(raw: string | null | undefined): string {
  const cleaned = (raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 48);
  return cleaned || "direct";
}

export type AnalyticsEventInput = z.infer<typeof analyticsEventInputSchema>;

export interface AnalyticsSummaryResponse {
  days: number;
  totalEvents: number;
  byEventType: Record<AnalyticsEventType, number>;
  bySource: { source: string; count: number }[];
  topBooks: { slug: string; views: number; purchaseClicks: number }[];
  topProjects: { slug: string; views: number; demoClicks: number; githubClicks: number }[];
}
