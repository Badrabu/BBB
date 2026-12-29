import { Hono } from "hono";
import type { AppEnv } from "./env";
import { securityHeaders } from "./middleware/security";

export function createApp() {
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

  // Fail-closed guard for admin API endpoints until Phase 4 Access verification is implemented
  app.all("/api/admin/*", (c) => {
    return c.json(
      {
        error: "Unauthorized",
        message:
          "Admin authentication via Cloudflare Zero Trust Access is enforced on all admin endpoints.",
      },
      401
    );
  });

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

  app.get("/sitemap.xml", (c) => {
    const siteUrl = (c.env?.SITE_URL || "https://builtbybadrdeen.com").replace(
      /\/+$/,
      ""
    );
    const staticPaths = ["/", "/library", "/workshop", "/expertise", "/connect"];
    const urls = staticPaths
      .map(
        (path) =>
          `  <url>\n    <loc>${siteUrl}${path}</loc>\n    <changefreq>weekly</changefreq>\n  </url>`
      )
      .join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

    return c.body(xml, 200, {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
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
