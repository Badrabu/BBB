import { bindings, defineConfig } from "cf/config";

export default defineConfig(({ mode }) => {
  const isDev = mode === "development";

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
          isDev ? "http://localhost:5173" : "https://builtbybadrdeen.com"
        ),
        CF_ACCESS_TEAM_DOMAIN: bindings.text(""),
        CF_ACCESS_AUD: bindings.text(""),
        TURNSTILE_SITE_KEY: bindings.text(""),
        ADMIN_ALLOWED_EMAILS: bindings.secret(),
        RESEND_API_KEY: bindings.secret(),
        TURNSTILE_SECRET_KEY: bindings.secret(),
        ...(isDev
          ? {
              DEV_BYPASS_ACCESS_EMAIL: bindings.secret(),
            }
          : {}),
        DB: bindings.d1({
          name: "built-by-badrdeen-db",
          id: "00000000-0000-0000-0000-000000000000",
        }),
        MEDIA: bindings.r2({
          name: "built-by-badrdeen-media",
        }),
        ASSETS: bindings.assets(),
      },
    },
  };
});
