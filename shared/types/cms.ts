import type {
  ContactCategory,
  ProjectDevStatus,
  PublicationStatus,
} from "../constants/brand";

export interface MediaAssetRecord {
  id: string;
  object_key: string;
  url: string;
  original_filename: string;
  mime_type: string;
  file_extension: string;
  byte_size: number;
  width: number | null;
  height: number | null;
  alt_text: string;
  entity_type: "book" | "project" | "profile" | "site" | "general";
  entity_id: string | null;
  uploaded_by: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface MediaRefItem {
  media_id: string;
  url?: string;
  caption: string;
  alt_text: string;
}

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface BookRecord {
  id: string;
  title: string;
  subtitle: string;
  slug: string;
  short_description: string;
  full_description: string;
  cover_media_id: string | null;
  cover_url: string | null;
  gallery: MediaRefItem[];
  interior_previews: MediaRefItem[];
  age_range: string;
  categories: CategoryRecord[];
  category_ids: string[];
  learning_objectives: string[];
  activity_highlights: string[];
  format: string;
  amazon_url: string;
  landing_page_url: string;
  publication_date: string | null;
  featured: boolean;
  display_order: number;
  publication_status: PublicationStatus;
  seo_title: string;
  seo_description: string;
  social_media_id: string | null;
  social_image_url: string | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  archived_at: string | null;
}

export interface ProjectImageRecord {
  id: string;
  project_id: string;
  media_id: string;
  url: string;
  caption: string;
  alt_text: string;
  is_primary: boolean;
  display_order: number;
  created_at: string;
}

export interface RelatedSkillSummary {
  id: string;
  name: string;
  slug: string;
  category_name: string | null;
}

export interface RelatedProjectSummary {
  id: string;
  name: string;
  slug: string;
  development_status: ProjectDevStatus;
  publication_status: PublicationStatus;
}

export interface ProjectRecord {
  id: string;
  name: string;
  slug: string;
  short_description: string;
  full_description: string;
  problem: string;
  product_approach: string;
  key_features: string[];
  tech_stack: string[];
  category_id: string | null;
  category: CategoryRecord | null;
  cover_media_id: string | null;
  cover_url: string | null;
  images: ProjectImageRecord[];
  skills: RelatedSkillSummary[];
  skill_ids: string[];
  live_url: string;
  github_url: string;
  documentation_url: string;
  development_status: ProjectDevStatus;
  start_date: string | null;
  update_date: string | null;
  featured: boolean;
  display_order: number;
  publication_status: PublicationStatus;
  seo_title: string;
  seo_description: string;
  social_media_id: string | null;
  social_image_url: string | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  archived_at: string | null;
}

export interface SkillRecord {
  id: string;
  name: string;
  slug: string;
  category_id: string | null;
  category: CategoryRecord | null;
  description: string;
  supporting_evidence: string;
  related_experience: string;
  proficiency_label: string;
  related_projects: RelatedProjectSummary[];
  project_ids: string[];
  visibility: "public" | "hidden";
  featured: boolean;
  display_order: number;
  publication_status: PublicationStatus;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  archived_at: string | null;
}

export interface ProfessionalProfileRecord {
  id: string;
  section_key: string;
  title: string;
  content: string;
  metadata: Record<string, unknown>;
  is_placeholder: boolean;
  visibility: "public" | "hidden";
  display_order: number;
  publication_status: PublicationStatus;
  created_at: string;
  updated_at: string;
}

export interface SiteSettingRecord {
  key: string;
  value: string;
  value_type: "string" | "json" | "boolean";
  description: string;
  is_public: boolean;
  updated_at: string;
  updated_by: string;
}

export interface ContactSubmissionRecord {
  id: string;
  name: string;
  email: string;
  organization: string;
  category: ContactCategory;
  subject: string;
  message: string;
  source_attribution: string;
  status: "new" | "read" | "replied" | "archived";
  email_delivery_status: "pending" | "sent" | "failed" | "skipped";
  email_provider_id: string;
  email_error: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectFeedbackRecord {
  id: string;
  project_id: string | null;
  project_name: string | null;
  contact_submission_id: string | null;
  author_name: string;
  author_email: string;
  feedback_type: string;
  message: string;
  status: "new" | "reviewed" | "archived";
  created_at: string;
  updated_at: string;
}

export interface PublicOverviewResponse {
  settings: Record<string, string>;
  featuredBooks: BookRecord[];
  featuredProjects: ProjectRecord[];
  featuredSkills: SkillRecord[];
  profiles: ProfessionalProfileRecord[];
  counts: {
    books: number;
    projects: number;
    skills: number;
  };
}
