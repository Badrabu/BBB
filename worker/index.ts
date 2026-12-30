import { Hono } from "hono";
import type { AppEnv } from "./env";
import { securityHeaders } from "./middleware/security";
import { publicApiRoutes } from "./routes/public";
import { adminApiRoutes } from "./routes/admin";
import { publicMediaRoutes } from "./routes/media";
import { createContactRoutes } from "./routes/contact";
import { analyticsRoutes } from "./routes/analytics";
import { getPublishedSitemapEntries } from "./services/cms";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export interface CreateAppOptions {
  fetchFn?: typeof fetch;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = new Hono<AppEnv>();

  app.use("*", securityHeaders);

  app.onError((err, c) => {
    const requestId = c.get("requestId") ?? "unknown";
    console.error(`[${requestId}] Unhandled worker error:`, err);
    return c.json(
      {
        error: "Internal server error",
        requestId,
      },
      500
    );
  });

  app.get("/api/health", (c) => {
    return c.json({
      status: "ok",
      service: "built-by-badrdeen",
      environment: c.env?.ENVIRONMENT ?? "unknown",
      bindings: {
        db: Boolean(c.env?.DB),
        media: Boolean(c.env?.MEDIA),
        assets: Boolean(c.env?.ASSETS),
      },
      timestamp: new Date().toISOString(),
    });
  });

  // Public, Contact, Analytics, Admin APIs + R2 Media delivery
  app.route("/api/public", publicApiRoutes);
  app.route("/api/contact", createContactRoutes(options.fetchFn));
  app.route("/api/analytics", analyticsRoutes);
  app.route("/api/admin", adminApiRoutes);
  app.route("/media", publicMediaRoutes);

  app.get("/robots.txt", (c) => {
    const siteUrl = (c.env?.SITE_URL || "https://builtbybadrdeen.com").replace(
      /\/+$/,
      ""
    );
    const body = [
      "User-agent: *",
      "Allow: /",
      "Disallow: /admin",
      "Disallow: /admin/",
      "Disallow: /api/",
      "",
      `Sitemap: ${siteUrl}/sitemap.xml`,
      "",
    ].join("\n");

    return c.text(body, 200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    });
  });

  app.get("/sitemap.xml", async (c) => {
    const siteUrl = (c.env?.SITE_URL || "https://builtbybadrdeen.com").replace(
      /\/+$/,
      ""
    );

    const staticEntries = [
      { loc: `${siteUrl}/`, lastmod: "" },
      { loc: `${siteUrl}/library`, lastmod: "" },
      { loc: `${siteUrl}/workshop`, lastmod: "" },
      { loc: `${siteUrl}/expertise`, lastmod: "" },
      { loc: `${siteUrl}/collaborate`, lastmod: "" },
      { loc: `${siteUrl}/connect`, lastmod: "" },
    ];

    const dynamicEntries: { loc: string; lastmod: string }[] = [];
    if (c.env?.DB) {
      try {
        const published = await getPublishedSitemapEntries(c.env.DB);
        for (const book of published.books) {
          dynamicEntries.push({
            loc: `${siteUrl}/library/${encodeURIComponent(book.slug)}`,
            lastmod: book.updated_at,
          });
        }
        for (const project of published.projects) {
          dynamicEntries.push({
            loc: `${siteUrl}/workshop/${encodeURIComponent(project.slug)}`,
            lastmod: project.updated_at,
          });
        }
      } catch (err) {
        console.warn("Unable to query published sitemap entries from D1:", err);
      }
    }

    const urls = [...staticEntries, ...dynamicEntries]
      .map((entry) => {
        const lastmodTag = entry.lastmod
          ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`
          : "";
        return `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>${lastmodTag}\n    <changefreq>weekly</changefreq>\n  </url>`;
      })
      .join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

    return c.body(xml, 200, {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=1800",
    });
  });

  app.all("/api/*", (c) => {
    return c.json({ error: "Not found" }, 404);
  });

  app.all("*", async (c) => {
    if (c.env?.ASSETS) {
      return c.env.ASSETS.fetch(c.req.raw);
    }
    return c.text("Static asset binding unavailable.", 404);
  });

  return app;
}

const app = createApp();

export default app;
