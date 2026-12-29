import { z } from "zod";
import {
  CONTACT_CATEGORIES,
  PROJECT_DEV_STATUSES,
  PUBLICATION_STATUSES,
} from "../constants/brand";

export const safeUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (val) => {
      if (val === "") return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Must be a valid http(s) URL" }
  );

export const slugSchema = z
  .string()
  .trim()
  .min(1, "Slug is required")
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase letters, numbers, and hyphens");

export const optionalDateSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || /^\d{4}-\d{2}-\d{2}$/.test(val),
    { message: "Date must be YYYY-MM-DD" }
  )
  .nullable()
  .optional()
  .transform((val) => (val === "" ? null : val ?? null));

export const mediaRefItemSchema = z.object({
  media_id: z.string().min(1),
  caption: z.string().max(400).default(""),
  alt_text: z.string().max(300).default(""),
});

export const categoryInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  slug: slugSchema.optional(),
  description: z.string().trim().max(500).default(""),
  display_order: z.number().int().min(0).max(10000).default(0),
});

export const bookInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  subtitle: z.string().trim().max(300).default(""),
  slug: slugSchema.optional(),
  short_description: z.string().trim().max(600).default(""),
  full_description: z.string().trim().max(20000).default(""),
  cover_media_id: z.string().trim().min(1).nullable().optional().default(null),
  gallery: z.array(mediaRefItemSchema).max(30).default([]),
  interior_previews: z.array(mediaRefItemSchema).max(30).default([]),
  age_range: z.string().trim().max(100).default(""),
  category_ids: z.array(z.string().min(1)).max(20).default([]),
  learning_objectives: z.array(z.string().trim().min(1).max(300)).max(30).default([]),
  activity_highlights: z.array(z.string().trim().min(1).max(300)).max(30).default([]),
  format: z.string().trim().max(120).default(""),
  amazon_url: safeUrlSchema.default(""),
  landing_page_url: safeUrlSchema.default(""),
  publication_date: optionalDateSchema,
  featured: z.boolean().default(false),
  display_order: z.number().int().min(0).max(10000).default(0),
  publication_status: z.enum(PUBLICATION_STATUSES).default("draft"),
  seo_title: z.string().trim().max(160).default(""),
  seo_description: z.string().trim().max(320).default(""),
  social_media_id: z.string().trim().min(1).nullable().optional().default(null),
});

export const projectImageInputSchema = z.object({
  media_id: z.string().min(1),
  caption: z.string().trim().max(400).default(""),
  alt_text: z.string().trim().max(300).default(""),
  is_primary: z.boolean().default(false),
  display_order: z.number().int().min(0).max(10000).default(0),
});

export const projectInputSchema = z.object({
  name: z.string().trim().min(1, "Project name is required").max(200),
  slug: slugSchema.optional(),
  short_description: z.string().trim().max(600).default(""),
  full_description: z.string().trim().max(20000).default(""),
  problem: z.string().trim().max(8000).default(""),
  product_approach: z.string().trim().max(8000).default(""),
  key_features: z.array(z.string().trim().min(1).max(300)).max(30).default([]),
  tech_stack: z.array(z.string().trim().min(1).max(80)).max(40).default([]),
  category_id: z.string().trim().min(1).nullable().optional().default(null),
  cover_media_id: z.string().trim().min(1).nullable().optional().default(null),
  images: z.array(projectImageInputSchema).max(30).default([]),
  skill_ids: z.array(z.string().min(1)).max(40).default([]),
  live_url: safeUrlSchema.default(""),
  github_url: safeUrlSchema.default(""),
  documentation_url: safeUrlSchema.default(""),
  development_status: z.enum(PROJECT_DEV_STATUSES).default("concept"),
  start_date: optionalDateSchema,
  update_date: optionalDateSchema,
  featured: z.boolean().default(false),
  display_order: z.number().int().min(0).max(10000).default(0),
  publication_status: z.enum(PUBLICATION_STATUSES).default("draft"),
  seo_title: z.string().trim().max(160).default(""),
  seo_description: z.string().trim().max(320).default(""),
  social_media_id: z.string().trim().min(1).nullable().optional().default(null),
});

