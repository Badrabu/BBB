import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Layers,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import type {
  CategoryRecord,
  ProfessionalProfileRecord,
  ProjectRecord,
  SkillRecord,
} from "@shared/types/cms";
import type { ProfessionalProfileInput, SkillInput } from "@shared/schemas/cms";
import {
  PUBLICATION_STATUSES,
  type PublicationStatus,
} from "@shared/constants/brand";
import {
  createAdminProfile,
  createAdminSkill,
  deleteAdminProfile,
  deleteAdminSkill,
  duplicateAdminSkill,
  fetchAdminCategories,
  fetchAdminProfiles,
  fetchAdminProjects,
  fetchAdminSkills,
  reorderAdminSkills,
  setAdminSkillStatus,
  updateAdminProfile,
  updateAdminSkill,
} from "@/lib/adminApi";
import { usePageMeta } from "@/lib/seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { CategoryManager } from "@/components/admin/CategoryManager";

function emptySkillForm(nextOrder: number): SkillInput {
  return {
    name: "",
    slug: undefined,
    category_id: null,
    description: "",
    supporting_evidence: "",
    related_experience: "",
    proficiency_label: "",
    project_ids: [],
    visibility: "public",
    featured: false,
    display_order: nextOrder,
    publication_status: "draft",
  };
}

function recordToSkillForm(skill: SkillRecord): SkillInput {
  return {
    name: skill.name,
    slug: skill.slug,
    category_id: skill.category_id,
    description: skill.description,
    supporting_evidence: skill.supporting_evidence,
    related_experience: skill.related_experience,
    proficiency_label: skill.proficiency_label,
    project_ids: skill.project_ids,
    visibility: skill.visibility,
    featured: skill.featured,
    display_order: skill.display_order,
    publication_status: skill.publication_status,
  };
}

function emptyProfileForm(nextOrder: number): ProfessionalProfileInput {
  return {
    section_key: "",
    title: "",
    content: "",
    metadata: {},
    is_placeholder: false,
    visibility: "hidden",
    display_order: nextOrder,
    publication_status: "draft",
  };
}

