import { Hono } from "hono";
import type { AppEnv } from "../env";
import { contactSubmissionInputSchema } from "@shared/schemas/cms";
import { nowIso } from "../services/cms";
import {
  checkContactRateLimit,
  extractClientIp,
  hashClientIp,
} from "../services/rateLimit";
import { verifyTurnstileToken } from "../services/turnstile";
import {
  getContactEmailConfig,
  sendContactNotificationEmail,
} from "../services/email";
import { recordAnalyticsEvent } from "../services/analytics";

export function createContactRoutes(fetchFn?: typeof fetch) {
  const routes = new Hono<AppEnv>();

  routes.get("/config", async (c) => {
    const turnstileSiteKey = c.env?.TURNSTILE_SITE_KEY?.trim() || "";
    const emailConfig = c.env?.DB
      ? await getContactEmailConfig(c.env.DB).catch(() => ({
          recipientEmail: "",
          senderEmail: "",
          senderName: "BUILT BY BADRDEEN",
        }))
      : { recipientEmail: "", senderEmail: "", senderName: "BUILT BY BADRDEEN" };

    return c.json({
      turnstileSiteKey,
      turnstileEnabled: Boolean(turnstileSiteKey),
      emailNotificationsConfigured: Boolean(
        c.env?.RESEND_API_KEY?.trim() &&
          emailConfig.recipientEmail &&
          emailConfig.senderEmail
      ),
    });
  });

  routes.post("/", async (c) => {
    const rawBody = (await c.req.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!rawBody || typeof rawBody !== "object") {
      return c.json({ error: "Invalid JSON payload" }, 400);
    }

    // Subtle honeypot trap for automated spam bots
    if (typeof rawBody.website === "string" && rawBody.website.trim() !== "") {
      return c.json({ error: "Submission rejected." }, 400);
    }

    const parsed = contactSubmissionInputSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json(
        {
          error: "Please check your form details and try again.",
          details: parsed.error.flatten(),
        },
        400
      );
    }

    const input = parsed.data;
    const clientIp = extractClientIp(c.req.raw.headers);
    const ipHash = await hashClientIp(clientIp);

    // 1. Server-side rate limiting
    const rate = await checkContactRateLimit(c.env.DB, ipHash);
    if (!rate.allowed) {
      return c.json(
        {
          error:
            "Too many messages sent recently. Please wait a few minutes before sending another message.",
        },
        429
      );
    }

    // 2. Cloudflare Turnstile verification
    const turnstileResult = await verifyTurnstileToken({
      token: input.turnstile_token,
      secretKey: c.env?.TURNSTILE_SECRET_KEY,
      remoteIp: clientIp === "local" ? null : clientIp,
      environment: c.env?.ENVIRONMENT,
      fetchFn,
    });

    if (!turnstileResult.ok) {
      const status =
        c.env?.ENVIRONMENT === "production" && !c.env?.TURNSTILE_SECRET_KEY?.trim()
          ? 503
          : 400;
      return c.json({ error: turnstileResult.error }, status);
    }

    // 3. Resolve optional linked published project
    let validProjectId: string | null = null;
    let projectName: string | null = null;
    if (input.project_id) {
      const projectRow = await c.env.DB.prepare(
        "SELECT id, name FROM projects WHERE id = ? AND publication_status = 'published'"
      )
        .bind(input.project_id)
        .first<{ id: string; name: string }>();
      if (projectRow) {
        validProjectId = projectRow.id;
        projectName = projectRow.name;
      }
    }

    // 4. Store submission in D1 (source of truth)
    const submissionId = crypto.randomUUID();
    const ts = nowIso();
    const sourceAttribution = input.source_attribution
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "")
      .slice(0, 60);

    await c.env.DB.prepare(
      `INSERT INTO contact_submissions (
        id, name, email, organization, category, subject, message,
        source_attribution, status, email_delivery_status,
        email_provider_id, email_error, ip_hash, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', 'pending', '', '', ?, ?, ?)`
    )
      .bind(
        submissionId,
        input.name,
        input.email,
        input.organization,
        input.category,
        input.subject,
        input.message,
        sourceAttribution,
        ipHash,
        ts,
        ts
      )
      .run();

    // 4b. Record privacy-first contact_submission analytics event (zero PII)
    await recordAnalyticsEvent(c.env.DB, {
      event_type: "contact_submission",
      path: "/connect",
      entity_type: "contact",
      entity_slug: input.category,
      source_attribution: sourceAttribution || "direct",
    }).catch((err) => {
      console.warn("Failed to record contact_submission analytics event:", err);
    });

    // 5. Mirror into project_feedback table when relevant
    if (input.category === "project_feedback" || validProjectId) {
      await c.env.DB.prepare(
        `INSERT INTO project_feedback (
          id, project_id, contact_submission_id, author_name, author_email,
          feedback_type, message, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)`
      )
        .bind(
          crypto.randomUUID(),
          validProjectId,
          submissionId,
          input.name,
          input.email,
          input.category === "project_feedback" ? "project_feedback" : "general",
          input.message,
          ts,
          ts
        )
        .run();
    }

    // 6. Send email notification through Resend using private Admin settings + Cloudflare secret
    const emailConfig = await getContactEmailConfig(c.env.DB);
    const emailResult = await sendContactNotificationEmail({
      apiKey: c.env?.RESEND_API_KEY,
      recipientEmail: emailConfig.recipientEmail,
      senderEmail: emailConfig.senderEmail,
      senderName: emailConfig.senderName,
      payload: {
        submissionId,
        name: input.name,
        email: input.email,
        organization: input.organization,
        category: input.category,
        subject: input.subject,
        message: input.message,
        sourceAttribution,
        projectName,
      },
      fetchFn,
    });

    await c.env.DB.prepare(
      `UPDATE contact_submissions
       SET email_delivery_status = ?, email_provider_id = ?, email_error = ?, updated_at = ?
       WHERE id = ?`
    )
      .bind(
        emailResult.status,
        emailResult.providerId,
        emailResult.error,
        nowIso(),
        submissionId
      )
      .run();

    // 7. Honest response: never claim email was sent unless both D1 storage AND Resend succeeded
    if (emailResult.status === "sent") {
      return c.json(
        {
          ok: true,
          id: submissionId,
          stored: true,
          emailDeliveryStatus: "sent" as const,
          message:
            "Thank you — your message has been received and an email notification has been sent.",
        },
        201
      );
    }

    return c.json(
      {
        ok: true,
        id: submissionId,
        stored: true,
        emailDeliveryStatus: emailResult.status,
        message:
          emailResult.status === "failed"
            ? "Your message was saved securely in the studio inbox, though instant email delivery encountered a temporary error. It will still be reviewed."
            : "Your message was saved securely in the studio inbox. Instant email notifications are not yet enabled on this environment, so it has been queued in the admin inbox for review.",
      },
      202
    );
  });

  return routes;
}