export const skillInputSchema = z.object({
  name: z.string().trim().min(1, "Skill name is required").max(160),
  slug: slugSchema.optional(),
  category_id: z.string().trim().min(1).nullable().optional().default(null),
  description: z.string().trim().max(4000).default(""),
  supporting_evidence: z.string().trim().max(4000).default(""),
  related_experience: z.string().trim().max(4000).default(""),
  proficiency_label: z.string().trim().max(80).default(""),
  project_ids: z.array(z.string().min(1)).max(40).default([]),
  visibility: z.enum(["public", "hidden"]).default("public"),
  featured: z.boolean().default(false),
  display_order: z.number().int().min(0).max(10000).default(0),
  publication_status: z.enum(PUBLICATION_STATUSES).default("draft"),
});

export function normalizeSectionKey(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/_{2,}/g, "_")
    .replace(/^[-_]+|[-_]+$/g, "")
    .slice(0, 120);
}

export const sectionKeySchema = z
  .string()
  .trim()
  .transform((val) => normalizeSectionKey(val))
  .pipe(
    z
      .string()
      .min(1, "Section key must contain at least one letter or number")
      .max(120)
      .regex(
        /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/,
        "Section key must use lowercase letters, numbers, hyphens, or underscores"
      )
  );

export const professionalProfileInputSchema = z.object({
  section_key: sectionKeySchema,
  title: z.string().trim().min(1, "Title is required").max(200),
  content: z.string().trim().max(20000).default(""),
  metadata: z.record(z.string(), z.unknown()).default({}),
  is_placeholder: z.boolean().default(false),
  visibility: z.enum(["public", "hidden"]).default("hidden"),
  display_order: z.number().int().min(0).max(10000).default(0),
  publication_status: z.enum(PUBLICATION_STATUSES).default("draft"),
});

export const reorderInputSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        display_order: z.number().int().min(0).max(10000),
      })
    )
    .min(1)
    .max(500),
});

export const mediaMetaUpdateSchema = z.object({
  alt_text: z.string().trim().max(300).optional(),
  entity_type: z
    .enum(["book", "project", "profile", "site", "general"])
    .optional(),
  entity_id: z.string().trim().max(120).nullable().optional(),
});

export const siteSettingsUpdateSchema = z.object({
  settings: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(120).regex(/^[a-z0-9_]+$/),
        value: z.string().max(10000),
        value_type: z.enum(["string", "json", "boolean"]).optional(),
        description: z.string().max(400).optional(),
        is_public: z.boolean().optional(),
      })
    )
    .min(1)
    .max(100),
});

export const contactMessagePatchSchema = z.object({
  status: z.enum(["new", "read", "replied", "archived"]),
});

export const projectFeedbackPatchSchema = z.object({
  status: z.enum(["new", "reviewed", "archived"]),
});

export const contactSubmissionInputSchema = z.object({
  name: z.string().trim().min(2, "Please provide your name").max(160),
  email: z.string().trim().email("Please enter a valid email address").max(254),
  organization: z.string().trim().max(200).default(""),
  category: z.enum(CONTACT_CATEGORIES),
  subject: z.string().trim().max(200).default(""),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(5000),
  project_id: z.string().trim().min(1).nullable().optional().default(null),
  source_attribution: z.string().trim().max(80).default(""),
  turnstile_token: z.string().trim().optional().default(""),
});

export function toSlug(input: string): string {
  const normalized = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
  return normalized || `item-${Date.now()}`;
}

export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type BookInput = z.infer<typeof bookInputSchema>;
export type ProjectInput = z.infer<typeof projectInputSchema>;
export type SkillInput = z.infer<typeof skillInputSchema>;
export type ProfessionalProfileInput = z.infer<typeof professionalProfileInputSchema>;
export type ReorderInput = z.infer<typeof reorderInputSchema>;
export type MediaMetaUpdateInput = z.infer<typeof mediaMetaUpdateSchema>;
export type SiteSettingsUpdateInput = z.infer<typeof siteSettingsUpdateSchema>;
export type ContactSubmissionInput = z.infer<typeof contactSubmissionInputSchema>;
