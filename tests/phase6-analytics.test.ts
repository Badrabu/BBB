import { describe, expect, it } from "vitest";
import { createApp } from "@worker/index";
import { createTestEnv } from "./helpers/testEnv";
import type { AnalyticsSummaryResponse } from "@shared/schemas/analytics";

describe("Phase 6: Privacy-First Analytics & QR Source Attribution", () => {
  const app = createApp();

  it("tracks allowlisted page/outbound events with QR source attribution and aggregates cleanly", async () => {
    const { env, sqlite } = createTestEnv();

    const events = [
      {
        event_type: "library_visit",
        path: "/library?email=should-be-stripped@example.com",
        entity_type: "page",
        source_attribution: "car",
      },
      {
        event_type: "book_view",
        path: "/library/curious-builder",
        entity_type: "book",
        entity_slug: "curious-builder",
        source_attribution: "book",
      },
      {
        event_type: "book_purchase_click",
        path: "/library/curious-builder",
        entity_type: "book",
        entity_slug: "curious-builder",
        source_attribution: "book",
      },
      {
        event_type: "workshop_visit",
        path: "/workshop",
        entity_type: "page",
        source_attribution: "linkedin",
      },
      {
        event_type: "project_view",
        path: "/workshop/edge-studio",
        entity_type: "project",
        entity_slug: "edge-studio",
        source_attribution: "business-card",
      },
      {
        event_type: "demo_click",
        path: "/workshop/edge-studio",
        entity_type: "project",
        entity_slug: "edge-studio",
        source_attribution: "business-card",
      },
      {
        event_type: "github_click",
        path: "/workshop/edge-studio",
        entity_type: "project",
        entity_slug: "edge-studio",
        source_attribution: "linkedin",
      },
      {
        event_type: "expertise_visit",
        path: "/expertise",
        entity_type: "page",
        source_attribution: "car",
      },
    ];

    for (const payload of events) {
      const res = await app.request(
        "/api/analytics/event",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...payload,
            // Extra PII fields must be ignored/stripped
            email: "private@example.com",
            name: "Private User",
          }),
        },
        env
      );
      expect(res.status).toBe(202);
    }

    // Verify query string PII was stripped before storing in D1
    const storedRows = sqlite
      .prepare("SELECT path FROM analytics_events")
      .all() as { path: string }[];
    for (const row of storedRows) {
      expect(row.path).not.toContain("email=");
      expect(row.path).not.toContain("?");
    }

    // Trigger real contact submission -> records contact_submission automatically
    const contactRes = await app.request(
      "/api/contact",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "QR Visitor",
          email: "qr@example.com",
          category: "general_introduction",
          message: "Scanned your business card QR code and wanted to say hello.",
          source_attribution: "business-card",
        }),
      },
      env
    );
    expect(contactRes.status).toBe(202);

    // Fetch Admin Analytics summary
    const summaryRes = await app.request("/api/admin/analytics?days=30", {}, env);
    expect(summaryRes.status).toBe(200);
    const summary = (await summaryRes.json()) as AnalyticsSummaryResponse;

    expect(summary.totalEvents).toBe(9);
    expect(summary.byEventType.library_visit).toBe(1);
    expect(summary.byEventType.book_view).toBe(1);
    expect(summary.byEventType.book_purchase_click).toBe(1);
    expect(summary.byEventType.workshop_visit).toBe(1);
    expect(summary.byEventType.project_view).toBe(1);
    expect(summary.byEventType.demo_click).toBe(1);
    expect(summary.byEventType.github_click).toBe(1);
    expect(summary.byEventType.expertise_visit).toBe(1);
    expect(summary.byEventType.contact_submission).toBe(1);

    const sourceMap = new Map(summary.bySource.map((s) => [s.source, s.count]));
    expect(sourceMap.get("car")).toBe(2);
    expect(sourceMap.get("book")).toBe(2);
    expect(sourceMap.get("linkedin")).toBe(2);
    expect(sourceMap.get("business-card")).toBe(3);

    expect(summary.topBooks[0]).toEqual({
      slug: "curious-builder",
      views: 1,
      purchaseClicks: 1,
    });
    expect(summary.topProjects[0]).toEqual({
      slug: "edge-studio",
      views: 1,
      demoClicks: 1,
      githubClicks: 1,
    });
  });

  it("rejects spoofed contact_submission or unknown event types and enforces auth on admin summary", async () => {
    const { env } = createTestEnv();

    const spoofRes = await app.request(
      "/api/analytics/event",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event_type: "contact_submission" }),
      },
      env
    );
    expect(spoofRes.status).toBe(400);

    const invalidRes = await app.request(
      "/api/analytics/event",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event_type: "arbitrary_pii_dump" }),
      },
      env
    );
    expect(invalidRes.status).toBe(400);

    const prod = createTestEnv({ ENVIRONMENT: "production" });
    const unauthSummary = await app.request("/api/admin/analytics", {}, prod.env);
    expect(unauthSummary.status).toBe(401);
  });
});
