import { describe, expect, it } from "vitest";
import { createApp } from "@worker/index";
import { createTestEnv } from "./helpers/testEnv";

describe("Phase 5: Contact Form, Turnstile, Rate Limiting & Resend Email", () => {
  it("stores submission, sends Resend email with escaped HTML, and surfaces in admin inbox", async () => {
    const sentRequests: { url: string; body: string }[] = [];
    const mockFetch: typeof fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      const bodyStr = typeof init?.body === "string" ? init.body : "";
      sentRequests.push({ url, body: bodyStr });

      if (url.includes("challenges.cloudflare.com/turnstile")) {
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }
      if (url.includes("api.resend.com/emails")) {
        return new Response(JSON.stringify({ id: "re_test_12345" }), {
          status: 200,
        });
      }
      return new Response("Not mocked", { status: 500 });
    };

    const app = createApp({ fetchFn: mockFetch });
    const { env } = createTestEnv({
      RESEND_API_KEY: "re_secret_test",
      TURNSTILE_SITE_KEY: "0xsitekey",
      TURNSTILE_SECRET_KEY: "0xsecretkey",
    });

    // Configure editable private recipient/sender in Admin Settings
    await app.request(
      "/api/admin/settings",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: [
            { key: "contact_recipient_email", value: "owner@builtbybadrdeen.com" },
            { key: "contact_sender_email", value: "studio@builtbybadrdeen.com" },
            { key: "contact_sender_name", value: "BUILT BY BADRDEEN" },
          ],
        }),
      },
      env
    );

    const res = await app.request(
      "/api/contact",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "CF-Connecting-IP": "203.0.113.10",
        },
        body: JSON.stringify({
          name: "Ada Lovelace",
          email: "ada@analytical.example",
          organization: "Analytical Engine Lab",
          category: "hiring_or_collaboration",
          subject: "Creative tech collaboration",
          message: "Hello <script>alert(1)</script> — would love to collaborate on an educational tool.",
          source_attribution: "business-card",
          turnstile_token: "valid-token",
        }),
      },
      env
    );

    expect(res.status).toBe(201);
    const body = (await res.json()) as {
      ok: boolean;
      id: string;
      stored: boolean;
      emailDeliveryStatus: string;
    };
    expect(body.ok).toBe(true);
    expect(body.stored).toBe(true);
    expect(body.emailDeliveryStatus).toBe("sent");

    // Verify Turnstile and Resend were called and HTML was safely escaped
    expect(sentRequests).toHaveLength(2);
    const resendPayload = JSON.parse(sentRequests[1].body) as {
      to: string[];
      reply_to: string;
      html: string;
    };
    expect(resendPayload.to).toEqual(["owner@builtbybadrdeen.com"]);
    expect(resendPayload.reply_to).toBe("ada@analytical.example");
    expect(resendPayload.html).not.toContain("<script>");
    expect(resendPayload.html).toContain("&lt;script&gt;");

    // Verify visible in Admin Messages inbox
    const inboxRes = await app.request("/api/admin/messages", {}, env);
    expect(inboxRes.status).toBe(200);
    const inbox = (await inboxRes.json()) as {
      items: {
        id: string;
        email_delivery_status: string;
        email_provider_id: string;
        source_attribution: string;
      }[];
    };
    expect(inbox.items).toHaveLength(1);
    expect(inbox.items[0].id).toBe(body.id);
    expect(inbox.items[0].email_delivery_status).toBe("sent");
    expect(inbox.items[0].email_provider_id).toBe("re_test_12345");
    expect(inbox.items[0].source_attribution).toBe("business-card");
  });

  it("never claims email was sent when Resend fails or is unconfigured, while still storing in D1", async () => {
    const failingResendFetch: typeof fetch = async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("api.resend.com/emails")) {
        return new Response(
          JSON.stringify({ message: "Domain not verified" }),
          { status: 403 }
        );
      }
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    };

    const app = createApp({ fetchFn: failingResendFetch });
    const { env } = createTestEnv({
      RESEND_API_KEY: "re_secret_test",
    });

    await app.request(
      "/api/admin/settings",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: [
            { key: "contact_recipient_email", value: "owner@builtbybadrdeen.com" },
            { key: "contact_sender_email", value: "studio@builtbybadrdeen.com" },
          ],
        }),
      },
      env
    );

    const res = await app.request(
      "/api/contact",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Grace Hopper",
          email: "grace@navy.example",
          category: "general_introduction",
          message: "Reaching out to say hello and connect about software craft.",
        }),
      },
      env
    );

    expect(res.status).toBe(202);
    const body = (await res.json()) as {
      stored: boolean;
      emailDeliveryStatus: string;
      message: string;
    };
    expect(body.stored).toBe(true);
    expect(body.emailDeliveryStatus).toBe("failed");
    expect(body.message.toLowerCase()).not.toContain("has been sent");

    const inbox = (await (await app.request("/api/admin/messages", {}, env)).json()) as {
      items: { email_delivery_status: string; email_error: string }[];
    };
    expect(inbox.items[0].email_delivery_status).toBe("failed");
    expect(inbox.items[0].email_error).toContain("Domain not verified");
  });

  it("links project_feedback submissions to published projects", async () => {
    const app = createApp();
    const { env } = createTestEnv();

    const projRes = await app.request(
      "/api/admin/projects",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Studio Calculator",
          development_status: "prototype",
          publication_status: "published",
        }),
      },
      env
    );
    const { item: proj } = (await projRes.json()) as { item: { id: string } };

    const contactRes = await app.request(
      "/api/contact",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Test Reviewer",
          email: "reviewer@example.com",
          category: "project_feedback",
          project_id: proj.id,
          message: "Great prototype — adding keyboard shortcuts would make it even faster.",
        }),
      },
      env
    );
    expect(contactRes.status).toBe(202);

    const fbRes = await app.request("/api/admin/feedback", {}, env);
    expect(fbRes.status).toBe(200);
    const fb = (await fbRes.json()) as {
      items: { project_id: string; project_name: string; author_name: string }[];
    };
    expect(fb.items).toHaveLength(1);
    expect(fb.items[0].project_id).toBe(proj.id);
    expect(fb.items[0].project_name).toBe("Studio Calculator");
    expect(fb.items[0].author_name).toBe("Test Reviewer");
  });

  it("enforces Turnstile in production, honeypot rejection, and sliding-window rate limits", async () => {
    const app = createApp({
      fetchFn: async () =>
        new Response(JSON.stringify({ success: false }), { status: 200 }),
    });

    // 1. Production without TURNSTILE_SECRET_KEY fails closed with 503
    const prod = createTestEnv({
      ENVIRONMENT: "production",
      TURNSTILE_SECRET_KEY: "",
    });
    const prodRes = await app.request(
      "/api/contact",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Visitor",
          email: "visitor@example.com",
          category: "other",
          message: "Testing production fail-closed Turnstile guard.",
        }),
      },
      prod.env
    );
    expect(prodRes.status).toBe(503);

    // 2. Invalid Turnstile token returns 400
    const withTs = createTestEnv({ TURNSTILE_SECRET_KEY: "0xsecret" });
    const badTsRes = await app.request(
      "/api/contact",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Visitor",
          email: "visitor@example.com",
          category: "other",
          message: "Testing failed Turnstile challenge token.",
          turnstile_token: "bad-token",
        }),
      },
      withTs.env
    );
    expect(badTsRes.status).toBe(400);

    // 3. Honeypot rejects bots
    const dev = createTestEnv();
    const botRes = await app.request(
      "/api/contact",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Spam Bot",
          email: "bot@spam.example",
          category: "other",
          message: "Automated spam message with hidden website field filled.",
          website: "https://spam.example",
        }),
      },
      dev.env
    );
    expect(botRes.status).toBe(400);

    // 4. Rate limit blocks 6th request from same IP within 15 min window
    for (let i = 0; i < 5; i++) {
      const okRes = await app.request(
        "/api/contact",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "CF-Connecting-IP": "198.51.100.42",
          },
          body: JSON.stringify({
            name: `Person ${i}`,
            email: `p${i}@example.com`,
            category: "other",
            message: "Valid message testing per-IP rate limiting window.",
          }),
        },
        dev.env
      );
      expect(okRes.status).toBe(202);
    }

    const limitedRes = await app.request(
      "/api/contact",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "CF-Connecting-IP": "198.51.100.42",
        },
        body: JSON.stringify({
          name: "Person 6",
          email: "p6@example.com",
          category: "other",
          message: "This sixth rapid submission should be rate limited.",
        }),
      },
      dev.env
    );
    expect(limitedRes.status).toBe(429);
  });
});
