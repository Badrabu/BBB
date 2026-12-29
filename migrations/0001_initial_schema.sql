-- BUILT BY BADRDEEN — Initial Cloudflare D1 Schema
-- Migration 0001: Core CMS, Media, Contact, Feedback, Profile, and Settings tables

PRAGMA foreign_keys = ON;

-- 1. Media Assets (Cloudflare R2 metadata & ownership)
CREATE TABLE IF NOT EXISTS media_assets (
  id TEXT PRIMARY KEY,
  object_key TEXT NOT NULL UNIQUE,
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_extension TEXT NOT NULL,
  byte_size INTEGER NOT NULL CHECK (byte_size > 0),
  width INTEGER,
  height INTEGER,
  alt_text TEXT NOT NULL DEFAULT '',
  entity_type TEXT NOT NULL DEFAULT 'general'
    CHECK (entity_type IN ('book', 'project', 'profile', 'site', 'general')),
  entity_id TEXT,
  uploaded_by TEXT NOT NULL,
  is_archived INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_media_assets_entity ON media_assets (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_media_assets_archived ON media_assets (is_archived, created_at DESC);

-- 2. Book Categories
CREATE TABLE IF NOT EXISTS book_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_book_categories_order ON book_categories (display_order ASC, name ASC);

-- 3. Books
CREATE TABLE IF NOT EXISTS books (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  slug TEXT NOT NULL UNIQUE,
  short_description TEXT NOT NULL DEFAULT '',
  full_description TEXT NOT NULL DEFAULT '',
  cover_media_id TEXT REFERENCES media_assets(id) ON DELETE SET NULL,
  gallery_json TEXT NOT NULL DEFAULT '[]',
  interior_previews_json TEXT NOT NULL DEFAULT '[]',
  age_range TEXT NOT NULL DEFAULT '',
  learning_objectives_json TEXT NOT NULL DEFAULT '[]',
  activity_highlights_json TEXT NOT NULL DEFAULT '[]',
  format TEXT NOT NULL DEFAULT '',
  amazon_url TEXT NOT NULL DEFAULT '',
  landing_page_url TEXT NOT NULL DEFAULT '',
  publication_date TEXT,
  featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  display_order INTEGER NOT NULL DEFAULT 0,
  publication_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'published', 'archived')),
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  social_media_id TEXT REFERENCES media_assets(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  published_at TEXT,
  archived_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_books_status_order ON books (publication_status, display_order ASC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_books_featured ON books (publication_status, featured, display_order ASC);

-- 4. Book Category Relations
CREATE TABLE IF NOT EXISTS book_category_relations (
  book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES book_categories(id) ON DELETE CASCADE,
  PRIMARY KEY (book_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_book_cat_rel_category ON book_category_relations (category_id);

-- 5. Project Categories
CREATE TABLE IF NOT EXISTS project_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_project_categories_order ON project_categories (display_order ASC, name ASC);

-- 6. Projects
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  short_description TEXT NOT NULL DEFAULT '',
  full_description TEXT NOT NULL DEFAULT '',
  problem TEXT NOT NULL DEFAULT '',
  product_approach TEXT NOT NULL DEFAULT '',
  key_features_json TEXT NOT NULL DEFAULT '[]',
  tech_stack_json TEXT NOT NULL DEFAULT '[]',
  category_id TEXT REFERENCES project_categories(id) ON DELETE SET NULL,
  cover_media_id TEXT REFERENCES media_assets(id) ON DELETE SET NULL,
  live_url TEXT NOT NULL DEFAULT '',
  github_url TEXT NOT NULL DEFAULT '',
  documentation_url TEXT NOT NULL DEFAULT '',
  development_status TEXT NOT NULL DEFAULT 'concept'
    CHECK (development_status IN ('concept', 'in_development', 'prototype', 'deployed', 'maintenance', 'archived')),
  start_date TEXT,
  update_date TEXT,
  featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  display_order INTEGER NOT NULL DEFAULT 0,
  publication_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'published', 'archived')),
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  social_media_id TEXT REFERENCES media_assets(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  published_at TEXT,
  archived_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_projects_status_order ON projects (publication_status, display_order ASC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_projects_featured ON projects (publication_status, featured, display_order ASC);
CREATE INDEX IF NOT EXISTS idx_projects_category ON projects (category_id);
CREATE INDEX IF NOT EXISTS idx_projects_dev_status ON projects (development_status);

-- 7. Project Images (Screenshots & visual assets)
CREATE TABLE IF NOT EXISTS project_images (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  media_id TEXT NOT NULL REFERENCES media_assets(id) ON DELETE CASCADE,
  caption TEXT NOT NULL DEFAULT '',
  alt_text TEXT NOT NULL DEFAULT '',
  is_primary INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0, 1)),
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_project_images_project ON project_images (project_id, display_order ASC);

-- 8. Skill Categories
CREATE TABLE IF NOT EXISTS skill_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_skill_categories_order ON skill_categories (display_order ASC, name ASC);

-- 9. Skills (Evidence-based capabilities; no invented numeric scores)
CREATE TABLE IF NOT EXISTS skills (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category_id TEXT REFERENCES skill_categories(id) ON DELETE SET NULL,
  description TEXT NOT NULL DEFAULT '',
  supporting_evidence TEXT NOT NULL DEFAULT '',
  related_experience TEXT NOT NULL DEFAULT '',
  proficiency_label TEXT NOT NULL DEFAULT '',
  visibility TEXT NOT NULL DEFAULT 'public'
    CHECK (visibility IN ('public', 'hidden')),
  featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  display_order INTEGER NOT NULL DEFAULT 0,
  publication_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'published', 'archived')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  published_at TEXT,
  archived_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_skills_status_order ON skills (publication_status, visibility, display_order ASC);
CREATE INDEX IF NOT EXISTS idx_skills_category ON skills (category_id);

-- 10. Project Skill Relations
CREATE TABLE IF NOT EXISTS project_skill_relations (
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  PRIMARY KEY (project_id, skill_id)
);

CREATE INDEX IF NOT EXISTS idx_project_skill_rel_skill ON project_skill_relations (skill_id);

-- 11. Professional Profiles (Editable biography, capabilities, and clearly marked placeholders)
CREATE TABLE IF NOT EXISTS professional_profiles (
  id TEXT PRIMARY KEY,
  section_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  metadata_json TEXT NOT NULL DEFAULT '{}',
  is_placeholder INTEGER NOT NULL DEFAULT 1 CHECK (is_placeholder IN (0, 1)),
  visibility TEXT NOT NULL DEFAULT 'hidden'
    CHECK (visibility IN ('public', 'hidden')),
  display_order INTEGER NOT NULL DEFAULT 0,
  publication_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'published', 'archived')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_profiles_status ON professional_profiles (publication_status, visibility, display_order ASC);

-- 12. Contact Submissions
CREATE TABLE IF NOT EXISTS contact_submissions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  organization TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL
    CHECK (category IN (
      'general_introduction',
      'professional_opportunity',
      'hiring_or_collaboration',
      'book_enquiry',
      'project_feedback',
      'other'
    )),
  subject TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  source_attribution TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'read', 'replied', 'archived')),
  email_delivery_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (email_delivery_status IN ('pending', 'sent', 'failed', 'skipped')),
  email_provider_id TEXT NOT NULL DEFAULT '',
  email_error TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_contact_status_created ON contact_submissions (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_category ON contact_submissions (category, created_at DESC);

-- 13. Project Feedback
CREATE TABLE IF NOT EXISTS project_feedback (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  contact_submission_id TEXT REFERENCES contact_submissions(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  author_email TEXT NOT NULL DEFAULT '',
  feedback_type TEXT NOT NULL DEFAULT 'general',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'reviewed', 'archived')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_project_feedback_project ON project_feedback (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_project_feedback_status ON project_feedback (status, created_at DESC);

-- 14. Site Settings (Key-value store with strict public/private visibility split)
CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  value_type TEXT NOT NULL DEFAULT 'string'
    CHECK (value_type IN ('string', 'json', 'boolean')),
  description TEXT NOT NULL DEFAULT '',
  is_public INTEGER NOT NULL DEFAULT 0 CHECK (is_public IN (0, 1)),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_by TEXT NOT NULL DEFAULT 'system'
);
