import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../env";

const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self' https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://challenges.cloudflare.com",
  "frame-src https://challenges.cloudflare.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

export const securityHeaders: MiddlewareHandler<AppEnv> = async (c, next) => {
  const requestId = crypto.randomUUID();
  c.set("requestId", requestId);

  await next();

  c.header("X-Request-Id", requestId);
  c.header("X-Content-Type-Options", "nosniff");
  c.header("X-Frame-Options", "DENY");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  c.header(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()"
  );

  const isProd = c.env?.ENVIRONMENT === "production";
  if (isProd) {
    c.header("Content-Security-Policy", PRODUCTION_CSP);
    if (c.req.url.startsWith("https://")) {
      c.header(
        "Strict-Transport-Security",
        "max-age=31536000; includeSubDomains"
      );
    }
  }

  if (c.req.path.startsWith("/api/admin") || c.req.path.startsWith("/admin")) {
    c.header("Cache-Control", "no-store, max-age=0");
    c.header("X-Robots-Tag", "noindex, nofollow");
  }
};
