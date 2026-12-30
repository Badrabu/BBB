import { describe, expect, it } from "vitest";
import { createApp } from "@worker/index";
import {
  ATTRIBUTION_SOURCES,
  BRAND,
  CONTACT_CATEGORIES,
  MAIN_NAV,
  PROJECT_DEV_STATUSES,
  PUBLICATION_STATUSES,
} from "@shared/constants/brand";

describe("Phase 1 Foundation", () => {
  const app = createApp();

  it("responds with health status and security headers on /api/health", async () => {
    const res = await app.request("/api/health");
    expect(res.status).toBe(200);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(res.headers.get("x-request-id")).toBeTruthy();

    const body = (await res.json()) as { status: string; service: string };
    expect(body.status).toBe("ok");
    expect(body.service).toBe("built-by-badrdeen");
  });

  it("fails closed with 401 and no-store cache header on /api/admin/*", async () => {
    const res = await app.request("/api/admin/books");
    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toContain("no-store");
  });

  it("serves robots.txt blocking /admin and /api", async () => {
    const res = await app.request("/robots.txt");
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain("Disallow: /admin");
    expect(text).toContain("Disallow: /api/");
    expect(text).toContain("Sitemap:");
  });

  it("serves valid XML sitemap for core public routes", async () => {
    const res = await app.request("/sitemap.xml");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/xml");
    const xml = await res.text();
    expect(xml).toContain("/library");
    expect(xml).toContain("/workshop");
    expect(xml).toContain("/expertise");
    expect(xml).toContain("/collaborate");
    expect(xml).toContain("/connect");
    expect(xml).not.toContain("/admin");
  });

  it("defines exact brand constants and navigation from specification", () => {
    expect(BRAND.name).toBe("BUILT BY BADRDEEN");
    expect(BRAND.headline).toBe("Ideas are good. Building is better.");
    expect(MAIN_NAV.map((n) => n.label)).toEqual([
      "THE LIBRARY",
      "THE WORKSHOP",
      "THE EXPERTISE",
      "COLLABORATE",
      "CONNECT",
    ]);
    expect(PUBLICATION_STATUSES).toEqual(["draft", "published", "archived"]);
    expect(PROJECT_DEV_STATUSES).toHaveLength(6);
    expect(CONTACT_CATEGORIES).toHaveLength(6);
    expect(ATTRIBUTION_SOURCES).toEqual([
      "car",
      "linkedin",
      "business-card",
      "book",
    ]);
  });
});
