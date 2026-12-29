import { describe, expect, it } from "vitest";
import { createApp } from "@worker/index";
import { createTestEnv } from "./helpers/testEnv";

// Minimal valid 1x1 PNG binary payload (real PNG magic bytes + header)
const VALID_PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
  0xde,
]);

// Minimal JPEG magic bytes
const VALID_JPEG_BYTES = new Uint8Array([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46,
  0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0x00, 0x48,
]);

describe("Phase 2: D1 Schema, Migrations, R2 Media & APIs", () => {
  const app = createApp();

  it("creates all 14 required D1 tables and hides default placeholders/private settings publicly", async () => {
    const { env, sqlite } = createTestEnv();

    const tables = sqlite
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
      .all() as { name: string }[];
    const tableNames = new Set(tables.map((t) => t.name));

    const requiredTables = [
      "books",
      "book_categories",
      "book_category_relations",
      "projects",
      "project_categories",
      "project_images",
      "skills",
      "skill_categories",
      "project_skill_relations",
      "professional_profiles",
      "contact_submissions",
      "project_feedback",
      "site_settings",
      "media_assets",
    ];
    for (const name of requiredTables) {
      expect(tableNames.has(name)).toBe(true);
    }

    const overviewRes = await app.request("/api/public/overview", {}, env);
    expect(overviewRes.status).toBe(200);
    const overview = (await overviewRes.json()) as {
      settings: Record<string, string>;
      profiles: unknown[];
      counts: { books: number; projects: number; skills: number };
    };

    expect(overview.settings.site_name).toBe("BUILT BY BADRDEEN");
    expect(overview.settings.contact_recipient_email).toBeUndefined();
    expect(overview.settings.contact_sender_email).toBeUndefined();
    expect(overview.profiles).toHaveLength(0);
    expect(overview.counts).toEqual({ books: 0, projects: 0, skills: 0 });
  });

  it("enforces fail-closed admin authentication in production and allowlist checks in dev", async () => {
    const prod = createTestEnv({
      ENVIRONMENT: "production",
      DEV_BYPASS_ACCESS_EMAIL: "owner@builtbybadrdeen.com",
    });
    const prodRes = await app.request("/api/admin/me", {}, prod.env);
    expect(prodRes.status).toBe(401);

    const wrongDev = createTestEnv({
      ENVIRONMENT: "development",
      ADMIN_ALLOWED_EMAILS: "owner@builtbybadrdeen.com",
      DEV_BYPASS_ACCESS_EMAIL: "intruder@example.com",
    });
    const wrongDevRes = await app.request("/api/admin/me", {}, wrongDev.env);
    expect(wrongDevRes.status).toBe(403);

    const okDev = createTestEnv();
    const okRes = await app.request("/api/admin/me", {}, okDev.env);
    expect(okRes.status).toBe(200);
    const data = (await okRes.json()) as { identity: { email: string } };
    expect(data.identity.email).toBe("owner@builtbybadrdeen.com");
  });

  it("validates R2 media uploads via magic bytes, supports replace/archive/delete, and serves publicly", async () => {
    const { env, r2Objects } = createTestEnv();

    // 1. Reject spoofed SVG disguised as PNG
    const spoofForm = new FormData();
    spoofForm.append(
      "file",
      new File(['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'], "evil.png", {
        type: "image/png",
      })
    );
    const spoofRes = await app.request(
      "/api/admin/media/upload",
      { method: "POST", body: spoofForm },
      env
    );
    expect(spoofRes.status).toBe(400);

    // 2. Reject extension mismatch (PNG bytes named .jpg)
    const mismatchForm = new FormData();
    mismatchForm.append(
      "file",
      new File([VALID_PNG_BYTES], "cover.jpg", { type: "image/jpeg" })
    );
    const mismatchRes = await app.request(
      "/api/admin/media/upload",
      { method: "POST", body: mismatchForm },
      env
    );
    expect(mismatchRes.status).toBe(400);

    // 3. Accept valid PNG
    const validForm = new FormData();
    validForm.append("file", new File([VALID_PNG_BYTES], "book-cover.png", { type: "image/png" }));
    validForm.append("entity_type", "book");
    validForm.append("alt_text", "Book cover art");
    const uploadRes = await app.request(
      "/api/admin/media/upload",
      { method: "POST", body: validForm },
      env
    );
    expect(uploadRes.status).toBe(201);
    const uploaded = (await uploadRes.json()) as {
      item: { id: string; url: string; object_key: string; mime_type: string; uploaded_by: string };
    };
    expect(uploaded.item.mime_type).toBe("image/png");
    expect(uploaded.item.uploaded_by).toBe("owner@builtbybadrdeen.com");
    expect(r2Objects.has(uploaded.item.object_key)).toBe(true);

    // 4. Public delivery works with safe headers
    const getMediaRes = await app.request(uploaded.item.url, {}, env);
    expect(getMediaRes.status).toBe(200);
    expect(getMediaRes.headers.get("content-type")).toBe("image/png");
    expect(getMediaRes.headers.get("x-content-type-options")).toBe("nosniff");

    // 5. Replace media asset cleanly removes previous R2 object
    const oldKey = uploaded.item.object_key;
    const replaceForm = new FormData();
    replaceForm.append("file", new File([VALID_JPEG_BYTES], "cover-v2.jpg", { type: "image/jpeg" }));
    const replaceRes = await app.request(
      `/api/admin/media/${uploaded.item.id}/replace`,
      { method: "PUT", body: replaceForm },
      env
    );
    expect(replaceRes.status).toBe(200);
    const replaced = (await replaceRes.json()) as {
      item: { object_key: string; mime_type: string };
    };
    expect(replaced.item.mime_type).toBe("image/jpeg");
    expect(r2Objects.has(oldKey)).toBe(false);
    expect(r2Objects.has(replaced.item.object_key)).toBe(true);

    // 6. Archive hides media from public delivery
    const archiveRes = await app.request(
      `/api/admin/media/${uploaded.item.id}/archive`,
      { method: "POST" },
      env
    );
    expect(archiveRes.status).toBe(200);
    const hiddenRes = await app.request(uploaded.item.url, {}, env);
    expect(hiddenRes.status).toBe(404);

    // 7. Permanent delete requires ?confirm=true
    const unconfirmedDel = await app.request(
      `/api/admin/media/${uploaded.item.id}`,
      { method: "DELETE" },
      env
    );
    expect(unconfirmedDel.status).toBe(400);

    const confirmedDel = await app.request(
      `/api/admin/media/${uploaded.item.id}?confirm=true`,
      { method: "DELETE" },
      env
    );
    expect(confirmedDel.status).toBe(200);
    expect(r2Objects.size).toBe(0);
  });

  it("enforces book draft/published/archived isolation, duplicate, reorder, sitemap, and URL safety", async () => {
    const { env } = createTestEnv();

    // Reject javascript: URL
    const badUrlRes = await app.request(
      "/api/admin/books",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Unsafe Book",
          amazon_url: "javascript:alert(1)",
        }),
      },
      env
    );
    expect(badUrlRes.status).toBe(400);

    // Create category
    const catRes = await app.request(
      "/api/admin/book-categories",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Educational", description: "Learning titles" }),
      },
      env
    );
    expect(catRes.status).toBe(201);
    const { item: cat } = (await catRes.json()) as { item: { id: string; slug: string } };

    // Create draft book
    const createRes = await app.request(
      "/api/admin/books",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Test Learning Workbook",
          subtitle: "Draft edition",
          short_description: "A test workbook for Phase 2 validation.",
          category_ids: [cat.id],
          learning_objectives: ["Critical thinking"],
          activity_highlights: ["Hands-on exercises"],
          featured: true,
          publication_status: "draft",
        }),
      },
      env
    );
    expect(createRes.status).toBe(201);
    const { item: book } = (await createRes.json()) as {
      item: { id: string; slug: string; publication_status: string };
    };
    expect(book.publication_status).toBe("draft");

    // Draft MUST NOT appear publicly or in sitemap
    const publicBefore = (await (await app.request("/api/public/books", {}, env)).json()) as {
      items: unknown[];
    };
    expect(publicBefore.items).toHaveLength(0);
    const slugBefore = await app.request(`/api/public/books/${book.slug}`, {}, env);
    expect(slugBefore.status).toBe(404);
    const sitemapBefore = await (await app.request("/sitemap.xml", {}, env)).text();
    expect(sitemapBefore).not.toContain(book.slug);

    // Publish -> appears publicly and in sitemap
    const pubRes = await app.request(`/api/admin/books/${book.id}/publish`, { method: "POST" }, env);
    expect(pubRes.status).toBe(200);

    const publicAfter = (await (
      await app.request(`/api/public/books?category=${cat.slug}`, {}, env)
    ).json()) as { items: { id: string }[] };
    expect(publicAfter.items).toHaveLength(1);
    expect(publicAfter.items[0].id).toBe(book.id);

    const sitemapAfter = await (await app.request("/sitemap.xml", {}, env)).text();
    expect(sitemapAfter).toContain(`/library/${book.slug}`);

    // Duplicate creates a draft copy with unique slug
    const dupRes = await app.request(
      `/api/admin/books/${book.id}/duplicate`,
      { method: "POST" },
      env
    );
    expect(dupRes.status).toBe(201);
    const { item: dup } = (await dupRes.json()) as {
      item: { id: string; slug: string; publication_status: string };
    };
    expect(dup.publication_status).toBe("draft");
    expect(dup.slug).not.toBe(book.slug);

    // Reorder works
    const reorderRes = await app.request(
      "/api/admin/books/reorder",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [
            { id: dup.id, display_order: 0 },
            { id: book.id, display_order: 1 },
          ],
        }),
      },
      env
    );
    expect(reorderRes.status).toBe(200);

    // Archive hides book from public again
    const archRes = await app.request(`/api/admin/books/${book.id}/archive`, { method: "POST" }, env);
    expect(archRes.status).toBe(200);
    const publicArchived = (await (await app.request("/api/public/books", {}, env)).json()) as {
      items: unknown[];
    };
    expect(publicArchived.items).toHaveLength(0);

    // Delete requires confirmation
    expect(
      (await app.request(`/api/admin/books/${book.id}`, { method: "DELETE" }, env)).status
    ).toBe(400);
    expect(
      (await app.request(`/api/admin/books/${book.id}?confirm=true`, { method: "DELETE" }, env))
        .status
    ).toBe(200);
  });

  it("links projects and skills while isolating draft projects and hidden skills on public endpoints", async () => {
    const { env } = createTestEnv();

    // Create published skill + hidden skill
    const skillPubRes = await app.request(
      "/api/admin/skills",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "TypeScript Architecture",
          description: "Full-stack strict TypeScript systems.",
          supporting_evidence: "Used across Cloudflare Workers and React apps.",
          visibility: "public",
          featured: true,
          publication_status: "published",
        }),
      },
      env
    );
    const { item: pubSkill } = (await skillPubRes.json()) as { item: { id: string } };

    const skillHiddenRes = await app.request(
      "/api/admin/skills",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Internal Draft Skill",
          visibility: "hidden",
          publication_status: "published",
        }),
      },
      env
    );
    const { item: hiddenSkill } = (await skillHiddenRes.json()) as { item: { id: string } };

    // Create a published prototype project and a draft concept project, both linked to skills
    const pubProjRes = await app.request(
      "/api/admin/projects",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Edge Analytics Prototype",
          short_description: "Privacy-first edge telemetry prototype.",
          development_status: "prototype",
          tech_stack: ["Cloudflare Workers", "D1", "TypeScript"],
          skill_ids: [pubSkill.id, hiddenSkill.id],
          featured: true,
          publication_status: "published",
        }),
      },
      env
    );
    expect(pubProjRes.status).toBe(201);
    const { item: pubProj } = (await pubProjRes.json()) as {
      item: { id: string; slug: string; development_status: string };
    };
    expect(pubProj.development_status).toBe("prototype");

    await app.request(
      "/api/admin/projects",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Secret Unreleased Concept",
          development_status: "concept",
          skill_ids: [pubSkill.id],
          publication_status: "draft",
        }),
      },
      env
    );

    // Public project detail MUST NOT leak the hidden skill
    const projDetailRes = await app.request(`/api/public/projects/${pubProj.slug}`, {}, env);
    expect(projDetailRes.status).toBe(200);
    const projDetail = (await projDetailRes.json()) as {
      item: { skills: { id: string }[]; development_status: string };
    };
    expect(projDetail.item.development_status).toBe("prototype");
    expect(projDetail.item.skills.map((s) => s.id)).toEqual([pubSkill.id]);

    // Public expertise MUST NOT leak hidden skill OR draft related project
    const expertiseRes = await app.request("/api/public/expertise", {}, env);
    expect(expertiseRes.status).toBe(200);
    const expertise = (await expertiseRes.json()) as {
      skills: { id: string; related_projects: { id: string }[] }[];
    };
    expect(expertise.skills.map((s) => s.id)).toEqual([pubSkill.id]);
    expect(expertise.skills[0].related_projects.map((p) => p.id)).toEqual([pubProj.id]);

    // Admin settings update preserves private/public isolation
    const putSettingsRes = await app.request(
      "/api/admin/settings",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: [
            { key: "contact_recipient_email", value: "private-inbox@builtbybadrdeen.com" },
          ],
        }),
      },
      env
    );
    expect(putSettingsRes.status).toBe(200);

    const overviewAfter = (await (await app.request("/api/public/overview", {}, env)).json()) as {
      settings: Record<string, string>;
    };
    expect(overviewAfter.settings.contact_recipient_email).toBeUndefined();
  });

  it("allows updating and publishing seeded professional profile placeholders with underscore section_keys", async () => {
    const { env } = createTestEnv();

    const updateRes = await app.request(
      "/api/admin/profiles/profile-focus-placeholder",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section_key: "capabilities_overview",
          title: "Capabilities & Focus Areas",
          content: "Building practical software, data tools, and educational books.",
          metadata: {},
          is_placeholder: false,
          visibility: "public",
          display_order: 2,
          publication_status: "published",
        }),
      },
      env
    );
    expect(updateRes.status).toBe(200);

    const expertiseRes = await app.request("/api/public/expertise", {}, env);
    expect(expertiseRes.status).toBe(200);
    const expertise = (await expertiseRes.json()) as {
      profiles: { section_key: string; title: string }[];
    };
    expect(expertise.profiles).toHaveLength(1);
    expect(expertise.profiles[0].section_key).toBe("capabilities_overview");
    expect(expertise.profiles[0].title).toBe("Capabilities & Focus Areas");

    // Also verify human-typed spaces/uppercase auto-normalize cleanly
    const spacedRes = await app.request(
      "/api/admin/profiles/profile-availability-placeholder",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section_key: "Collaboration Note ",
          title: "Opportunities & Collaboration",
          content: "Open to select creative technology projects.",
          metadata: {},
          is_placeholder: false,
          visibility: "public",
          display_order: 3,
          publication_status: "published",
        }),
      },
      env
    );
    expect(spacedRes.status).toBe(200);
    const spacedBody = (await spacedRes.json()) as {
      item: { section_key: string };
    };
    expect(spacedBody.item.section_key).toBe("collaboration_note");
  });
});
