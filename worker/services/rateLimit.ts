const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_SUBMISSIONS_PER_WINDOW = 5;

export async function hashClientIp(
  ip: string | null | undefined
): Promise<string> {
  const normalized = (ip || "unknown").trim();
  const data = new TextEncoder().encode(`bbb-contact-v1:${normalized}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function extractClientIp(headers: Headers): string {
  const cfIp = headers.get("CF-Connecting-IP") || headers.get("cf-connecting-ip");
  if (cfIp?.trim()) return cfIp.trim();

  const forwarded = headers.get("X-Forwarded-For") || headers.get("x-forwarded-for");
  if (forwarded?.trim()) {
    return forwarded.split(",")[0].trim();
  }

  return "local";
}

export async function checkContactRateLimit(
  db: D1Database,
  ipHash: string,
  maxAllowed = MAX_SUBMISSIONS_PER_WINDOW,
  windowMs = RATE_LIMIT_WINDOW_MS
): Promise<{ allowed: boolean; remaining: number }> {
  const cutoffIso = new Date(Date.now() - windowMs).toISOString();
  const row = await db
    .prepare(
      `SELECT COUNT(*) AS count
       FROM contact_submissions
       WHERE ip_hash = ? AND created_at >= ?`
    )
    .bind(ipHash, cutoffIso)
    .first<{ count: number }>();

  const used = Number(row?.count ?? 0);
  return {
    allowed: used < maxAllowed,
    remaining: Math.max(0, maxAllowed - used),
  };
}
