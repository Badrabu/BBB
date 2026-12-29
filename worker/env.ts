export interface WorkerBindings {
  DB: D1Database;
  MEDIA?: R2Bucket;
  ASSETS: Fetcher;

  ENVIRONMENT?: string;
  SITE_URL?: string;

  // Cloudflare Zero Trust Access configuration
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  ADMIN_ALLOWED_EMAILS?: string;

  // Local development only — strictly ignored unless ENVIRONMENT === "development"
  DEV_BYPASS_ACCESS_EMAIL?: string;

  // Email notifications (Resend)
  RESEND_API_KEY?: string;

  // Cloudflare Turnstile
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
}

export interface AdminIdentity {
  email: string;
  subject: string;
  authMethod: "cloudflare_access" | "dev_bypass";
}

export interface AppVariables {
  adminIdentity?: AdminIdentity;
  requestId: string;
}

export type AppEnv = {
  Bindings: WorkerBindings;
  Variables: AppVariables;
};
