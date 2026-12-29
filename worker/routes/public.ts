import { Hono } from "hono";
import type { AppEnv } from "../env";
import { PROJECT_DEV_STATUSES, type ProjectDevStatus } from "@shared/constants/brand";
import {
  getPublicSettingsMap,
  getPublishedBookBySlug,
  getPublishedProjectBySlug,
  listBooks,
  listCategories,
  listProfessionalProfiles,
  listProjects,
  listSkills,
} from "../services/cms";

export const publicApiRoutes = new Hono<AppEnv>();

publicApiRoutes.get("/overview", async (c) => {
  const db = c.env.DB;
  const [
    settings,
    publishedBooks,
    publishedProjects,
    publishedSkills,
    profiles,
  ] = await Promise.all([
    getPublicSettingsMap(db),
    listBooks(db, { status: "published" }),
    listProjects(db, { status: "published", publicOnlyRelations: true }),
    listSkills(db, {
      status: "published",
      visibility: "public",
      publicOnlyRelations: true,
    }),
    listProfessionalProfiles(db, true),
  ]);

  return c.json({
    settings,
    featuredBooks: publishedBooks.filter((b) => b.featured).slice(0, 3),
    featuredProjects: publishedProjects.filter((p) => p.featured).slice(0, 3),
    featuredSkills: publishedSkills.filter((s) => s.featured).slice(0, 6),
    profiles,
    counts: {
      books: publishedBooks.length,
      projects: publishedProjects.length,
      skills: publishedSkills.length,
    },
  });
});

publicApiRoutes.get("/books", async (c) => {
  const db = c.env.DB;
  const category = c.req.query("category") || undefined;
  const search = c.req.query("q") || undefined;
  const featuredParam = c.req.query("featured");
  const featured =
    featuredParam === "true" ? true : featuredParam === "false" ? false : undefined;

  const [items, categories] = await Promise.all([
    listBooks(db, {
      status: "published",
      categorySlug: category,
      search,
      featured,
    }),
    listCategories(db, "book_categories"),
  ]);

  return c.json({ items, categories });
});

publicApiRoutes.get("/books/:slug", async (c) => {
  const slug = c.req.param("slug");
  const book = await getPublishedBookBySlug(c.env.DB, slug);
  if (!book) {
    return c.json({ error: "Book not found" }, 404);
  }
  return c.json({ item: book });
});

publicApiRoutes.get("/projects", async (c) => {
  const db = c.env.DB;
  const category = c.req.query("category") || undefined;
  const search = c.req.query("q") || undefined;
  const devStatusRaw = c.req.query("dev_status");
  const devStatus =
    devStatusRaw &&
    (PROJECT_DEV_STATUSES as readonly string[]).includes(devStatusRaw)
      ? (devStatusRaw as ProjectDevStatus)
      : undefined;
  const featuredParam = c.req.query("featured");
  const featured =
    featuredParam === "true" ? true : featuredParam === "false" ? false : undefined;

  const [items, categories] = await Promise.all([
    listProjects(db, {
      status: "published",
      categorySlug: category,
      devStatus,
      search,
      featured,
      publicOnlyRelations: true,
    }),
    listCategories(db, "project_categories"),
  ]);

  return c.json({ items, categories });
});

publicApiRoutes.get("/projects/:slug", async (c) => {
  const slug = c.req.param("slug");
  const project = await getPublishedProjectBySlug(c.env.DB, slug);
  if (!project) {
    return c.json({ error: "Project not found" }, 404);
  }
  return c.json({ item: project });
});

publicApiRoutes.get("/expertise", async (c) => {
  const db = c.env.DB;
  const category = c.req.query("category") || undefined;
  const search = c.req.query("q") || undefined;

  const [skills, categories, profiles] = await Promise.all([
    listSkills(db, {
      status: "published",
      visibility: "public",
      categorySlug: category,
      search,
      publicOnlyRelations: true,
    }),
    listCategories(db, "skill_categories"),
    listProfessionalProfiles(db, true),
  ]);

  return c.json({ skills, categories, profiles });
});
