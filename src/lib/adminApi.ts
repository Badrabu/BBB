import type {
  BookRecord,
  CategoryRecord,
  ContactSubmissionRecord,
  MediaAssetRecord,
  ProfessionalProfileRecord,
  ProjectFeedbackRecord,
  ProjectRecord,
  SiteSettingRecord,
  SkillRecord,
} from "@shared/types/cms";
import type {
  BookInput,
  CategoryInput,
  ProfessionalProfileInput,
  ProjectInput,
  SkillInput,
} from "@shared/schemas/cms";
import type { AnalyticsSummaryResponse } from "@shared/constants/analytics";
import { apiFetch } from "./api";

export interface AdminIdentityResponse {
  identity: {
    email: string;
    subject: string;
    authMethod: "cloudflare_access" | "dev_bypass";
  };
}

export interface AdminDashboardResponse {
  identity: AdminIdentityResponse["identity"];
  counts: {
    books: { draft: number; published: number; archived: number; total: number };
    projects: { draft: number; published: number; archived: number; total: number };
    skills: { draft: number; published: number; archived: number; total: number };
    messages: { total: number; unread: number };
    media: { active: number };
  };
}

function jsonInit(method: string, body?: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  };
}

// Identity & Dashboard
export const fetchAdminMe = (signal?: AbortSignal) =>
  apiFetch<AdminIdentityResponse>("/api/admin/me", { signal });

export const fetchAdminDashboard = (signal?: AbortSignal) =>
  apiFetch<AdminDashboardResponse>("/api/admin/dashboard", { signal });

export const fetchAdminAnalytics = (days = 30, signal?: AbortSignal) =>
  apiFetch<AnalyticsSummaryResponse>(`/api/admin/analytics?days=${days}`, {
    signal,
  });

// Categories
export type CategoryKind =
  | "book-categories"
  | "project-categories"
  | "skill-categories";

export const fetchAdminCategories = (kind: CategoryKind) =>
  apiFetch<{ items: CategoryRecord[] }>(`/api/admin/${kind}`);

export const createAdminCategory = (kind: CategoryKind, input: CategoryInput) =>
  apiFetch<{ item: CategoryRecord }>(`/api/admin/${kind}`, jsonInit("POST", input));

export const updateAdminCategory = (
  kind: CategoryKind,
  id: string,
  input: CategoryInput
) =>
  apiFetch<{ item: CategoryRecord }>(
    `/api/admin/${kind}/${id}`,
    jsonInit("PUT", input)
  );

export const deleteAdminCategory = (kind: CategoryKind, id: string) =>
  apiFetch<{ ok: boolean }>(`/api/admin/${kind}/${id}?confirm=true`, {
    method: "DELETE",
  });

