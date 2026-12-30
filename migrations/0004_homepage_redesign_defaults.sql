-- BUILT BY BADRDEEN — Homepage Redesign Defaults & CV Setting
-- Migration 0004: Updates default hero/SEO copy (only when still on original defaults) and adds public cv_url setting

UPDATE site_settings
SET value = 'Ideas are good. Building is better.',
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
    updated_by = 'migration-0004'
WHERE key = 'hero_headline'
  AND value = 'Curiosity is good. Building is better.';

UPDATE site_settings
SET value = 'Books, technology and people building what comes next.',
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
    updated_by = 'migration-0004'
WHERE key = 'hero_supporting_statement'
  AND value = 'I explore ideas across technology, finance, data and creativity — then turn them into books, applications and things people can use.';

UPDATE site_settings
SET value = 'BUILT BY BADRDEEN — Ideas are good. Building is better.',
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
    updated_by = 'migration-0004'
WHERE key = 'default_seo_title'
  AND value = 'BUILT BY BADRDEEN — Curiosity is good. Building is better.';

UPDATE site_settings
SET value = 'Books, technology and people building what comes next.',
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
    updated_by = 'migration-0004'
WHERE key = 'default_seo_description'
  AND value = 'I explore ideas across technology, finance, data and creativity — then turn them into books, applications and things people can use.';

INSERT OR IGNORE INTO site_settings (key, value, value_type, description, is_public, updated_by) VALUES
  ('cv_url', '', 'string', 'Optional public URL to your verified CV/resume PDF (shown on Professional Profile when set)', 1, 'migration-0004');
