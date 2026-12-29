import { Hono } from "hono";
import type { AppEnv } from "../env";
import {
  bookInputSchema,
  categoryInputSchema,
  contactMessagePatchSchema,
  professionalProfileInputSchema,
  projectFeedbackPatchSchema,
  projectInputSchema,
  reorderInputSchema,
  siteSettingsUpdateSchema,
  skillInputSchema,
} from "@shared/schemas/cms";
import {
  PROJECT_DEV_STATUSES,
  PUBLICATION_STATUSES,
  type ProjectDevStatus,
  type PublicationStatus,
} from "@shared/constants/brand";
import { requireAdminAuth } from "../middleware/adminAuth";
import { adminMediaRoutes } from "./media";
import { getAnalyticsSummary } from "../services/analytics";
import {
  createBook,
  createCategory,
  createProfessionalProfile,
  createProject,
  createSkill,
  deleteCategory,
  deleteEntityById,
  duplicateBook,
  duplicateProject,
  duplicateSkill,
  getAdminDashboardCounts,
  getBookById,
  getProjectById,
  getSkillById,
  listAllSettings,
  listBooks,
  listCategories,
  listContactSubmissions,
  listProfessionalProfiles,
  listProjectFeedback,
  listProjects,
  listSkills,
  reorderEntities,
  setPublicationStatus,
  updateBook,
  updateCategory,
  updateContactSubmissionStatus,
  updateProfessionalProfile,
  updateProject,
  updateProjectFeedbackStatus,
  updateSkill,
  upsertSettings,
  type CategoryTable,
} from "../services/cms";

export const adminApiRoutes = new Hono<AppEnv>();

// Enforce Cloudflare Zero Trust Access authentication on EVERY admin endpoint
adminApiRoutes.use("*", requireAdminAuth);

function parseStatusFilter(raw?: string): PublicationStatus | "all" {
  if (!raw || raw === "all") return "all";
  if ((PUBLICATION_STATUSES as readonly string[]).includes(raw)) {
    return raw as PublicationStatus;
  }
  return "all";
}

function registerCategoryRoutes(
  router: Hono<AppEnv>,
  basePath: string,
  table: CategoryTable
) {
  router.get(basePath, async (c) => {
    const items = await listCategories(c.env.DB, table);
    return c.json({ items });
  });

  router.post(basePath, async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = categoryInputSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        400
      );
    }
    const item = await createCategory(c.env.DB, table, parsed.data);
    return c.json({ item }, 201);
  });

  router.put(`${basePath}/:id`, async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = categoryInputSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        400
      );
    }
    const item = await updateCategory(c.env.DB, table, c.req.param("id"), parsed.data);
    if (!item) return c.json({ error: "Category not found" }, 404);
    return c.json({ item });
  });

  router.delete(`${basePath}/:id`, async (c) => {
    if (c.req.query("confirm") !== "true") {
      return c.json(
        { error: "Confirmation required", message: "Pass ?confirm=true to delete category." },
        400
      );
    }
    const deleted = await deleteCategory(c.env.DB, table, c.req.param("id"));
    if (!deleted) return c.json({ error: "Category not found" }, 404);
    return c.json({ ok: true, deleted: true });
  });
}

// ---------- Identity & Dashboard ----------

adminApiRoutes.get("/me", (c) => {
  return c.json({ identity: c.get("adminIdentity") });
});

adminApiRoutes.get("/dashboard", async (c) => {
  const counts = await getAdminDashboardCounts(c.env.DB);
  return c.json({
    identity: c.get("adminIdentity"),
    counts,
  });
});

adminApiRoutes.get("/analytics", async (c) => {
  const daysParam = Number(c.req.query("days") ?? "30");
  const summary = await getAnalyticsSummary(
    c.env.DB,
    Number.isFinite(daysParam) ? daysParam : 30
  );
  return c.json(summary);
});

// ---------- Media Library ----------
adminApiRoutes.route("/media", adminMediaRoutes);

// ---------- Books & Book Categories ----------
registerCategoryRoutes(adminApiRoutes, "/book-categories", "book_categories");

adminApiRoutes.get("/books", async (c) => {
  const items = await listBooks(c.env.DB, {
    status: parseStatusFilter(c.req.query("status")),
    categorySlug: c.req.query("category") || undefined,
    search: c.req.query("q") || undefined,
  });
  return c.json({ items });
});

adminApiRoutes.post("/books", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = bookInputSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      400
    );
  }
  const item = await createBook(c.env.DB, parsed.data);
  return c.json({ item }, 201);
});

adminApiRoutes.put("/books/reorder", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = reorderInputSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      400
    );
  }
  await reorderEntities(c.env.DB, "books", parsed.data.items);
  return c.json({ ok: true });
});

adminApiRoutes.get("/books/:id", async (c) => {
  const item = await getBookById(c.env.DB, c.req.param("id"));
  if (!item) return c.json({ error: "Book not found" }, 404);
  return c.json({ item });
});