// Books
export const fetchAdminBooks = (params?: {
  status?: string;
  category?: string;
  q?: string;
}) => {
  const qs = new URLSearchParams();
  if (params?.status && params.status !== "all") qs.set("status", params.status);
  if (params?.category) qs.set("category", params.category);
  if (params?.q?.trim()) qs.set("q", params.q.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<{ items: BookRecord[] }>(`/api/admin/books${suffix}`);
};

export const createAdminBook = (input: BookInput) =>
  apiFetch<{ item: BookRecord }>("/api/admin/books", jsonInit("POST", input));

export const updateAdminBook = (id: string, input: BookInput) =>
  apiFetch<{ item: BookRecord }>(`/api/admin/books/${id}`, jsonInit("PUT", input));

export const duplicateAdminBook = (id: string) =>
  apiFetch<{ item: BookRecord }>(`/api/admin/books/${id}/duplicate`, {
    method: "POST",
  });

export const setAdminBookStatus = (
  id: string,
  action: "publish" | "draft" | "archive"
) =>
  apiFetch<{ item: BookRecord }>(`/api/admin/books/${id}/${action}`, {
    method: "POST",
  });

export const deleteAdminBook = (id: string) =>
  apiFetch<{ ok: boolean }>(`/api/admin/books/${id}?confirm=true`, {
    method: "DELETE",
  });

export const reorderAdminBooks = (
  items: { id: string; display_order: number }[]
) => apiFetch<{ ok: boolean }>("/api/admin/books/reorder", jsonInit("PUT", { items }));

// Projects
export const fetchAdminProjects = (params?: {
  status?: string;
  devStatus?: string;
  category?: string;
  q?: string;
}) => {
  const qs = new URLSearchParams();
  if (params?.status && params.status !== "all") qs.set("status", params.status);
  if (params?.devStatus) qs.set("dev_status", params.devStatus);
  if (params?.category) qs.set("category", params.category);
  if (params?.q?.trim()) qs.set("q", params.q.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<{ items: ProjectRecord[] }>(`/api/admin/projects${suffix}`);
};

export const createAdminProject = (input: ProjectInput) =>
  apiFetch<{ item: ProjectRecord }>("/api/admin/projects", jsonInit("POST", input));

export const updateAdminProject = (id: string, input: ProjectInput) =>
  apiFetch<{ item: ProjectRecord }>(
    `/api/admin/projects/${id}`,
    jsonInit("PUT", input)
  );

export const duplicateAdminProject = (id: string) =>
  apiFetch<{ item: ProjectRecord }>(`/api/admin/projects/${id}/duplicate`, {
    method: "POST",
  });

export const setAdminProjectStatus = (
  id: string,
  action: "publish" | "draft" | "archive"
) =>
  apiFetch<{ item: ProjectRecord }>(`/api/admin/projects/${id}/${action}`, {
    method: "POST",
  });

export const deleteAdminProject = (id: string) =>
  apiFetch<{ ok: boolean }>(`/api/admin/projects/${id}?confirm=true`, {
    method: "DELETE",
  });

export const reorderAdminProjects = (
  items: { id: string; display_order: number }[]
) =>
  apiFetch<{ ok: boolean }>(
    "/api/admin/projects/reorder",
    jsonInit("PUT", { items })
  );

// Skills
export const fetchAdminSkills = (params?: {
  status?: string;
  visibility?: string;
  category?: string;
  q?: string;
}) => {
  const qs = new URLSearchParams();
  if (params?.status && params.status !== "all") qs.set("status", params.status);
  if (params?.visibility && params.visibility !== "all")
    qs.set("visibility", params.visibility);
  if (params?.category) qs.set("category", params.category);
  if (params?.q?.trim()) qs.set("q", params.q.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<{ items: SkillRecord[] }>(`/api/admin/skills${suffix}`);
};

export const createAdminSkill = (input: SkillInput) =>
  apiFetch<{ item: SkillRecord }>("/api/admin/skills", jsonInit("POST", input));

export const updateAdminSkill = (id: string, input: SkillInput) =>
  apiFetch<{ item: SkillRecord }>(`/api/admin/skills/${id}`, jsonInit("PUT", input));

export const duplicateAdminSkill = (id: string) =>
  apiFetch<{ item: SkillRecord }>(`/api/admin/skills/${id}/duplicate`, {
    method: "POST",
  });

export const setAdminSkillStatus = (
  id: string,
  action: "publish" | "draft" | "archive"
) =>
  apiFetch<{ item: SkillRecord }>(`/api/admin/skills/${id}/${action}`, {
    method: "POST",
  });

export const deleteAdminSkill = (id: string) =>
  apiFetch<{ ok: boolean }>(`/api/admin/skills/${id}?confirm=true`, {
    method: "DELETE",
  });

export const reorderAdminSkills = (
  items: { id: string; display_order: number }[]
) =>
  apiFetch<{ ok: boolean }>("/api/admin/skills/reorder", jsonInit("PUT", { items }));

// Professional Profiles
export const fetchAdminProfiles = () =>
  apiFetch<{ items: ProfessionalProfileRecord[] }>("/api/admin/profiles");

export const createAdminProfile = (input: ProfessionalProfileInput) =>
  apiFetch<{ item: ProfessionalProfileRecord }>(
    "/api/admin/profiles",
    jsonInit("POST", input)
  );

export const updateAdminProfile = (id: string, input: ProfessionalProfileInput) =>
  apiFetch<{ item: ProfessionalProfileRecord }>(
    `/api/admin/profiles/${id}`,
    jsonInit("PUT", input)
  );

export const deleteAdminProfile = (id: string) =>
  apiFetch<{ ok: boolean }>(`/api/admin/profiles/${id}?confirm=true`, {
    method: "DELETE",
  });

// Media
export const fetchAdminMedia = (params?: {
  entityType?: string;
  includeArchived?: boolean;
}) => {
  const qs = new URLSearchParams();
  if (params?.entityType && params.entityType !== "all") {
    qs.set("entity_type", params.entityType);
  }
  if (params?.includeArchived) {
    qs.set("include_archived", "true");
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<{ items: MediaAssetRecord[] }>(`/api/admin/media${suffix}`);
};

export const uploadAdminMedia = (
  file: File,
  options?: { entityType?: string; entityId?: string; altText?: string }
) => {
  const form = new FormData();
  form.append("file", file);
  if (options?.entityType) form.append("entity_type", options.entityType);
  if (options?.entityId) form.append("entity_id", options.entityId);
  if (options?.altText) form.append("alt_text", options.altText);
  return apiFetch<{ item: MediaAssetRecord }>("/api/admin/media/upload", {
    method: "POST",
    body: form,
  });
};

export const replaceAdminMedia = (
  id: string,
  file: File,
  altText?: string
) => {
  const form = new FormData();
  form.append("file", file);
  if (altText !== undefined) form.append("alt_text", altText);
  return apiFetch<{ item: MediaAssetRecord }>(`/api/admin/media/${id}/replace`, {
    method: "PUT",
    body: form,
  });
};

export const patchAdminMedia = (
  id: string,
  payload: { alt_text?: string; entity_type?: string }
) =>
  apiFetch<{ item: MediaAssetRecord }>(
    `/api/admin/media/${id}`,
    jsonInit("PATCH", payload)
  );

export const archiveAdminMedia = (id: string) =>
  apiFetch<{ ok: boolean }>(`/api/admin/media/${id}/archive`, {
    method: "POST",
  });

export const deleteAdminMedia = (id: string) =>
  apiFetch<{ ok: boolean }>(`/api/admin/media/${id}?confirm=true`, {
    method: "DELETE",
  });

// Settings
export const fetchAdminSettings = () =>
  apiFetch<{ items: SiteSettingRecord[] }>("/api/admin/settings");

export const saveAdminSettings = (
  settings: { key: string; value: string }[]
) =>
  apiFetch<{ items: SiteSettingRecord[] }>(
    "/api/admin/settings",
    jsonInit("PUT", { settings })
  );

// Messages & Feedback
export const fetchAdminMessages = (status?: string) => {
  const suffix = status && status !== "all" ? `?status=${encodeURIComponent(status)}` : "";
  return apiFetch<{ items: ContactSubmissionRecord[] }>(`/api/admin/messages${suffix}`);
};

export const patchAdminMessageStatus = (
  id: string,
  status: "new" | "read" | "replied" | "archived"
) => apiFetch<{ ok: boolean }>(`/api/admin/messages/${id}`, jsonInit("PATCH", { status }));

export const fetchAdminFeedback = (status?: string) => {
  const suffix = status && status !== "all" ? `?status=${encodeURIComponent(status)}` : "";
  return apiFetch<{ items: ProjectFeedbackRecord[] }>(`/api/admin/feedback${suffix}`);
};

export const patchAdminFeedbackStatus = (
  id: string,
  status: "new" | "reviewed" | "archived"
) => apiFetch<{ ok: boolean }>(`/api/admin/feedback/${id}`, jsonInit("PATCH", { status }));