export function AdminExpertisePage() {
  usePageMeta({
    title: "Expertise Manager",
    canonicalPath: "/admin/expertise",
    noIndex: true,
  });

  const [activeTab, setActiveTab] = useState<"skills" | "profiles">("skills");
  const [skills, setSkills] = useState<SkillRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [profiles, setProfiles] = useState<ProfessionalProfileRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Skill modal
  const [skillModalOpen, setSkillModalOpen] = useState(false);
  const [editingSkillId, setEditingSkillId] = useState<string | null>(null);
  const [skillForm, setSkillForm] = useState<SkillInput>(() => emptySkillForm(0));
  const [savingSkill, setSavingSkill] = useState(false);

  // Profile modal
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [profileForm, setProfileForm] = useState<ProfessionalProfileInput>(() =>
    emptyProfileForm(0)
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [deleteSkillTarget, setDeleteSkillTarget] = useState<SkillRecord | null>(null);
  const [deleteProfileTarget, setDeleteProfileTarget] =
    useState<ProfessionalProfileRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [skillsRes, catsRes, projRes, profRes] = await Promise.all([
        fetchAdminSkills({ status: statusFilter, q: searchQuery }),
        fetchAdminCategories("skill-categories"),
        fetchAdminProjects(),
        fetchAdminProfiles(),
      ]);
      setSkills(skillsRes.items);
      setCategories(catsRes.items);
      setProjects(projRes.items);
      setProfiles(profRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load expertise data.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveSkill = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSkill(true);
    setError(null);
    setNotice(null);
    try {
      const payload: SkillInput = {
        ...skillForm,
        slug: skillForm.slug?.trim() ? skillForm.slug.trim() : undefined,
      };
      if (editingSkillId) {
        await updateAdminSkill(editingSkillId, payload);
        setNotice("Skill updated.");
      } else {
        await createAdminSkill(payload);
        setNotice("Skill created.");
      }
      setSkillModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSavingSkill(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setError(null);
    setNotice(null);
    try {
      const payload: ProfessionalProfileInput = {
        ...profileForm,
        section_key: profileForm.section_key.trim() || profileForm.title.trim(),
      };
      if (editingProfileId) {
        await updateAdminProfile(editingProfileId, payload);
        setNotice("Profile section updated.");
      } else {
        await createAdminProfile(payload);
        setNotice("Profile section created.");
      }
      setProfileModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Profile save failed.");
    } finally {
      setSavingProfile(false);
    }
  };

  const applySkillReorder = async (nextList: SkillRecord[]) => {
    setSkills(nextList);
    try {
      await reorderAdminSkills(
        nextList.map((s, idx) => ({ id: s.id, display_order: idx }))
      );
      setNotice("Skill order saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reorder failed.");
      await loadData();
    }
  };

  const moveSkill = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= skills.length) return;
    const copy = [...skills];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    applySkillReorder(copy);
  };

  const handleDropSkill = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    const from = skills.findIndex((s) => s.id === draggedId);
    const to = skills.findIndex((s) => s.id === targetId);
    if (from === -1 || to === -1) return;
    const copy = [...skills];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    setDraggedId(null);
    applySkillReorder(copy);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-silver pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-forest">
            Admin · The Expertise
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">
            Expertise & Profile Manager
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Document evidence-based skills (no invented numeric scores) and manage
            verified professional profile sections.
          </p>
        </div>

        <div className="flex gap-2">
          {activeTab === "skills" ? (
            <Button
              type="button"
              onClick={() => {
                setEditingSkillId(null);
                setSkillForm(emptySkillForm(skills.length));
                setSkillModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Skill</span>
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => {
                setEditingProfileId(null);
                setProfileForm(emptyProfileForm(profiles.length));
                setProfileModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Profile Section</span>
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-silver pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("skills")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 font-mono text-xs uppercase tracking-wider transition-colors ${
            activeTab === "skills"
              ? "bg-ink text-ivory"
              : "bg-pure text-navy hover:bg-secondary"
          }`}
        >
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Skills ({skills.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("profiles")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 font-mono text-xs uppercase tracking-wider transition-colors ${
            activeTab === "profiles"
              ? "bg-ink text-ivory"
              : "bg-pure text-navy hover:bg-secondary"
          }`}
        >
          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Professional Profile ({profiles.length})</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="rounded-lg border border-forest/30 bg-forest/10 px-4 py-3 text-sm text-forest"
        >
          {notice}
        </div>
      )}

      {activeTab === "skills" ? (
        <div className="space-y-6">
          <CategoryManager
            kind="skill-categories"
            title="Skill Categories"
            categories={categories}
            onChanged={loadData}
          />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search skills or evidence..."
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {["all", ...PUBLICATION_STATUSES].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`cursor-pointer rounded-md border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                    statusFilter === st
                      ? "border-ink bg-ink text-ivory"
                      : "border-silver bg-pure text-navy/75 hover:border-ink/40"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="text-sm text-muted-foreground">Loading skills...</p>
          ) : skills.length === 0 ? (
            <div className="rounded-xl border border-dashed border-silver bg-pure/70 p-12 text-center">
              <Layers className="mx-auto h-8 w-8 text-silver" aria-hidden="true" />
              <p className="mt-3 font-display text-base font-semibold text-ink">
                No skills documented yet
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Add verified skills with supporting evidence and related projects.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {skills.map((skill, idx) => (
                <div
                  key={skill.id}
                  draggable
                  onDragStart={() => setDraggedId(skill.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropSkill(skill.id)}
                  className="flex flex-col gap-4 rounded-xl border border-silver bg-pure p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="cursor-grab text-muted-foreground">
                      <GripVertical className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-base font-bold text-ink">
                          {skill.name}
                        </h2>
                        <Badge
                          variant={
                            skill.publication_status === "published"
                              ? "forest"
                              : skill.publication_status === "archived"
                                ? "muted"
                                : "amber"
                          }
                        >
                          {skill.publication_status}
                        </Badge>
                        {skill.visibility === "hidden" && (
                          <Badge variant="outline">Hidden</Badge>
                        )}
                        {skill.proficiency_label && (
                          <Badge variant="secondary">{skill.proficiency_label}</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {skill.category?.name ?? "Uncategorized"}
                        {skill.related_projects.length > 0
                          ? ` · ${skill.related_projects.length} linked project(s)`
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={idx === 0}
                      onClick={() => moveSkill(idx, -1)}
                      aria-label="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={idx === skills.length - 1}
                      onClick={() => moveSkill(idx, 1)}
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Toggle visibility"
                      onClick={async () => {
                        await updateAdminSkill(skill.id, {
                          ...recordToSkillForm(skill),
                          visibility:
                            skill.visibility === "public" ? "hidden" : "public",
                        });
                        await loadData();
                      }}
                    >
                      {skill.visibility === "public" ? (
                        <Eye className="h-4 w-4 text-forest" />
                      ) : (
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Toggle featured"
                      onClick={async () => {
                        await updateAdminSkill(skill.id, {
                          ...recordToSkillForm(skill),
                          featured: !skill.featured,
                        });
                        await loadData();
                      }}
                    >
                      <Star
                        className={`h-4 w-4 ${skill.featured ? "fill-amber text-amber" : "text-muted-foreground"}`}
                      />
                    </Button>
                    {skill.publication_status !== "published" ? (
                      <Button
                        type="button"
                        variant="forest"
                        size="sm"
                        onClick={async () => {
                          await setAdminSkillStatus(skill.id, "publish");
                          await loadData();
                        }}
                      >
                        Publish
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          await setAdminSkillStatus(skill.id, "draft");
                          await loadData();
                        }}
                      >
                        Unpublish
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingSkillId(skill.id);
                        setSkillForm(recordToSkillForm(skill));
                        setSkillModalOpen(true);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Duplicate skill"
                      onClick={async () => {
                        await duplicateAdminSkill(skill.id);
                        setNotice("Created draft duplicate skill.");
                        await loadData();
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    {skill.publication_status !== "archived" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Archive skill"
                        onClick={async () => {
                          await setAdminSkillStatus(skill.id, "archive");
                          await loadData();
                        }}
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Delete skill"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeleteSkillTarget(skill)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {profiles.map((profile) => (
            <div
              key={profile.id}
              className="flex flex-col gap-4 rounded-xl border border-silver bg-pure p-5 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-ink">
                    {profile.title}
                  </h2>
                  <Badge variant="muted">{profile.section_key}</Badge>
                  {profile.is_placeholder && (
                    <Badge variant="amber">Owner Placeholder</Badge>
                  )}
                  <Badge
                    variant={
                      profile.publication_status === "published" &&
                      profile.visibility === "public" &&
                      !profile.is_placeholder
                        ? "forest"
                        : "outline"
                    }
                  >
                    {profile.publication_status} · {profile.visibility}
                  </Badge>
                </div>
                <p className="max-w-2xl text-sm text-muted-foreground">
                  {profile.content ||
                    "Empty placeholder — edit with verified information, unmark placeholder, and publish when ready."}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditingProfileId(profile.id);
                    setProfileForm({
                      section_key: profile.section_key,
                      title: profile.title,
                      content: profile.content,
                      metadata: profile.metadata,
                      is_placeholder: profile.is_placeholder,
                      visibility: profile.visibility,
                      display_order: profile.display_order,
                      publication_status: profile.publication_status,
                    });
                    setProfileModalOpen(true);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleteProfileTarget(profile)}
                  aria-label="Delete profile section"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Skill Modal */}
      {skillModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Skill"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleSaveSkill}
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-silver bg-pure shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-silver px-6 py-4">
              <h2 className="font-display text-xl font-bold text-ink">
                {editingSkillId ? "Edit Skill" : "Create Skill"}
              </h2>
              <button
                type="button"
                onClick={() => setSkillModalOpen(false)}
                className="cursor-pointer rounded p-1 hover:bg-secondary"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Skill Name *
                  </label>
                  <Input
                    required
                    value={skillForm.name}
                    onChange={(e) =>
                      setSkillForm({ ...skillForm, name: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Category
                  </label>
                  <select
                    value={skillForm.category_id ?? ""}
                    onChange={(e) =>
                      setSkillForm({
                        ...skillForm,
                        category_id: e.target.value || null,
                      })
                    }
                    className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-xs uppercase tracking-wider">
                  Verified Descriptive Proficiency Label (Optional — no numeric scores)
                </label>
                <Input
                  value={skillForm.proficiency_label}
                  onChange={(e) =>
                    setSkillForm({
                      ...skillForm,
                      proficiency_label: e.target.value,
                    })
                  }
                  placeholder="e.g. Production experience, Working knowledge (leave blank if unverified)"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-xs uppercase tracking-wider">
                  Description
                </label>
                <Textarea
                  rows={3}
                  value={skillForm.description}
                  onChange={(e) =>
                    setSkillForm({ ...skillForm, description: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-xs uppercase tracking-wider">
                  Supporting Evidence
                </label>
                <Textarea
                  rows={3}
                  value={skillForm.supporting_evidence}
                  onChange={(e) =>
                    setSkillForm({
                      ...skillForm,
                      supporting_evidence: e.target.value,
                    })
                  }
                  placeholder="Concrete projects, deliverables, or artifacts demonstrating this capability..."
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-xs uppercase tracking-wider">
                  Related Experience
                </label>
                <Textarea
                  rows={2}
                  value={skillForm.related_experience}
                  onChange={(e) =>
                    setSkillForm({
                      ...skillForm,
                      related_experience: e.target.value,
                    })
                  }
                />
              </div>

              {projects.length > 0 && (
                <div className="space-y-2">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Related Workshop Projects
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {projects.map((p) => {
                      const selected = skillForm.project_ids.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            setSkillForm({
                              ...skillForm,
                              project_ids: selected
                                ? skillForm.project_ids.filter((id) => id !== p.id)
                                : [...skillForm.project_ids, p.id],
                            })
                          }
                          className={`cursor-pointer rounded-md border px-3 py-1.5 font-mono text-xs ${
                            selected
                              ? "border-ink bg-ink text-ivory"
                              : "border-silver bg-ivory text-navy"
                          }`}
                        >
                          {p.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid gap-4 rounded-lg border border-silver bg-ivory/60 p-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Publication Status
                  </label>
                  <select
                    value={skillForm.publication_status}
                    onChange={(e) =>
                      setSkillForm({
                        ...skillForm,
                        publication_status: e.target.value as PublicationStatus,
                      })
                    }
                    className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                  >
                    {PUBLICATION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Visibility
                  </label>
                  <select
                    value={skillForm.visibility}
                    onChange={(e) =>
                      setSkillForm({
                        ...skillForm,
                        visibility: e.target.value as "public" | "hidden",
                      })
                    }
                    className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                  >
                    <option value="public">Public</option>
                    <option value="hidden">Hidden</option>
                  </select>
                </div>
                <label className="flex cursor-pointer items-center gap-2 self-end pb-2 text-sm font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={skillForm.featured}
                    onChange={(e) =>
                      setSkillForm({ ...skillForm, featured: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-silver"
                  />
                  <span>Core / Featured</span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-silver px-6 py-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSkillModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingSkill}>
                {savingSkill ? "Saving..." : "Save skill"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Profile Modal */}
      {profileModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Profile Section"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleSaveProfile}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-silver bg-pure shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-silver px-6 py-4">
              <h2 className="font-display text-xl font-bold text-ink">
                {editingProfileId ? "Edit Profile Section" : "New Profile Section"}
              </h2>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="cursor-pointer rounded p-1 hover:bg-secondary"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
                >
                  {error}
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Heading Title *
                  </label>
                  <Input
                    required
                    value={profileForm.title}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, title: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Section Key (auto-formatted)
                  </label>
                  <Input
                    value={profileForm.section_key}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, section_key: e.target.value })
                    }
                    placeholder="e.g. collaboration_note"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-xs uppercase tracking-wider">
                  Verified Content
                </label>
                <Textarea
                  rows={6}
                  value={profileForm.content}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, content: e.target.value })
                  }
                />
              </div>

              <div className="grid gap-4 rounded-lg border border-silver bg-ivory/60 p-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Publication Status
                  </label>
                  <select
                    value={profileForm.publication_status}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        publication_status: e.target.value as PublicationStatus,
                      })
                    }
                    className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                  >
                    {PUBLICATION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Visibility
                  </label>
                  <select
                    value={profileForm.visibility}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        visibility: e.target.value as "public" | "hidden",
                      })
                    }
                    className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                  >
                    <option value="public">Public</option>
                    <option value="hidden">Hidden</option>
                  </select>
                </div>
                <label className="flex cursor-pointer items-center gap-2 self-end pb-2 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={profileForm.is_placeholder}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        is_placeholder: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-silver"
                  />
                  <span>Still placeholder</span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-silver px-6 py-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setProfileModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? "Saving..." : "Save profile section"}
              </Button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteSkillTarget)}
        title="Permanently delete skill?"
        description={`Deleting "${deleteSkillTarget?.name ?? ""}" cannot be undone. Consider archiving or marking it hidden instead.`}
        onConfirm={async () => {
          if (!deleteSkillTarget) return;
          setDeleting(true);
          try {
            await deleteAdminSkill(deleteSkillTarget.id);
            setDeleteSkillTarget(null);
            await loadData();
          } finally {
            setDeleting(false);
          }
        }}
        onCancel={() => setDeleteSkillTarget(null)}
        loading={deleting}
      />

      <ConfirmDialog
        open={Boolean(deleteProfileTarget)}
        title="Permanently delete profile section?"
        description={`Delete "${deleteProfileTarget?.title ?? ""}" permanently?`}
        onConfirm={async () => {
          if (!deleteProfileTarget) return;
          setDeleting(true);
          try {
            await deleteAdminProfile(deleteProfileTarget.id);
            setDeleteProfileTarget(null);
            await loadData();
          } finally {
            setDeleting(false);
          }
        }}
        onCancel={() => setDeleteProfileTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
