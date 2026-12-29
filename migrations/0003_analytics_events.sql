-- BUILT BY BADRDEEN — Privacy-First Analytics & QR Attribution
-- Migration 0003: Stores strictly allowlisted aggregate events with ZERO personal information (no IP, no email, no cookies)

CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL
    CHECK (event_type IN (
      'library_visit',
      'book_view',
      'book_purchase_click',
      'workshop_visit',
      'project_view',
      'demo_click',
      'github_click',
      'expertise_visit',
      'contact_submission'
    )),
  path TEXT NOT NULL DEFAULT '/',
  entity_type TEXT NOT NULL DEFAULT 'page'
    CHECK (entity_type IN ('book', 'project', 'page', 'contact')),
  entity_slug TEXT NOT NULL DEFAULT '',
  source_attribution TEXT NOT NULL DEFAULT 'direct',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_analytics_created ON analytics_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_event_type ON analytics_events (event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_source ON analytics_events (source_attribution, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_entity ON analytics_events (entity_type, entity_slug);
