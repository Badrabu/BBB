import type {
  BookRecord,
  CategoryRecord,
  ProfessionalProfileRecord,
  ProjectRecord,
  PublicOverviewResponse,
  SkillRecord,
} from "@shared/types/cms";

export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let details: unknown;
    try {
      const body = (await response.json()) as {
        error?: string;
        message?: string;
        details?: {
          fieldErrors?: Record<string, string[] | undefined>;
          formErrors?: string[];
        };
      };
      message = body.message || body.error || message;
      details = body.details;
      if (body.details?.fieldErrors) {
        const fieldSummary = Object.entries(body.details.fieldErrors)
          .filter(([, errs]) => Array.isArray(errs) && errs.length > 0)
          .map(([field, errs]) => `${field}: ${errs![0]}`)
          .join("; ");
        if (fieldSummary) {
          message = `${message} (${fieldSummary})`;
        }
      }
    } catch {
      // ignore JSON parse failure on non-JSON error responses
    }
    throw new ApiError(message, response.status, details);
  }

  return (await response.json()) as T;
}

export function fetchPublicOverview(signal?: AbortSignal) {
  return apiFetch<PublicOverviewResponse>("/api/public/overview", { signal });
}

export function fetchPublicBooks(
  params?: { category?: string; q?: string; featured?: boolean },
  signal?: AbortSignal
) {
  const search = new URLSearchParams();
  if (params?.category) search.set("category", params.category);
  if (params?.q?.trim()) search.set("q", params.q.trim());
  if (typeof params?.featured === "boolean") {
    search.set("featured", String(params.featured));
  }
  const qs = search.toString();
  return apiFetch<{ items: BookRecord[]; categories: CategoryRecord[] }>(
    `/api/public/books${qs ? `?${qs}` : ""}`,
    { signal }
  );
}

export function fetchPublicBookBySlug(slug: string, signal?: AbortSignal) {
  return apiFetch<{ item: BookRecord }>(
    `/api/public/books/${encodeURIComponent(slug)}`,
    { signal }
  );
}

export function fetchPublicProjects(
  params?: {
    category?: string;
    devStatus?: string;
    q?: string;
    featured?: boolean;
  },
  signal?: AbortSignal
) {
  const search = new URLSearchParams();
  if (params?.category) search.set("category", params.category);
  if (params?.devStatus) search.set("dev_status", params.devStatus);
  if (params?.q?.trim()) search.set("q", params.q.trim());
  if (typeof params?.featured === "boolean") {
    search.set("featured", String(params.featured));
  }
  const qs = search.toString();
  return apiFetch<{ items: ProjectRecord[]; categories: CategoryRecord[] }>(
    `/api/public/projects${qs ? `?${qs}` : ""}`,
    { signal }
  );
}

export function fetchPublicProjectBySlug(slug: string, signal?: AbortSignal) {
  return apiFetch<{ item: ProjectRecord }>(
    `/api/public/projects/${encodeURIComponent(slug)}`,
    { signal }
  );
}

export function fetchPublicExpertise(
  params?: { category?: string; q?: string },
  signal?: AbortSignal
) {
  const search = new URLSearchParams();
  if (params?.category) search.set("category", params.category);
  if (params?.q?.trim()) search.set("q", params.q.trim());
  const qs = search.toString();
  return apiFetch<{
    skills: SkillRecord[];
    categories: CategoryRecord[];
    profiles: ProfessionalProfileRecord[];
  }>(`/api/public/expertise${qs ? `?${qs}` : ""}`, { signal });
}

export interface ContactConfigResponse {
  turnstileSiteKey: string;
  turnstileEnabled: boolean;
  emailNotificationsConfigured: boolean;
}

export interface ContactSubmitResponse {
  ok: true;
  id: string;
  stored: true;
  emailDeliveryStatus: "sent" | "failed" | "skipped";
  message: string;
}

export function fetchContactConfig(signal?: AbortSignal) {
  return apiFetch<ContactConfigResponse>("/api/contact/config", { signal });
}

export function submitContactForm(payload: {
  name: string;
  email: string;
  organization: string;
  category: string;
  subject: string;
  message: string;
  project_id?: string | null;
  source_attribution: string;
  turnstile_token: string;
  website?: string;
}) {
  return apiFetch<ContactSubmitResponse>("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}
