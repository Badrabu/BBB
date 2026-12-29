import {
  ANALYTICS_EVENT_TYPES,
  normalizeAttributionSource,
  type AnalyticsEventInput,
  type AnalyticsEventType,
  type AnalyticsSummaryResponse,
} from "@shared/schemas/analytics";
import { nowIso } from "./cms";

export async function recordAnalyticsEvent(
  db: D1Database,
  input: AnalyticsEventInput
): Promise<string> {
  const id = crypto.randomUUID();
  const ts = nowIso();
  const normalizedSource = normalizeAttributionSource(input.source_attribution);

  await db
    .prepare(
      `INSERT INTO analytics_events (
        id, event_type, path, entity_type, entity_slug, source_attribution, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      input.event_type,
      input.path,
      input.entity_type,
      input.entity_slug,
      normalizedSource,
      ts
    )
    .run();

  return id;
}

export async function getAnalyticsSummary(
  db: D1Database,
  days = 30
): Promise<AnalyticsSummaryResponse> {
  const safeDays = Math.min(Math.max(Math.floor(days) || 30, 1), 365);
  const cutoffIso = new Date(
    Date.now() - safeDays * 24 * 60 * 60 * 1000
  ).toISOString();

  const [eventRows, sourceRows, bookRows, projectRows] = await Promise.all([
    db
      .prepare(
        `SELECT event_type, COUNT(*) AS count
         FROM analytics_events
         WHERE created_at >= ?
         GROUP BY event_type`
      )
      .bind(cutoffIso)
      .all<{ event_type: AnalyticsEventType; count: number }>(),

    db
      .prepare(
        `SELECT source_attribution AS source, COUNT(*) AS count
         FROM analytics_events
         WHERE created_at >= ?
         GROUP BY source_attribution
         ORDER BY count DESC, source_attribution ASC`
      )
      .bind(cutoffIso)
      .all<{ source: string; count: number }>(),

    db
      .prepare(
        `SELECT
          entity_slug AS slug,
          SUM(CASE WHEN event_type = 'book_view' THEN 1 ELSE 0 END) AS views,
          SUM(CASE WHEN event_type = 'book_purchase_click' THEN 1 ELSE 0 END) AS purchaseClicks
         FROM analytics_events
         WHERE created_at >= ? AND entity_type = 'book' AND entity_slug != ''
         GROUP BY entity_slug
         ORDER BY views DESC, purchaseClicks DESC
         LIMIT 10`
      )
      .bind(cutoffIso)
      .all<{ slug: string; views: number; purchaseClicks: number }>(),

    db
      .prepare(
        `SELECT
          entity_slug AS slug,
          SUM(CASE WHEN event_type = 'project_view' THEN 1 ELSE 0 END) AS views,
          SUM(CASE WHEN event_type = 'demo_click' THEN 1 ELSE 0 END) AS demoClicks,
          SUM(CASE WHEN event_type = 'github_click' THEN 1 ELSE 0 END) AS githubClicks
         FROM analytics_events
         WHERE created_at >= ? AND entity_type = 'project' AND entity_slug != ''
         GROUP BY entity_slug
         ORDER BY views DESC, demoClicks DESC
         LIMIT 10`
      )
      .bind(cutoffIso)
      .all<{
        slug: string;
        views: number;
        demoClicks: number;
        githubClicks: number;
      }>(),
  ]);

  const byEventType = {} as Record<AnalyticsEventType, number>;
  for (const type of ANALYTICS_EVENT_TYPES) {
    byEventType[type] = 0;
  }

  let totalEvents = 0;
  for (const row of eventRows.results ?? []) {
    const count = Number(row.count ?? 0);
    if (row.event_type in byEventType) {
      byEventType[row.event_type] = count;
      totalEvents += count;
    }
  }

  return {
    days: safeDays,
    totalEvents,
    byEventType,
    bySource: (sourceRows.results ?? []).map((r) => ({
      source: r.source,
      count: Number(r.count ?? 0),
    })),
    topBooks: (bookRows.results ?? []).map((r) => ({
      slug: r.slug,
      views: Number(r.views ?? 0),
      purchaseClicks: Number(r.purchaseClicks ?? 0),
    })),
    topProjects: (projectRows.results ?? []).map((r) => ({
      slug: r.slug,
      views: Number(r.views ?? 0),
      demoClicks: Number(r.demoClicks ?? 0),
      githubClicks: Number(r.githubClicks ?? 0),
    })),
  };
}