adminApiRoutes.put("/books/:id", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = bookInputSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      400
    );
  }
  const item = await updateBook(c.env.DB, c.req.param("id"), parsed.data);
  if (!item) return c.json({ error: "Book not found" }, 404);
  return c.json({ item });
});

adminApiRoutes.post("/books/:id/duplicate", async (c) => {
  const item = await duplicateBook(c.env.DB, c.req.param("id"));
  if (!item) return c.json({ error: "Book not found" }, 404);
  return c.json({ item }, 201);
});

for (const status of PUBLICATION_STATUSES) {
  const action = status === "published" ? "publish" : status === "archived" ? "archive" : "draft";
  adminApiRoutes.post(`/books/:id/${action}`, async (c) => {
    const id = c.req.param("id");
    const ok = await setPublicationStatus(c.env.DB, "books", id, status);
    if (!ok) return c.json({ error: "Book not found" }, 404);
    const item = await getBookById(c.env.DB, id);
    return c.json({ item });
  });
}

adminApiRoutes.delete("/books/:id", async (c) => {
  if (c.req.query("confirm") !== "true") {
    return c.json(
      {
        error: "Confirmation required",
        message: "Archive by default, or pass ?confirm=true to permanently delete this book.",
      },
      400
    );
  }
  const deleted = await deleteEntityById(c.env.DB, "books", c.req.param("id"));
  if (!deleted) return c.json({ error: "Book not found" }, 404);
  return c.json({ ok: true, deleted: true });
});

// ---------- Projects & Project Categories ----------
registerCategoryRoutes(adminApiRoutes, "/project-categories", "project_categories");

adminApiRoutes.get("/projects", async (c) => {
  const devStatusRaw = c.req.query("dev_status");
  const devStatus =
    devStatusRaw &&
    (PROJECT_DEV_STATUSES as readonly string[]).includes(devStatusRaw)
      ? (devStatusRaw as ProjectDevStatus)
      : undefined;

  const items = await listProjects(c.env.DB, {
    status: parseStatusFilter(c.req.query("status")),
    devStatus,
    categorySlug: c.req.query("category") || undefined,
    search: c.req.query("q") || undefined,
  });
  return c.json({ items });
});

adminApiRoutes.post("/projects", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = projectInputSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      400
    );
  }
  const item = await createProject(c.env.DB, parsed.data);
  return c.json({ item }, 201);
});

adminApiRoutes.put("/projects/reorder", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = reorderInputSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      400
    );
  }
  await reorderEntities(c.env.DB, "projects", parsed.data.items);
  return c.json({ ok: true });
});

adminApiRoutes.get("/projects/:id", async (c) => {
  const item = await getProjectById(c.env.DB, c.req.param("id"));
  if (!item) return c.json({ error: "Project not found" }, 404);
  return c.json({ item });
});

adminApiRoutes.put("/projects/:id", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = projectInputSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      400
    );
  }
  const item = await updateProject(c.env.DB, c.req.param("id"), parsed.data);
  if (!item) return c.json({ error: "Project not found" }, 404);
  return c.json({ item });
});

adminApiRoutes.post("/projects/:id/duplicate", async (c) => {
  const item = await duplicateProject(c.env.DB, c.req.param("id"));
  if (!item) return c.json({ error: "Project not found" }, 404);
  return c.json({ item }, 201);
});

for (const status of PUBLICATION_STATUSES) {
  const action = status === "published" ? "publish" : status === "archived" ? "archive" : "draft";
  adminApiRoutes.post(`/projects/:id/${action}`, async (c) => {
    const id = c.req.param("id");
    const ok = await setPublicationStatus(c.env.DB, "projects", id, status);
    if (!ok) return c.json({ error: "Project not found" }, 404);
    const item = await getProjectById(c.env.DB, id);
    return c.json({ item });
  });
}

adminApiRoutes.delete("/projects/:id", async (c) => {
  if (c.req.query("confirm") !== "true") {
    return c.json(
      {
        error: "Confirmation required",
        message: "Archive by default, or pass ?confirm=true to permanently delete this project.",
      },
      400
    );
  }
  const deleted = await deleteEntityById(c.env.DB, "projects", c.req.param("id"));
  if (!deleted) return c.json({ error: "Project not found" }, 404);
  return c.json({ ok: true, deleted: true });
});

// ---------- Skills & Skill Categories ----------
registerCategoryRoutes(adminApiRoutes, "/skill-categories", "skill_categories");

adminApiRoutes.get("/skills", async (c) => {
  const visibilityParam = c.req.query("visibility");
  const visibility =
    visibilityParam === "public" || visibilityParam === "hidden"
      ? visibilityParam
      : "all";

  const items = await listSkills(c.env.DB, {
    status: parseStatusFilter(c.req.query("status")),
    visibility,
    categorySlug: c.req.query("category") || undefined,
    search: c.req.query("q") || undefined,
  });
  return c.json({ items });
});

