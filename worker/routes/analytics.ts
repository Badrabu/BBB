import { Hono } from "hono";
import type { AppEnv } from "../env";
import { analyticsEventInputSchema } from "@shared/schemas/analytics";
import { recordAnalyticsEvent } from "../services/analytics";

export const analyticsRoutes = new Hono<AppEnv>();

analyticsRoutes.post("/event", async (c) => {
  const contentLength = Number(c.req.header("Content-Length") ?? "0");
  if (contentLength > 2048) {
    return c.json({ error: "Payload too large" }, 413);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = analyticsEventInputSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid analytics event" }, 400);
  }

  // contact_submission is recorded server-side only inside POST /api/contact
  if (parsed.data.event_type === "contact_submission") {
    return c.json(
      { error: "Contact submission events are recorded server-side." },
      400
    );
  }

  await recordAnalyticsEvent(c.env.DB, parsed.data);
  return c.json({ ok: true }, 202);
});
