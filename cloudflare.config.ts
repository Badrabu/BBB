import { bindings, defineConfig } from "cf/config";

export default defineConfig({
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
      ENVIRONMENT: bindings.text("production"),
      SITE_URL: bindings.text("https://builtbybadrdeen.com"),
      CF_ACCESS_TEAM_DOMAIN: bindings.text(""),
      CF_ACCESS_AUD: bindings.text(""),
      TURNSTILE_SITE_KEY: bindings.text(""),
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
});