adminApiRoutes.post("/skills", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = skillInputSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      400
    );
  }
  const item = await createSkill(c.env.DB, parsed.data);
  return c.json({ item }, 201);
});

adminApiRoutes.put("/skills/reorder", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = reorderInputSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      400
    );
  }
  await reorderEntities(c.env.DB, "skills", parsed.data.items);
  return c.json({ ok: true });
});

adminApiRoutes.get("/skills/:id", async (c) => {
  const item = await getSkillById(c.env.DB, c.req.param("id"));
  if (!item) return c.json({ error: "Skill not found" }, 404);
  return c.json({ item });
});

adminApiRoutes.put("/skills/:id", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = skillInputSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      400
    );
  }
  const item = await updateSkill(c.env.DB, c.req.param("id"), parsed.data);
  if (!item) return c.json({ error: "Skill not found" }, 404);
  return c.json({ item });
});

adminApiRoutes.post("/skills/:id/duplicate", async (c) => {
  const item = await duplicateSkill(c.env.DB, c.req.param("id"));
  if (!item) return c.json({ error: "Skill not found" }, 404);
  return c.json({ item }, 201);
});

for (const status of PUBLICATION_STATUSES) {
  const action = status === "published" ? "publish" : status === "archived" ? "archive" : "draft";
  adminApiRoutes.post(`/skills/:id/${action}`, async (c) => {
    const id = c.req.param("id");
    const ok = await setPublicationStatus(c.env.DB, "skills", id, status);
    if (!ok) return c.json({ error: "Skill not found" }, 404);
    const item = await getSkillById(c.env.DB, id);
    return c.json({ item });
  });
}

adminApiRoutes.delete("/skills/:id", async (c) => {
  if (c.req.query("confirm") !== "true") {
    return c.json(
      {
        error: "Confirmation required",
        message: "Archive by default, or pass ?confirm=true to permanently delete this skill.",
      },
      400
    );
  }
  const deleted = await deleteEntityById(c.env.DB, "skills", c.req.param("id"));
  if (!deleted) return c.json({ error: "Skill not found" }, 404);
  return c.json({ ok: true, deleted: true });
});

// ---------- Professional Profiles ----------

adminApiRoutes.get("/profiles", async (c) => {
  const items = await listProfessionalProfiles(c.env.DB, false);
  return c.json({ items });
});

adminApiRoutes.post("/profiles", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = professionalProfileInputSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      400
    );
  }
  const item = await createProfessionalProfile(c.env.DB, parsed.data);
  return c.json({ item }, 201);
});

adminApiRoutes.put("/profiles/:id", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = professionalProfileInputSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      400
    );
  }
  const item = await updateProfessionalProfile(c.env.DB, c.req.param("id"), parsed.data);
  if (!item) return c.json({ error: "Profile section not found" }, 404);
  return c.json({ item });
});

adminApiRoutes.delete("/profiles/:id", async (c) => {
  if (c.req.query("confirm") !== "true") {
    return c.json(
      { error: "Confirmation required", message: "Pass ?confirm=true to delete profile section." },
      400
    );
  }
  const deleted = await deleteEntityById(
    c.env.DB,
    "professional_profiles",
    c.req.param("id")
  );
  if (!deleted) return c.json({ error: "Profile section not found" }, 404);
  return c.json({ ok: true, deleted: true });
});

// ---------- Site Settings ----------

adminApiRoutes.get("/settings", async (c) => {
  const items = await listAllSettings(c.env.DB);
  return c.json({ items });
});

adminApiRoutes.put("/settings", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = siteSettingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      400
    );
  }
  const admin = c.get("adminIdentity");
  const items = await upsertSettings(
    c.env.DB,
    parsed.data.settings,
    admin?.email ?? "admin"
  );
  return c.json({ items });
});

// ---------- Contact Messages & Project Feedback ----------

adminApiRoutes.get("/messages", async (c) => {
  const items = await listContactSubmissions(c.env.DB, c.req.query("status"));
  return c.json({ items });
});

adminApiRoutes.patch("/messages/:id", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = contactMessagePatchSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      400
    );
  }
  const ok = await updateContactSubmissionStatus(
    c.env.DB,
    c.req.param("id"),
    parsed.data.status
  );
  if (!ok) return c.json({ error: "Message not found" }, 404);
  return c.json({ ok: true });
});

adminApiRoutes.get("/feedback", async (c) => {
  const items = await listProjectFeedback(c.env.DB, c.req.query("status"));
  return c.json({ items });
});

adminApiRoutes.patch("/feedback/:id", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = projectFeedbackPatchSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      400
    );
  }
  const ok = await updateProjectFeedbackStatus(
    c.env.DB,
    c.req.param("id"),
    parsed.data.status
  );
  if (!ok) return c.json({ error: "Feedback item not found" }, 404);
  return c.json({ ok: true });
});
