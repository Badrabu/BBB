import { z } from "zod";
import {
  ANALYTICS_EVENT_TYPES,
  normalizeAttributionSource,
} from "../constants/analytics";

export {
  ANALYTICS_EVENT_TYPES,
  ANALYTICS_EVENT_LABELS,
  normalizeAttributionSource,
  type AnalyticsEventType,
  type AnalyticsSummaryResponse,
} from "../constants/analytics";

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

export type AnalyticsEventInput = z.infer<typeof analyticsEventInputSchema>;
