import type {
  BookRecord,
  CategoryRecord,
  ContactSubmissionRecord,
  MediaRefItem,
  ProfessionalProfileRecord,
  ProjectFeedbackRecord,
  ProjectImageRecord,
  ProjectRecord,
  RelatedProjectSummary,
  RelatedSkillSummary,
  SiteSettingRecord,
  SkillRecord,
} from "@shared/types/cms";
import type {
  BookInput,
  CategoryInput,
  ProfessionalProfileInput,
  ProjectInput,
  SkillInput,
} from "@shared/schemas/cms";
import { toSlug } from "@shared/schemas/cms";
import type {
  ContactCategory,
  ProjectDevStatus,
  PublicationStatus,
} from "@shared/constants/brand";
import { mediaUrlForId } from "./media";

export function nowIso(): string {
  return new Date().toISOString();
}

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function enrichMediaRefs(items: MediaRefItem[]): MediaRefItem[] {
  return items.map((item) => ({
    ...item,
    url: `/media/${item.media_id}`,
  }));
}

export async function ensureUniqueSlug(
  db: D1Database,
  table:
    | "books"
    | "book_categories"
    | "projects"
    | "project_categories"
    | "skills"
    | "skill_categories",
  desiredSlug: string,
  excludeId?: string
): Promise<string> {
  const base = toSlug(desiredSlug);
  let candidate = base;
  let suffix = 2;

  while (true) {
    const query = excludeId
      ? db
          .prepare(`SELECT id FROM ${table} WHERE slug = ? AND id != ? LIMIT 1`)
          .bind(candidate, excludeId)
      : db.prepare(`SELECT id FROM ${table} WHERE slug = ? LIMIT 1`).bind(candidate);
    const existing = await query.first<{ id: string }>();
    if (!existing) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}

// ---------- Categories (shared across books, projects, skills) ----------

export type CategoryTable =
  | "book_categories"
  | "project_categories"
  | "skill_categories";

export async function listCategories(
  db: D1Database,
  table: CategoryTable
): Promise<CategoryRecord[]> {
  const { results } = await db
    .prepare(
      `SELECT id, name, slug, description, display_order, created_at, updated_at
       FROM ${table}
       ORDER BY display_order ASC, name ASC`
    )
    .all<CategoryRecord>();
  return results ?? [];
}

export async function createCategory(
  db: D1Database,
  table: CategoryTable,
  input: CategoryInput
): Promise<CategoryRecord> {
  const id = crypto.randomUUID();
  const slug = await ensureUniqueSlug(db, table, input.slug ?? input.name);
  const ts = nowIso();

  await db
    .prepare(
      `INSERT INTO ${table} (id, name, slug, description, display_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(id, input.name, slug, input.description, input.display_order, ts, ts)
    .run();

  return {
    id,
    name: input.name,
    slug,
    description: input.description,
    display_order: input.display_order,
    created_at: ts,
    updated_at: ts,
  };
}

export async function updateCategory(
  db: D1Database,
  table: CategoryTable,
  id: string,
  input: CategoryInput
): Promise<CategoryRecord | null> {
  const existing = await db
    .prepare(`SELECT id, created_at FROM ${table} WHERE id = ?`)
    .bind(id)
    .first<{ id: string; created_at: string }>();
  if (!existing) return null;

  const slug = await ensureUniqueSlug(db, table, input.slug ?? input.name, id);
  const ts = nowIso();

  await db
    .prepare(
      `UPDATE ${table}
       SET name = ?, slug = ?, description = ?, display_order = ?, updated_at = ?
       WHERE id = ?`
    )
    .bind(input.name, slug, input.description, input.display_order, ts, id)
    .run();

  return {
    id,
    name: input.name,
    slug,
    description: input.description,
    display_order: input.display_order,
    created_at: existing.created_at,
    updated_at: ts,
  };
}

export async function deleteCategory(
  db: D1Database,
  table: CategoryTable,
  id: string
): Promise<boolean> {
  const result = await db
    .prepare(`DELETE FROM ${table} WHERE id = ?`)
    .bind(id)
    .run();
  return (result.meta?.changes ?? 0) > 0;
}

// ---------- Books ----------

interface BookRow {
  id: string;
  title: string;
  subtitle: string;
  slug: string;
  short_description: string;
  full_description: string;
  cover_media_id: string | null;
  gallery_json: string;
  interior_previews_json: string;
  age_range: string;
  learning_objectives_json: string;
  activity_highlights_json: string;
  format: string;
  amazon_url: string;
  landing_page_url: string;
  publication_date: string | null;
  featured: number;
  display_order: number;
  publication_status: PublicationStatus;
  seo_title: string;
  seo_description: string;
  social_media_id: string | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  archived_at: string | null;
}

async function hydrateBooks(db: D1Database, rows: BookRow[]): Promise<BookRecord[]> {
  if (rows.length === 0) return [];

  const { results: relRows } = await db
    .prepare(
      `SELECT r.book_id, c.id, c.name, c.slug, c.description, c.display_order, c.created_at, c.updated_at
       FROM book_category_relations r
       INNER JOIN book_categories c ON c.id = r.category_id
       ORDER BY c.display_order ASC, c.name ASC`
    )
    .all<CategoryRecord & { book_id: string }>();

  const categoriesByBook = new Map<string, CategoryRecord[]>();
  for (const rel of relRows ?? []) {
    const list = categoriesByBook.get(rel.book_id) ?? [];
    list.push({
      id: rel.id,
      name: rel.name,
      slug: rel.slug,
      description: rel.description,
      display_order: rel.display_order,
      created_at: rel.created_at,
      updated_at: rel.updated_at,
    });
    categoriesByBook.set(rel.book_id, list);
  }

  return rows.map((row) => {
    const categories = categoriesByBook.get(row.id) ?? [];
    return {
      id: row.id,
      title: row.title,
      subtitle: row.subtitle,
      slug: row.slug,
      short_description: row.short_description,
      full_description: row.full_description,
      cover_media_id: row.cover_media_id,
      cover_url: mediaUrlForId(row.cover_media_id),
      gallery: enrichMediaRefs(safeParseJson<MediaRefItem[]>(row.gallery_json, [])),
      interior_previews: enrichMediaRefs(
        safeParseJson<MediaRefItem[]>(row.interior_previews_json, [])
      ),
      age_range: row.age_range,
      categories,
      category_ids: categories.map((c) => c.id),
      learning_objectives: safeParseJson<string[]>(row.learning_objectives_json, []),
      activity_highlights: safeParseJson<string[]>(row.activity_highlights_json, []),
      format: row.format,
      amazon_url: row.amazon_url,
      landing_page_url: row.landing_page_url,
      publication_date: row.publication_date,
      featured: Boolean(row.featured),
      display_order: row.display_order,
      publication_status: row.publication_status,
      seo_title: row.seo_title,
      seo_description: row.seo_description,
      social_media_id: row.social_media_id,
      social_image_url: mediaUrlForId(row.social_media_id),
      created_at: row.created_at,
      updated_at: row.updated_at,
      published_at: row.published_at,
      archived_at: row.archived_at,
    };
  });
}

export async function listBooks(
  db: D1Database,
  filters: {
    status?: PublicationStatus | "all";
    featured?: boolean;
    categorySlug?: string;
    search?: string;
  } = {}
): Promise<BookRecord[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.status && filters.status !== "all") {
    conditions.push("b.publication_status = ?");
    params.push(filters.status);
  }
  if (typeof filters.featured === "boolean") {
    conditions.push("b.featured = ?");
    params.push(filters.featured ? 1 : 0);
  }
  if (filters.categorySlug) {
    conditions.push(
      `EXISTS (
        SELECT 1 FROM book_category_relations bcr
        INNER JOIN book_categories bc ON bc.id = bcr.category_id
        WHERE bcr.book_id = b.id AND bc.slug = ?
      )`
    );
    params.push(filters.categorySlug);
  }
  if (filters.search?.trim()) {
    const pattern = `%${filters.search.trim().toLowerCase()}%`;
    conditions.push(
      "(LOWER(b.title) LIKE ? OR LOWER(b.subtitle) LIKE ? OR LOWER(b.short_description) LIKE ?)"
    );
    params.push(pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const sql = `SELECT b.* FROM books b ${whereClause} ORDER BY b.display_order ASC, b.created_at DESC`;

  const stmt = db.prepare(sql);
  const { results } = await (params.length > 0 ? stmt.bind(...params) : stmt).all<BookRow>();
  return hydrateBooks(db, results ?? []);
}

export async function getBookById(db: D1Database, id: string): Promise<BookRecord | null> {
  const row = await db.prepare("SELECT * FROM books WHERE id = ?").bind(id).first<BookRow>();
  if (!row) return null;
  const hydrated = await hydrateBooks(db, [row]);
  return hydrated[0] ?? null;
}

export async function getPublishedBookBySlug(
  db: D1Database,
  slug: string
): Promise<BookRecord | null> {
  const row = await db
    .prepare("SELECT * FROM books WHERE slug = ? AND publication_status = 'published'")
    .bind(slug)
    .first<BookRow>();
  if (!row) return null;
  const hydrated = await hydrateBooks(db, [row]);
  return hydrated[0] ?? null;
}

export async function createBook(db: D1Database, input: BookInput): Promise<BookRecord> {
  const id = crypto.randomUUID();
  const slug = await ensureUniqueSlug(db, "books", input.slug ?? input.title);
  const ts = nowIso();
  const publishedAt = input.publication_status === "published" ? ts : null;
  const archivedAt = input.publication_status === "archived" ? ts : null;

  await db
    .prepare(
      `INSERT INTO books (
        id, title, subtitle, slug, short_description, full_description,
        cover_media_id, gallery_json, interior_previews_json, age_range,
        learning_objectives_json, activity_highlights_json, format,
        amazon_url, landing_page_url, publication_date,
        featured, display_order, publication_status,
        seo_title, seo_description, social_media_id,
        created_at, updated_at, published_at, archived_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      input.title,
      input.subtitle,
      slug,
      input.short_description,
      input.full_description,
      input.cover_media_id ?? null,
      JSON.stringify(input.gallery),
      JSON.stringify(input.interior_previews),
      input.age_range,
      JSON.stringify(input.learning_objectives),
      JSON.stringify(input.activity_highlights),
      input.format,
      input.amazon_url,
      input.landing_page_url,
      input.publication_date ?? null,
      input.featured ? 1 : 0,
      input.display_order,
      input.publication_status,
      input.seo_title,
      input.seo_description,
      input.social_media_id ?? null,
      ts,
      ts,
      publishedAt,
      archivedAt
    )
    .run();

  for (const catId of input.category_ids) {
    await db
      .prepare(
        "INSERT OR IGNORE INTO book_category_relations (book_id, category_id) VALUES (?, ?)"
      )
      .bind(id, catId)
      .run();
  }

  return (await getBookById(db, id))!;
}

export async function updateBook(
  db: D1Database,
  id: string,
  input: BookInput
): Promise<BookRecord | null> {
  const existing = await db
    .prepare("SELECT id, published_at, archived_at FROM books WHERE id = ?")
    .bind(id)
    .first<{ id: string; published_at: string | null; archived_at: string | null }>();
  if (!existing) return null;

  const slug = await ensureUniqueSlug(db, "books", input.slug ?? input.title, id);
  const ts = nowIso();
  const publishedAt =
    input.publication_status === "published" ? existing.published_at ?? ts : existing.published_at;
  const archivedAt =
    input.publication_status === "archived" ? existing.archived_at ?? ts : null;

  await db
    .prepare(
      `UPDATE books SET
        title = ?, subtitle = ?, slug = ?, short_description = ?, full_description = ?,
        cover_media_id = ?, gallery_json = ?, interior_previews_json = ?, age_range = ?,
        learning_objectives_json = ?, activity_highlights_json = ?, format = ?,
        amazon_url = ?, landing_page_url = ?, publication_date = ?,
        featured = ?, display_order = ?, publication_status = ?,
        seo_title = ?, seo_description = ?, social_media_id = ?,
        updated_at = ?, published_at = ?, archived_at = ?
       WHERE id = ?`
    )
    .bind(
      input.title,
      input.subtitle,
      slug,
      input.short_description,
      input.full_description,
      input.cover_media_id ?? null,
      JSON.stringify(input.gallery),
      JSON.stringify(input.interior_previews),
      input.age_range,
      JSON.stringify(input.learning_objectives),
      JSON.stringify(input.activity_highlights),
      input.format,
      input.amazon_url,
      input.landing_page_url,
      input.publication_date ?? null,
      input.featured ? 1 : 0,
      input.display_order,
      input.publication_status,
      input.seo_title,
      input.seo_description,
      input.social_media_id ?? null,
      ts,
      publishedAt,
      archivedAt,
      id
    )
    .run();

  await db.prepare("DELETE FROM book_category_relations WHERE book_id = ?").bind(id).run();
  for (const catId of input.category_ids) {
    await db
      .prepare(
        "INSERT OR IGNORE INTO book_category_relations (book_id, category_id) VALUES (?, ?)"
      )
      .bind(id, catId)
      .run();
  }

  return getBookById(db, id);
}

export async function duplicateBook(db: D1Database, id: string): Promise<BookRecord | null> {
  const existing = await getBookById(db, id);
  if (!existing) return null;

  return createBook(db, {
    title: `${existing.title} (Copy)`,
    subtitle: existing.subtitle,
    slug: `${existing.slug}-copy`,
    short_description: existing.short_description,
    full_description: existing.full_description,
    cover_media_id: existing.cover_media_id,
    gallery: existing.gallery.map(({ media_id, caption, alt_text }) => ({
      media_id,
      caption,
      alt_text,
    })),
    interior_previews: existing.interior_previews.map(({ media_id, caption, alt_text }) => ({
      media_id,
      caption,
      alt_text,
    })),
    age_range: existing.age_range,
    category_ids: existing.category_ids,
    learning_objectives: existing.learning_objectives,
    activity_highlights: existing.activity_highlights,
    format: existing.format,
    amazon_url: existing.amazon_url,
    landing_page_url: existing.landing_page_url,
    publication_date: existing.publication_date,
    featured: false,
    display_order: existing.display_order + 1,
    publication_status: "draft",
    seo_title: existing.seo_title,
    seo_description: existing.seo_description,
    social_media_id: existing.social_media_id,
  });
}

// ---------- Projects ----------

interface ProjectRow {
  id: string;
  name: string;
  slug: string;
  short_description: string;
  full_description: string;
  problem: string;
  product_approach: string;
  key_features_json: string;
  tech_stack_json: string;
  category_id: string | null;
  cover_media_id: string | null;
  live_url: string;
  github_url: string;
  documentation_url: string;
  development_status: ProjectDevStatus;
  start_date: string | null;
  update_date: string | null;
  featured: number;
  display_order: number;
  publication_status: PublicationStatus;
  seo_title: string;
  seo_description: string;
  social_media_id: string | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  archived_at: string | null;
}

async function hydrateProjects(
  db: D1Database,
  rows: ProjectRow[],
  publicOnlyRelations = false
): Promise<ProjectRecord[]> {
  if (rows.length === 0) return [];

  const categories = await listCategories(db, "project_categories");
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const { results: imageRows } = await db
    .prepare(
      `SELECT id, project_id, media_id, caption, alt_text, is_primary, display_order, created_at
       FROM project_images
       ORDER BY display_order ASC, created_at ASC`
    )
    .all<{
      id: string;
      project_id: string;
      media_id: string;
      caption: string;
      alt_text: string;
      is_primary: number;
      display_order: number;
      created_at: string;
    }>();

  const imagesByProject = new Map<string, ProjectImageRecord[]>();
  for (const img of imageRows ?? []) {
    const list = imagesByProject.get(img.project_id) ?? [];
    list.push({
      id: img.id,
      project_id: img.project_id,
      media_id: img.media_id,
      url: `/media/${img.media_id}`,
      caption: img.caption,
      alt_text: img.alt_text,
      is_primary: Boolean(img.is_primary),
      display_order: img.display_order,
      created_at: img.created_at,
    });
    imagesByProject.set(img.project_id, list);
  }

  const skillFilter = publicOnlyRelations
    ? "WHERE s.publication_status = 'published' AND s.visibility = 'public'"
    : "";
  const { results: skillRelRows } = await db
    .prepare(
      `SELECT r.project_id, s.id, s.name, s.slug, sc.name AS category_name
       FROM project_skill_relations r
       INNER JOIN skills s ON s.id = r.skill_id
       LEFT JOIN skill_categories sc ON sc.id = s.category_id
       ${skillFilter}
       ORDER BY s.display_order ASC, s.name ASC`
    )
    .all<RelatedSkillSummary & { project_id: string }>();

  const skillsByProject = new Map<string, RelatedSkillSummary[]>();
  for (const rel of skillRelRows ?? []) {
    const list = skillsByProject.get(rel.project_id) ?? [];
    list.push({
      id: rel.id,
      name: rel.name,
      slug: rel.slug,
      category_name: rel.category_name ?? null,
    });
    skillsByProject.set(rel.project_id, list);
  }

  return rows.map((row) => {
    const images = imagesByProject.get(row.id) ?? [];
    const skills = skillsByProject.get(row.id) ?? [];
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      short_description: row.short_description,
      full_description: row.full_description,
      problem: row.problem,
      product_approach: row.product_approach,
      key_features: safeParseJson<string[]>(row.key_features_json, []),
      tech_stack: safeParseJson<string[]>(row.tech_stack_json, []),
      category_id: row.category_id,
      category: row.category_id ? catMap.get(row.category_id) ?? null : null,
      cover_media_id: row.cover_media_id,
      cover_url: mediaUrlForId(row.cover_media_id),
      images,
      skills,
      skill_ids: skills.map((s) => s.id),
      live_url: row.live_url,
      github_url: row.github_url,
      documentation_url: row.documentation_url,
      development_status: row.development_status,
      start_date: row.start_date,
      update_date: row.update_date,
      featured: Boolean(row.featured),
      display_order: row.display_order,
      publication_status: row.publication_status,
      seo_title: row.seo_title,
      seo_description: row.seo_description,
      social_media_id: row.social_media_id,
      social_image_url: mediaUrlForId(row.social_media_id),
      created_at: row.created_at,
      updated_at: row.updated_at,
      published_at: row.published_at,
      archived_at: row.archived_at,
    };
  });
}

export async function listProjects(
  db: D1Database,
  filters: {
    status?: PublicationStatus | "all";
    devStatus?: ProjectDevStatus;
    featured?: boolean;
    categorySlug?: string;
    search?: string;
    publicOnlyRelations?: boolean;
  } = {}
): Promise<ProjectRecord[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.status && filters.status !== "all") {
    conditions.push("p.publication_status = ?");
    params.push(filters.status);
  }
  if (filters.devStatus) {
    conditions.push("p.development_status = ?");
    params.push(filters.devStatus);
  }
  if (typeof filters.featured === "boolean") {
    conditions.push("p.featured = ?");
    params.push(filters.featured ? 1 : 0);
  }
  if (filters.categorySlug) {
    conditions.push(
      `EXISTS (
        SELECT 1 FROM project_categories pc
        WHERE pc.id = p.category_id AND pc.slug = ?
      )`
    );
    params.push(filters.categorySlug);
  }
  if (filters.search?.trim()) {
    const pattern = `%${filters.search.trim().toLowerCase()}%`;
    conditions.push(
      "(LOWER(p.name) LIKE ? OR LOWER(p.short_description) LIKE ? OR LOWER(p.tech_stack_json) LIKE ?)"
    );
    params.push(pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const sql = `SELECT p.* FROM projects p ${whereClause} ORDER BY p.display_order ASC, p.created_at DESC`;
  const stmt = db.prepare(sql);
  const { results } = await (params.length > 0 ? stmt.bind(...params) : stmt).all<ProjectRow>();
  return hydrateProjects(db, results ?? [], filters.publicOnlyRelations ?? false);
}

export async function getProjectById(db: D1Database, id: string): Promise<ProjectRecord | null> {
  const row = await db.prepare("SELECT * FROM projects WHERE id = ?").bind(id).first<ProjectRow>();
  if (!row) return null;
  const hydrated = await hydrateProjects(db, [row], false);
  return hydrated[0] ?? null;
}

export async function getPublishedProjectBySlug(
  db: D1Database,
  slug: string
): Promise<ProjectRecord | null> {
  const row = await db
    .prepare("SELECT * FROM projects WHERE slug = ? AND publication_status = 'published'")
    .bind(slug)
    .first<ProjectRow>();
  if (!row) return null;
  const hydrated = await hydrateProjects(db, [row], true);
  return hydrated[0] ?? null;
}

export async function createProject(
  db: D1Database,
  input: ProjectInput
): Promise<ProjectRecord> {
  const id = crypto.randomUUID();
  const slug = await ensureUniqueSlug(db, "projects", input.slug ?? input.name);
  const ts = nowIso();
  const publishedAt = input.publication_status === "published" ? ts : null;
  const archivedAt = input.publication_status === "archived" ? ts : null;

  await db
    .prepare(
      `INSERT INTO projects (
        id, name, slug, short_description, full_description,
        problem, product_approach, key_features_json, tech_stack_json,
        category_id, cover_media_id, live_url, github_url, documentation_url,
        development_status, start_date, update_date,
        featured, display_order, publication_status,
        seo_title, seo_description, social_media_id,
        created_at, updated_at, published_at, archived_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      input.name,
      slug,
      input.short_description,
      input.full_description,
      input.problem,
      input.product_approach,
      JSON.stringify(input.key_features),
      JSON.stringify(input.tech_stack),
      input.category_id ?? null,
      input.cover_media_id ?? null,
      input.live_url,
      input.github_url,
      input.documentation_url,
      input.development_status,
      input.start_date ?? null,
      input.update_date ?? null,
      input.featured ? 1 : 0,
      input.display_order,
      input.publication_status,
      input.seo_title,
      input.seo_description,
      input.social_media_id ?? null,
      ts,
      ts,
      publishedAt,
      archivedAt
    )
    .run();

  for (let i = 0; i < input.images.length; i++) {
    const img = input.images[i];
    await db
      .prepare(
        `INSERT INTO project_images (id, project_id, media_id, caption, alt_text, is_primary, display_order, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        crypto.randomUUID(),
        id,
        img.media_id,
        img.caption,
        img.alt_text,
        img.is_primary ? 1 : 0,
        img.display_order ?? i,
        ts
      )
      .run();
  }

  for (const skillId of input.skill_ids) {
    await db
      .prepare(
        "INSERT OR IGNORE INTO project_skill_relations (project_id, skill_id) VALUES (?, ?)"
      )
      .bind(id, skillId)
      .run();
  }

  return (await getProjectById(db, id))!;
}

export async function updateProject(
  db: D1Database,
  id: string,
  input: ProjectInput
): Promise<ProjectRecord | null> {
  const existing = await db
    .prepare("SELECT id, published_at, archived_at FROM projects WHERE id = ?")
    .bind(id)
    .first<{ id: string; published_at: string | null; archived_at: string | null }>();
  if (!existing) return null;

  const slug = await ensureUniqueSlug(db, "projects", input.slug ?? input.name, id);
  const ts = nowIso();
  const publishedAt =
    input.publication_status === "published" ? existing.published_at ?? ts : existing.published_at;
  const archivedAt =
    input.publication_status === "archived" ? existing.archived_at ?? ts : null;

  await db
    .prepare(
      `UPDATE projects SET
        name = ?, slug = ?, short_description = ?, full_description = ?,
        problem = ?, product_approach = ?, key_features_json = ?, tech_stack_json = ?,
        category_id = ?, cover_media_id = ?, live_url = ?, github_url = ?, documentation_url = ?,
        development_status = ?, start_date = ?, update_date = ?,
        featured = ?, display_order = ?, publication_status = ?,
        seo_title = ?, seo_description = ?, social_media_id = ?,
        updated_at = ?, published_at = ?, archived_at = ?
       WHERE id = ?`
    )
    .bind(
      input.name,
      slug,
      input.short_description,
      input.full_description,
      input.problem,
      input.product_approach,
      JSON.stringify(input.key_features),
      JSON.stringify(input.tech_stack),
      input.category_id ?? null,
      input.cover_media_id ?? null,
      input.live_url,
      input.github_url,
      input.documentation_url,
      input.development_status,
      input.start_date ?? null,
      input.update_date ?? null,
      input.featured ? 1 : 0,
      input.display_order,
      input.publication_status,
      input.seo_title,
      input.seo_description,
      input.social_media_id ?? null,
      ts,
      publishedAt,
      archivedAt,
      id
    )
    .run();

  await db.prepare("DELETE FROM project_images WHERE project_id = ?").bind(id).run();
  for (let i = 0; i < input.images.length; i++) {
    const img = input.images[i];
    await db
      .prepare(
        `INSERT INTO project_images (id, project_id, media_id, caption, alt_text, is_primary, display_order, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        crypto.randomUUID(),
        id,
        img.media_id,
        img.caption,
        img.alt_text,
        img.is_primary ? 1 : 0,
        img.display_order ?? i,
        ts
      )
      .run();
  }

  await db.prepare("DELETE FROM project_skill_relations WHERE project_id = ?").bind(id).run();
  for (const skillId of input.skill_ids) {
    await db
      .prepare(
        "INSERT OR IGNORE INTO project_skill_relations (project_id, skill_id) VALUES (?, ?)"
      )
      .bind(id, skillId)
      .run();
  }

  return getProjectById(db, id);
}

export async function duplicateProject(
  db: D1Database,
  id: string
): Promise<ProjectRecord | null> {
  const existing = await getProjectById(db, id);
  if (!existing) return null;

  return createProject(db, {
    name: `${existing.name} (Copy)`,
    slug: `${existing.slug}-copy`,
    short_description: existing.short_description,
    full_description: existing.full_description,
    problem: existing.problem,
    product_approach: existing.product_approach,
    key_features: existing.key_features,
    tech_stack: existing.tech_stack,
    category_id: existing.category_id,
    cover_media_id: existing.cover_media_id,
    images: existing.images.map((img) => ({
      media_id: img.media_id,
      caption: img.caption,
      alt_text: img.alt_text,
      is_primary: img.is_primary,
      display_order: img.display_order,
    })),
    skill_ids: existing.skill_ids,
    live_url: existing.live_url,
    github_url: existing.github_url,
    documentation_url: existing.documentation_url,
    development_status: existing.development_status,
    start_date: existing.start_date,
    update_date: existing.update_date,
    featured: false,
    display_order: existing.display_order + 1,
    publication_status: "draft",
    seo_title: existing.seo_title,
    seo_description: existing.seo_description,
    social_media_id: existing.social_media_id,
  });
}

// ---------- Skills ----------

interface SkillRow {
  id: string;
  name: string;
  slug: string;
  category_id: string | null;
  description: string;
  supporting_evidence: string;
  related_experience: string;
  proficiency_label: string;
  visibility: "public" | "hidden";
  featured: number;
  display_order: number;
  publication_status: PublicationStatus;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  archived_at: string | null;
}

async function hydrateSkills(
  db: D1Database,
  rows: SkillRow[],
  publicOnlyRelations = false
): Promise<SkillRecord[]> {
  if (rows.length === 0) return [];

  const categories = await listCategories(db, "skill_categories");
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const projFilter = publicOnlyRelations ? "WHERE p.publication_status = 'published'" : "";
  const { results: projRelRows } = await db
    .prepare(
      `SELECT r.skill_id, p.id, p.name, p.slug, p.development_status, p.publication_status
       FROM project_skill_relations r
       INNER JOIN projects p ON p.id = r.project_id
       ${projFilter}
       ORDER BY p.display_order ASC, p.name ASC`
    )
    .all<RelatedProjectSummary & { skill_id: string }>();

  const projectsBySkill = new Map<string, RelatedProjectSummary[]>();
  for (const rel of projRelRows ?? []) {
    const list = projectsBySkill.get(rel.skill_id) ?? [];
    list.push({
      id: rel.id,
      name: rel.name,
      slug: rel.slug,
      development_status: rel.development_status,
      publication_status: rel.publication_status,
    });
    projectsBySkill.set(rel.skill_id, list);
  }

  return rows.map((row) => {
    const relatedProjects = projectsBySkill.get(row.id) ?? [];
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      category_id: row.category_id,
      category: row.category_id ? catMap.get(row.category_id) ?? null : null,
      description: row.description,
      supporting_evidence: row.supporting_evidence,
      related_experience: row.related_experience,
      proficiency_label: row.proficiency_label,
      related_projects: relatedProjects,
      project_ids: relatedProjects.map((p) => p.id),
      visibility: row.visibility,
      featured: Boolean(row.featured),
      display_order: row.display_order,
      publication_status: row.publication_status,
      created_at: row.created_at,
      updated_at: row.updated_at,
      published_at: row.published_at,
      archived_at: row.archived_at,
    };
  });
}

export async function listSkills(
  db: D1Database,
  filters: {
    status?: PublicationStatus | "all";
    visibility?: "public" | "hidden" | "all";
    featured?: boolean;
    categorySlug?: string;
    search?: string;
    publicOnlyRelations?: boolean;
  } = {}
): Promise<SkillRecord[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.status && filters.status !== "all") {
    conditions.push("s.publication_status = ?");
    params.push(filters.status);
  }
  if (filters.visibility && filters.visibility !== "all") {
    conditions.push("s.visibility = ?");
    params.push(filters.visibility);
  }
  if (typeof filters.featured === "boolean") {
    conditions.push("s.featured = ?");
    params.push(filters.featured ? 1 : 0);
  }
  if (filters.categorySlug) {
    conditions.push(
      `EXISTS (
        SELECT 1 FROM skill_categories sc
        WHERE sc.id = s.category_id AND sc.slug = ?
      )`
    );
    params.push(filters.categorySlug);
  }
  if (filters.search?.trim()) {
    const pattern = `%${filters.search.trim().toLowerCase()}%`;
    conditions.push(
      "(LOWER(s.name) LIKE ? OR LOWER(s.description) LIKE ? OR LOWER(s.supporting_evidence) LIKE ?)"
    );
    params.push(pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const sql = `SELECT s.* FROM skills s ${whereClause} ORDER BY s.display_order ASC, s.name ASC`;
  const stmt = db.prepare(sql);
  const { results } = await (params.length > 0 ? stmt.bind(...params) : stmt).all<SkillRow>();
  return hydrateSkills(db, results ?? [], filters.publicOnlyRelations ?? false);
}

export async function getSkillById(db: D1Database, id: string): Promise<SkillRecord | null> {
  const row = await db.prepare("SELECT * FROM skills WHERE id = ?").bind(id).first<SkillRow>();
  if (!row) return null;
  const hydrated = await hydrateSkills(db, [row], false);
  return hydrated[0] ?? null;
}

export async function createSkill(db: D1Database, input: SkillInput): Promise<SkillRecord> {
  const id = crypto.randomUUID();
  const slug = await ensureUniqueSlug(db, "skills", input.slug ?? input.name);
  const ts = nowIso();
  const publishedAt = input.publication_status === "published" ? ts : null;
  const archivedAt = input.publication_status === "archived" ? ts : null;

  await db
    .prepare(
      `INSERT INTO skills (
        id, name, slug, category_id, description, supporting_evidence,
        related_experience, proficiency_label, visibility, featured,
        display_order, publication_status, created_at, updated_at, published_at, archived_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      input.name,
      slug,
      input.category_id ?? null,
      input.description,
      input.supporting_evidence,
      input.related_experience,
      input.proficiency_label,
      input.visibility,
      input.featured ? 1 : 0,
      input.display_order,
      input.publication_status,
      ts,
      ts,
      publishedAt,
      archivedAt
    )
    .run();

  for (const projectId of input.project_ids) {
    await db
      .prepare(
        "INSERT OR IGNORE INTO project_skill_relations (project_id, skill_id) VALUES (?, ?)"
      )
      .bind(projectId, id)
      .run();
  }

  return (await getSkillById(db, id))!;
}

export async function updateSkill(
  db: D1Database,
  id: string,
  input: SkillInput
): Promise<SkillRecord | null> {
  const existing = await db
    .prepare("SELECT id, published_at, archived_at FROM skills WHERE id = ?")
    .bind(id)
    .first<{ id: string; published_at: string | null; archived_at: string | null }>();
  if (!existing) return null;

  const slug = await ensureUniqueSlug(db, "skills", input.slug ?? input.name, id);
  const ts = nowIso();
  const publishedAt =
    input.publication_status === "published" ? existing.published_at ?? ts : existing.published_at;
  const archivedAt =
    input.publication_status === "archived" ? existing.archived_at ?? ts : null;

  await db
    .prepare(
      `UPDATE skills SET
        name = ?, slug = ?, category_id = ?, description = ?, supporting_evidence = ?,
        related_experience = ?, proficiency_label = ?, visibility = ?, featured = ?,
        display_order = ?, publication_status = ?, updated_at = ?, published_at = ?, archived_at = ?
       WHERE id = ?`
    )
    .bind(
      input.name,
      slug,
      input.category_id ?? null,
      input.description,
      input.supporting_evidence,
      input.related_experience,
      input.proficiency_label,
      input.visibility,
      input.featured ? 1 : 0,
      input.display_order,
      input.publication_status,
      ts,
      publishedAt,
      archivedAt,
      id
    )
    .run();

  await db.prepare("DELETE FROM project_skill_relations WHERE skill_id = ?").bind(id).run();
  for (const projectId of input.project_ids) {
    await db
      .prepare(
        "INSERT OR IGNORE INTO project_skill_relations (project_id, skill_id) VALUES (?, ?)"
      )
      .bind(projectId, id)
      .run();
  }

  return getSkillById(db, id);
}

export async function duplicateSkill(db: D1Database, id: string): Promise<SkillRecord | null> {
  const existing = await getSkillById(db, id);
  if (!existing) return null;

  return createSkill(db, {
    name: `${existing.name} (Copy)`,
    slug: `${existing.slug}-copy`,
    category_id: existing.category_id,
    description: existing.description,
    supporting_evidence: existing.supporting_evidence,
    related_experience: existing.related_experience,
    proficiency_label: existing.proficiency_label,
    project_ids: existing.project_ids,
    visibility: existing.visibility,
    featured: false,
    display_order: existing.display_order + 1,
    publication_status: "draft",
  });
}

// ---------- Shared Lifecycle & Reorder Helpers ----------

export async function setPublicationStatus(
  db: D1Database,
  table: "books" | "projects" | "skills",
  id: string,
  status: PublicationStatus
): Promise<boolean> {
  const ts = nowIso();
  const result = await db
    .prepare(
      `UPDATE ${table}
       SET publication_status = ?,
           updated_at = ?,
           published_at = CASE WHEN ? = 'published' AND published_at IS NULL THEN ? ELSE published_at END,
           archived_at = CASE WHEN ? = 'archived' THEN ? ELSE NULL END
       WHERE id = ?`
    )
    .bind(status, ts, status, ts, status, ts, id)
    .run();
  return (result.meta?.changes ?? 0) > 0;
}

export async function reorderEntities(
  db: D1Database,
  table: "books" | "projects" | "skills" | "professional_profiles",
  items: { id: string; display_order: number }[]
): Promise<void> {
  const ts = nowIso();
  for (const item of items) {
    await db
      .prepare(`UPDATE ${table} SET display_order = ?, updated_at = ? WHERE id = ?`)
      .bind(item.display_order, ts, item.id)
      .run();
  }
}

export async function deleteEntityById(
  db: D1Database,
  table: "books" | "projects" | "skills" | "professional_profiles",
  id: string
): Promise<boolean> {
  const result = await db.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run();
  return (result.meta?.changes ?? 0) > 0;
}

// ---------- Professional Profiles ----------

interface ProfileRow {
  id: string;
  section_key: string;
  title: string;
  content: string;
  metadata_json: string;
  is_placeholder: number;
  visibility: "public" | "hidden";
  display_order: number;
  publication_status: PublicationStatus;
  created_at: string;
  updated_at: string;
}

function mapProfileRow(row: ProfileRow): ProfessionalProfileRecord {
  return {
    id: row.id,
    section_key: row.section_key,
    title: row.title,
    content: row.content,
    metadata: safeParseJson<Record<string, unknown>>(row.metadata_json, {}),
    is_placeholder: Boolean(row.is_placeholder),
    visibility: row.visibility,
    display_order: row.display_order,
    publication_status: row.publication_status,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function listProfessionalProfiles(
  db: D1Database,
  publicOnly = false
): Promise<ProfessionalProfileRecord[]> {
  const sql = publicOnly
    ? `SELECT * FROM professional_profiles
       WHERE publication_status = 'published' AND visibility = 'public' AND is_placeholder = 0
       ORDER BY display_order ASC, created_at ASC`
    : `SELECT * FROM professional_profiles ORDER BY display_order ASC, created_at ASC`;

  const { results } = await db.prepare(sql).all<ProfileRow>();
  return (results ?? []).map(mapProfileRow);
}

export async function createProfessionalProfile(
  db: D1Database,
  input: ProfessionalProfileInput
): Promise<ProfessionalProfileRecord> {
  const id = crypto.randomUUID();
  const ts = nowIso();
  await db
    .prepare(
      `INSERT INTO professional_profiles (
        id, section_key, title, content, metadata_json, is_placeholder,
        visibility, display_order, publication_status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      input.section_key,
      input.title,
      input.content,
      JSON.stringify(input.metadata),
      input.is_placeholder ? 1 : 0,
      input.visibility,
      input.display_order,
      input.publication_status,
      ts,
      ts
    )
    .run();

  const row = await db
    .prepare("SELECT * FROM professional_profiles WHERE id = ?")
    .bind(id)
    .first<ProfileRow>();
  return mapProfileRow(row!);
}

export async function updateProfessionalProfile(
  db: D1Database,
  id: string,
  input: ProfessionalProfileInput
): Promise<ProfessionalProfileRecord | null> {
  const ts = nowIso();
  const res = await db
    .prepare(
      `UPDATE professional_profiles SET
        section_key = ?, title = ?, content = ?, metadata_json = ?,
        is_placeholder = ?, visibility = ?, display_order = ?,
        publication_status = ?, updated_at = ?
       WHERE id = ?`
    )
    .bind(
      input.section_key,
      input.title,
      input.content,
      JSON.stringify(input.metadata),
      input.is_placeholder ? 1 : 0,
      input.visibility,
      input.display_order,
      input.publication_status,
      ts,
      id
    )
    .run();

  if ((res.meta?.changes ?? 0) === 0) return null;
  const row = await db
    .prepare("SELECT * FROM professional_profiles WHERE id = ?")
    .bind(id)
    .first<ProfileRow>();
  return row ? mapProfileRow(row) : null;
}

// ---------- Site Settings ----------

export async function getPublicSettingsMap(
  db: D1Database
): Promise<Record<string, string>> {
  const { results } = await db
    .prepare("SELECT key, value FROM site_settings WHERE is_public = 1")
    .all<{ key: string; value: string }>();

  const out: Record<string, string> = {};
  for (const row of results ?? []) {
    out[row.key] = row.value;
  }
  return out;
}

export async function listAllSettings(db: D1Database): Promise<SiteSettingRecord[]> {
  const { results } = await db
    .prepare("SELECT * FROM site_settings ORDER BY is_public DESC, key ASC")
    .all<{
      key: string;
      value: string;
      value_type: "string" | "json" | "boolean";
      description: string;
      is_public: number;
      updated_at: string;
      updated_by: string;
    }>();

  return (results ?? []).map((row) => ({
    key: row.key,
    value: row.value,
    value_type: row.value_type,
    description: row.description,
    is_public: Boolean(row.is_public),
    updated_at: row.updated_at,
    updated_by: row.updated_by,
  }));
}

export async function upsertSettings(
  db: D1Database,
  settings: {
    key: string;
    value: string;
    value_type?: "string" | "json" | "boolean";
    description?: string;
    is_public?: boolean;
  }[],
  updatedBy: string
): Promise<SiteSettingRecord[]> {
  const ts = nowIso();
  for (const item of settings) {
    const existing = await db
      .prepare("SELECT value_type, description, is_public FROM site_settings WHERE key = ?")
      .bind(item.key)
      .first<{ value_type: string; description: string; is_public: number }>();

    if (existing) {
      await db
        .prepare(
          `UPDATE site_settings
           SET value = ?, value_type = ?, description = ?, is_public = ?, updated_at = ?, updated_by = ?
           WHERE key = ?`
        )
        .bind(
          item.value,
          item.value_type ?? existing.value_type,
          item.description ?? existing.description,
          typeof item.is_public === "boolean" ? (item.is_public ? 1 : 0) : existing.is_public,
          ts,
          updatedBy,
          item.key
        )
        .run();
    } else {
      await db
        .prepare(
          `INSERT INTO site_settings (key, value, value_type, description, is_public, updated_at, updated_by)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          item.key,
          item.value,
          item.value_type ?? "string",
          item.description ?? "",
          item.is_public ? 1 : 0,
          ts,
          updatedBy
        )
        .run();
    }
  }
  return listAllSettings(db);
}

// ---------- Contact Submissions & Project Feedback (Admin Read/Manage) ----------

export async function listContactSubmissions(
  db: D1Database,
  status?: string
): Promise<ContactSubmissionRecord[]> {
  const sql =
    status && status !== "all"
      ? `SELECT id, name, email, organization, category, subject, message, source_attribution,
                status, email_delivery_status, email_provider_id, email_error, created_at, updated_at
         FROM contact_submissions WHERE status = ? ORDER BY created_at DESC`
      : `SELECT id, name, email, organization, category, subject, message, source_attribution,
                status, email_delivery_status, email_provider_id, email_error, created_at, updated_at
         FROM contact_submissions ORDER BY created_at DESC`;

  const stmt = db.prepare(sql);
  const { results } = await (status && status !== "all" ? stmt.bind(status) : stmt).all<{
    id: string;
    name: string;
    email: string;
    organization: string;
    category: ContactCategory;
    subject: string;
    message: string;
    source_attribution: string;
    status: "new" | "read" | "replied" | "archived";
    email_delivery_status: "pending" | "sent" | "failed" | "skipped";
    email_provider_id: string;
    email_error: string;
    created_at: string;
    updated_at: string;
  }>();

  return results ?? [];
}

export async function updateContactSubmissionStatus(
  db: D1Database,
  id: string,
  status: "new" | "read" | "replied" | "archived"
): Promise<boolean> {
  const res = await db
    .prepare("UPDATE contact_submissions SET status = ?, updated_at = ? WHERE id = ?")
    .bind(status, nowIso(), id)
    .run();
  return (res.meta?.changes ?? 0) > 0;
}

export async function listProjectFeedback(
  db: D1Database,
  status?: string
): Promise<ProjectFeedbackRecord[]> {
  const sql =
    status && status !== "all"
      ? `SELECT f.id, f.project_id, p.name AS project_name, f.contact_submission_id,
                f.author_name, f.author_email, f.feedback_type, f.message, f.status,
                f.created_at, f.updated_at
         FROM project_feedback f
         LEFT JOIN projects p ON p.id = f.project_id
         WHERE f.status = ?
         ORDER BY f.created_at DESC`
      : `SELECT f.id, f.project_id, p.name AS project_name, f.contact_submission_id,
                f.author_name, f.author_email, f.feedback_type, f.message, f.status,
                f.created_at, f.updated_at
         FROM project_feedback f
         LEFT JOIN projects p ON p.id = f.project_id
         ORDER BY f.created_at DESC`;

  const stmt = db.prepare(sql);
  const { results } = await (status && status !== "all" ? stmt.bind(status) : stmt).all<
    ProjectFeedbackRecord
  >();
  return results ?? [];
}

export async function updateProjectFeedbackStatus(
  db: D1Database,
  id: string,
  status: "new" | "reviewed" | "archived"
): Promise<boolean> {
  const res = await db
    .prepare("UPDATE project_feedback SET status = ?, updated_at = ? WHERE id = ?")
    .bind(status, nowIso(), id)
    .run();
  return (res.meta?.changes ?? 0) > 0;
}

// ---------- Dashboard & Sitemap Helpers ----------

export async function getAdminDashboardCounts(db: D1Database) {
  const countTable = async (table: "books" | "projects" | "skills") => {
    const { results } = await db
      .prepare(
        `SELECT publication_status, COUNT(*) AS count FROM ${table} GROUP BY publication_status`
      )
      .all<{ publication_status: PublicationStatus; count: number }>();
    const summary = { draft: 0, published: 0, archived: 0, total: 0 };
    for (const row of results ?? []) {
      summary[row.publication_status] = Number(row.count);
      summary.total += Number(row.count);
    }
    return summary;
  };

  const [books, projects, skills, messagesRow, mediaRow] = await Promise.all([
    countTable("books"),
    countTable("projects"),
    countTable("skills"),
    db
      .prepare(
        `SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS unread
         FROM contact_submissions`
      )
      .first<{ total: number; unread: number | null }>(),
    db
      .prepare("SELECT COUNT(*) AS total FROM media_assets WHERE is_archived = 0")
      .first<{ total: number }>(),
  ]);

  return {
    books,
    projects,
    skills,
    messages: {
      total: Number(messagesRow?.total ?? 0),
      unread: Number(messagesRow?.unread ?? 0),
    },
    media: {
      active: Number(mediaRow?.total ?? 0),
    },
  };
}

export async function getPublishedSitemapEntries(db: D1Database): Promise<{
  books: { slug: string; updated_at: string }[];
  projects: { slug: string; updated_at: string }[];
}> {
  const [booksRes, projectsRes] = await Promise.all([
    db
      .prepare(
        "SELECT slug, updated_at FROM books WHERE publication_status = 'published' ORDER BY display_order ASC"
      )
      .all<{ slug: string; updated_at: string }>(),
    db
      .prepare(
        "SELECT slug, updated_at FROM projects WHERE publication_status = 'published' ORDER BY display_order ASC"
      )
      .all<{ slug: string; updated_at: string }>(),
  ]);

  return {
    books: booksRes.results ?? [],
    projects: projectsRes.results ?? [],
  };
}
