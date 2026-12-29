-- BUILT BY BADRDEEN — Verified Default Settings & Clearly Marked Admin Placeholders
-- Migration 0002: Inserts only verified brand strings and hidden draft admin placeholders (no fabricated public claims)

INSERT OR IGNORE INTO site_settings (key, value, value_type, description, is_public, updated_by) VALUES
  ('site_name', 'BUILT BY BADRDEEN', 'string', 'Primary brand name displayed across the site', 1, 'system'),
  ('hero_headline', 'Curiosity is good. Building is better.', 'string', 'Primary homepage hero headline', 1, 'system'),
  ('hero_supporting_statement', 'I explore ideas across technology, finance, data and creativity — then turn them into books, applications and things people can use.', 'string', 'Primary homepage hero supporting statement', 1, 'system'),
  ('default_seo_title', 'BUILT BY BADRDEEN — Curiosity is good. Building is better.', 'string', 'Fallback HTML title for public pages', 1, 'system'),
  ('default_seo_description', 'I explore ideas across technology, finance, data and creativity — then turn them into books, applications and things people can use.', 'string', 'Fallback meta description for public pages', 1, 'system'),
  ('social_linkedin_url', '', 'string', 'Optional LinkedIn profile URL (leave empty until verified by owner)', 1, 'system'),
  ('social_github_url', '', 'string', 'Optional GitHub profile URL (leave empty until verified by owner)', 1, 'system'),
  ('contact_recipient_email', '', 'string', 'Private recipient email address for Resend contact notifications', 0, 'system'),
  ('contact_sender_email', '', 'string', 'Private verified Resend sender email address (e.g. studio@builtbybadrdeen.com)', 0, 'system'),
  ('contact_sender_name', 'BUILT BY BADRDEEN', 'string', 'Sender display name used in outgoing Resend notifications', 0, 'system');

-- Draft/hidden admin placeholders for owner-verified biography and background
-- These are NEVER exposed publicly until the owner replaces the placeholder and publishes them.
INSERT OR IGNORE INTO professional_profiles (
  id, section_key, title, content, metadata_json, is_placeholder, visibility, display_order, publication_status
) VALUES
  (
    'profile-bio-placeholder',
    'biography',
    'About Badrdeen (Owner Placeholder)',
    '',
    '{"placeholder_note":"Add verified biography in Admin > Expertise before publishing."}',
    1,
    'hidden',
    1,
    'draft'
  ),
  (
    'profile-focus-placeholder',
    'capabilities_overview',
    'Capabilities & Focus Areas (Owner Placeholder)',
    '',
    '{"placeholder_note":"Add verified capabilities summary in Admin > Expertise before publishing."}',
    1,
    'hidden',
    2,
    'draft'
  ),
  (
    'profile-availability-placeholder',
    'collaboration_note',
    'Opportunities & Collaboration (Owner Placeholder)',
    '',
    '{"placeholder_note":"Add verified collaboration/opportunity note in Admin > Expertise before publishing."}',
    1,
    'hidden',
    3,
    'draft'
  );
