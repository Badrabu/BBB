import { bindings, defineConfig } from "cf/config";

export default defineConfig(({ mode }) => {
  const isDev = mode === "development";
  const enableR2 = isDev || process.env.ENABLE_R2 === "true";

  return {
    worker: {
      name: "built-by-badrdeen",
      compatibilityDate: "2026-04-01",
      compatibilityFlags: ["nodejs_compat"],
      entrypoint: "worker/index.ts",
      observability: {
        enabled: true,
      },
      assets: {
        notFoundHandling: "single-page-application",
        runWorkerFirst: ["/api/*", "/media/*", "/sitemap.xml", "/robots.txt"],
      },
      env: {
        ENVIRONMENT: bindings.text(isDev ? "development" : "production"),
        SITE_URL: bindings.text(
          process.env.SITE_URL ||
            (isDev
              ? "http://localhost:5173"
              : "https://built-by-badrdeen.badrdeen-mail.workers.dev")
        ),
        CF_ACCESS_TEAM_DOMAIN: bindings.text(
          process.env.CF_ACCESS_TEAM_DOMAIN || ""
        ),
        CF_ACCESS_AUD: bindings.text(process.env.CF_ACCESS_AUD || ""),
        TURNSTILE_SITE_KEY: bindings.text(
          process.env.TURNSTILE_SITE_KEY || "0x4AAAAAAHIEsXSwpxcGWPAe"
        ),
        ADMIN_ALLOWED_EMAILS: bindings.secret(),
        TURNSTILE_SECRET_KEY: bindings.secret(),
        ...(isDev || process.env.HAS_RESEND_SECRET === "true"
          ? {
              RESEND_API_KEY: bindings.secret(),
            }
          : {}),
        ...(isDev
          ? {
              DEV_BYPASS_ACCESS_EMAIL: bindings.secret(),
            }
          : {}),
        DB: bindings.d1({
          name: process.env.CLOUDFLARE_D1_NAME || "built-by-badrdeen-db",
          id:
            process.env.CLOUDFLARE_D1_ID ||
            "86b61f56-95b1-4ad6-8661-bde313e93475",
        }),
        ...(enableR2
          ? {
              MEDIA: bindings.r2({
                name:
                  process.env.CLOUDFLARE_R2_BUCKET || "built-by-badrdeen-media",
              }),
            }
          : {}),
        ASSETS: bindings.assets(),
      },
    },
  };
});
