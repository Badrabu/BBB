export const BRAND = {
  name: "BUILT BY BADRDEEN",
  headline: "Ideas are good. Building is better.",
  supportingStatement: "Books, technology and people building what comes next.",
} as const;

export const MAIN_NAV = [
  {
    label: "THE LIBRARY",
    path: "/library",
    summary: "Published children's books and stories.",
  },
  {
    label: "THE WORKSHOP",
    path: "/workshop",
    summary: "Software applications, products and experiments.",
  },
  {
    label: "THE EXPERTISE",
    path: "/expertise",
    summary: "Professional profile, skills and verified work.",
  },
  {
    label: "COLLABORATE",
    path: "/collaborate",
    summary: "Building in data or AI — projects and collaboration.",
  },
  {
    label: "CONNECT",
    path: "/connect",
    summary: "Introductions, opportunities and contact.",
  },
] as const;

export const ADMIN_NAV = [
  { label: "Overview", path: "/admin" },
  { label: "Library", path: "/admin/library" },
  { label: "Workshop", path: "/admin/workshop" },
  { label: "Expertise", path: "/admin/expertise" },
  { label: "Messages", path: "/admin/messages" },
  { label: "Media", path: "/admin/media" },
  { label: "Settings", path: "/admin/settings" },
] as const;

export const PUBLICATION_STATUSES = [
  "draft",
  "published",
  "archived",
] as const;

export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];

export const PROJECT_DEV_STATUSES = [
  "concept",
  "in_development",
  "prototype",
  "deployed",
  "maintenance",
  "archived",
] as const;

export type ProjectDevStatus = (typeof PROJECT_DEV_STATUSES)[number];

export const PROJECT_DEV_STATUS_LABELS: Record<ProjectDevStatus, string> = {
  concept: "Concept",
  in_development: "In development",
  prototype: "Prototype",
  deployed: "Deployed",
  maintenance: "Maintenance",
  archived: "Archived",
};

export const CONTACT_CATEGORIES = [
  "general_introduction",
  "professional_opportunity",
  "hiring_or_collaboration",
  "book_enquiry",
  "project_feedback",
  "other",
] as const;

export type ContactCategory = (typeof CONTACT_CATEGORIES)[number];

export const CONTACT_CATEGORY_LABELS: Record<ContactCategory, string> = {
  general_introduction: "General introduction",
  professional_opportunity: "Professional opportunity",
  hiring_or_collaboration: "Hiring or collaboration",
  book_enquiry: "Book enquiry",
  project_feedback: "Project feedback",
  other: "Other",
};

export const ATTRIBUTION_SOURCES = [
  "car",
  "linkedin",
  "business-card",
  "book",
] as const;

export type AttributionSource = (typeof ATTRIBUTION_SOURCES)[number];
