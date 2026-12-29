import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  GripVertical,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import type { CategoryRecord, ProjectRecord, SkillRecord } from "@shared/types/cms";
import type { ProjectInput } from "@shared/schemas/cms";
import {
  PROJECT_DEV_STATUSES,
  PROJECT_DEV_STATUS_LABELS,
  PUBLICATION_STATUSES,
  type ProjectDevStatus,
  type PublicationStatus,
} from "@shared/constants/brand";
import {
  createAdminProject,
  deleteAdminProject,
  duplicateAdminProject,
  fetchAdminCategories,
  fetchAdminProjects,
  fetchAdminSkills,
  reorderAdminProjects,
  setAdminProjectStatus,
  updateAdminProject,
} from "@/lib/adminApi";
import { usePageMeta } from "@/lib/seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ProjectStatusBadge } from "@/components/public/StatusBadge";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { CategoryManager } from "@/components/admin/CategoryManager";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { StringListEditor } from "@/components/admin/StringListEditor";

function emptyProjectForm(nextOrder: number): ProjectInput {
  return {
    name: "",
    slug: undefined,
    short_description: "",
    full_description: "",
    problem: "",
    product_approach: "",
    key_features: [],
    tech_stack: [],
    category_id: null,
    cover_media_id: null,
    images: [],
    skill_ids: [],
    live_url: "",
    github_url: "",
    documentation_url: "",
    development_status: "concept",
    start_date: null,
    update_date: null,
    featured: false,
    display_order: nextOrder,
    publication_status: "draft",
    seo_title: "",
    seo_description: "",
    social_media_id: null,
  };
}

function recordToProjectForm(project: ProjectRecord): ProjectInput {
  return {
    name: project.name,
    slug: project.slug,
    short_description: project.short_description,
    full_description: project.full_description,
    problem: project.problem,
    product_approach: project.product_approach,
    key_features: project.key_features,
    tech_stack: project.tech_stack,
    category_id: project.category_id,
    cover_media_id: project.cover_media_id,
    images: project.images.map((img) => ({
      media_id: img.media_id,
      caption: img.caption,
      alt_text: img.alt_text,
      is_primary: img.is_primary,
      display_order: img.display_order,
    })),
    skill_ids: project.skill_ids,
    live_url: project.live_url,
    github_url: project.github_url,
    documentation_url: project.documentation_url,
    development_status: project.development_status,
    start_date: project.start_date,
    update_date: project.update_date,
    featured: project.featured,
    display_order: project.display_order,
    publication_status: project.publication_status,
    seo_title: project.seo_title,
    seo_description: project.seo_description,
    social_media_id: project.social_media_id,
  };
}

export function AdminWorkshopPage() {
  usePageMeta({
    title: "Workshop Manager",
    canonicalPath: "/admin/workshop",
    noIndex: true,
  });

  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [skills, setSkills] = useState<SkillRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [devStatusFilter, setDevStatusFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProjectInput>(() => emptyProjectForm(0));
  const [saving, setSaving] = useState(false);

  const [previewProject, setPreviewProject] = useState<ProjectRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [projRes, catsRes, skillsRes] = await Promise.all([
        fetchAdminProjects({
          status: statusFilter,
          devStatus: devStatusFilter || undefined,
          q: searchQuery,
        }),
        fetchAdminCategories("project-categories"),
        fetchAdminSkills(),
      ]);
      setProjects(projRes.items);
      setCategories(catsRes.items);
      setSkills(skillsRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load projects.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, devStatusFilter, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyProjectForm(projects.length));
    setEditorOpen(true);
  };

  const openEdit = (project: ProjectRecord) => {
    setEditingId(project.id);
    setForm(recordToProjectForm(project));
    setEditorOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const payload: ProjectInput = {
        ...form,
        slug: form.slug?.trim() ? form.slug.trim() : undefined,
      };
      if (editingId) {
        await updateAdminProject(editingId, payload);
        setNotice("Project updated.");
      } else {
        await createAdminProject(payload);
        setNotice("Project created.");
      }
      setEditorOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (
    id: string,
    action: "publish" | "draft" | "archive"
  ) => {
    setError(null);
    try {
      await setAdminProjectStatus(id, action);
      setNotice(`Project status updated (${action}).`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed.");
    }
  };

  const handleQuickFeature = async (project: ProjectRecord) => {
    setError(null);
    try {
      await updateAdminProject(project.id, {
        ...recordToProjectForm(project),
        featured: !project.featured,
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    }
  };

  const handleDuplicate = async (id: string) => {
    setError(null);
    try {
      await duplicateAdminProject(id);
      setNotice("Created a draft duplicate project.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Duplicate failed.");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteAdminProject(deleteTarget.id);
      setDeleteTarget(null);
      setNotice("Project permanently deleted.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeleting(false);
    }
  };

  const applyReorder = async (nextList: ProjectRecord[]) => {
    setProjects(nextList);
    try {
      await reorderAdminProjects(
        nextList.map((p, idx) => ({ id: p.id, display_order: idx }))
      );
      setNotice("Project order saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reorder failed.");
      await loadData();
    }
  };

  const moveIndex = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= projects.length) return;
    const copy = [...projects];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    applyReorder(copy);
  };

  const handleDropOn = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    const fromIdx = projects.findIndex((p) => p.id === draggedId);
    const toIdx = projects.findIndex((p) => p.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const copy = [...projects];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setDraggedId(null);
    applyReorder(copy);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-silver pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-forest">
            Admin · The Workshop
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">
            Workshop Manager
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage applications, prototypes, and experiments with honest
            development statuses.
          </p>
        </div>
        <Button type="button" onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Project</span>
        </Button>
      </div>

      <CategoryManager
        kind="project-categories"
        title="Project Categories"
        categories={categories}
        onChanged={loadData}
      />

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

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects or tech stack..."
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by development status"
            value={devStatusFilter}
            onChange={(e) => setDevStatusFilter(e.target.value)}
            className="h-9 rounded-md border border-silver bg-pure px-3 font-mono text-xs"
          >
            <option value="">All dev statuses</option>
            {PROJECT_DEV_STATUSES.map((st) => (
              <option key={st} value={st}>
                {PROJECT_DEV_STATUS_LABELS[st]}
              </option>
            ))}
          </select>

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
      </div>

      {/* Projects List */}
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading projects...</p>
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-silver bg-pure/70 p-12 text-center">
          <Wrench className="mx-auto h-8 w-8 text-silver" aria-hidden="true" />
          <p className="mt-3 font-display text-base font-semibold text-ink">
            No projects yet
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Create your first project with its honest development status and publish when verified.
          </p>
          <Button type="button" className="mt-4" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create first project</span>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {projects.map((project, idx) => (
            <div
              key={project.id}
              draggable
              onDragStart={() => setDraggedId(project.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropOn(project.id)}
              className="flex flex-col gap-4 rounded-xl border border-silver bg-pure p-4 transition-colors hover:border-ink/35 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span
                  title="Drag to reorder"
                  className="cursor-grab text-muted-foreground hover:text-ink"
                >
                  <GripVertical className="h-4 w-4" aria-hidden="true" />
                </span>
                {project.cover_url ? (
                  <img
                    src={project.cover_url}
                    alt={project.name}
                    className="h-12 w-16 shrink-0 rounded border border-silver object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded border border-silver bg-ink text-amber">
                    <Wrench className="h-4 w-4" aria-hidden="true" />
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-display text-base font-bold text-ink">
                      {project.name}
                    </h2>
                    <ProjectStatusBadge status={project.development_status} />
                    <Badge
                      variant={
                        project.publication_status === "published"
                          ? "forest"
                          : project.publication_status === "archived"
                            ? "muted"
                            : "amber"
                      }
                    >
                      {project.publication_status}
                    </Badge>
                  </div>
                  <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
                    /workshop/{project.slug}
                    {project.category ? ` · ${project.category.name}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Move up"
                  disabled={idx === 0}
                  onClick={() => moveIndex(idx, -1)}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Move down"
                  disabled={idx === projects.length - 1}
                  onClick={() => moveIndex(idx, 1)}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={project.featured ? "Unfeature" : "Feature"}
                  onClick={() => handleQuickFeature(project)}
                >
                  <Star
                    className={`h-4 w-4 ${project.featured ? "fill-amber text-amber" : "text-muted-foreground"}`}
                  />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Preview project"
                  onClick={() => setPreviewProject(project)}
                >
                  <Eye className="h-4 w-4" />
                </Button>
                {project.publication_status !== "published" ? (
                  <Button
                    type="button"
                    variant="forest"
                    size="sm"
                    onClick={() => handleQuickStatus(project.id, "publish")}
                  >
                    Publish
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickStatus(project.id, "draft")}
                  >
                    Unpublish
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openEdit(project)}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Duplicate project"
                  onClick={() => handleDuplicate(project.id)}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
                {project.publication_status !== "archived" && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Archive project"
                    onClick={() => handleQuickStatus(project.id, "archive")}
                  >
                    <Archive className="h-3.5 w-3.5" />
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Delete project"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleteTarget(project)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full Project Edit Modal */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? "Edit Project" : "New Project"}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleSave}
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-silver bg-pure shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-silver px-6 py-4">
              <h2 className="font-display text-xl font-bold text-ink">
                {editingId ? "Edit Project" : "Create Project"}
              </h2>
              <button
                type="button"
                aria-label="Close editor"
                onClick={() => setEditorOpen(false)}
                className="cursor-pointer rounded p-1 text-muted-foreground hover:bg-secondary"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Project Name *
                  </label>
                  <Input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Slug (auto if empty)
                  </label>
                  <Input
                    value={form.slug ?? ""}
                    onChange={(e) =>
                      setForm({ ...form, slug: e.target.value || undefined })
                    }
                    placeholder="auto-generated-from-name"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Development Status * (Be exact — never mark unfinished work as Deployed)
                  </label>
                  <select
                    value={form.development_status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        development_status: e.target.value as ProjectDevStatus,
                      })
                    }
                    className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                  >
                    {PROJECT_DEV_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {PROJECT_DEV_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Category
                  </label>
                  <select
                    value={form.category_id ?? ""}
                    onChange={(e) =>
                      setForm({ ...form, category_id: e.target.value || null })
                    }
                    className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-xs uppercase tracking-wider">
                  Short Description
                </label>
                <Textarea
                  rows={2}
                  value={form.short_description}
                  onChange={(e) =>
                    setForm({ ...form, short_description: e.target.value })
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    The Problem
                  </label>
                  <Textarea
                    rows={4}
                    value={form.problem}
                    onChange={(e) => setForm({ ...form, problem: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Product Approach
                  </label>
                  <Textarea
                    rows={4}
                    value={form.product_approach}
                    onChange={(e) =>
                      setForm({ ...form, product_approach: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-xs uppercase tracking-wider">
                  Full Description
                </label>
                <Textarea
                  rows={4}
                  value={form.full_description}
                  onChange={(e) =>
                    setForm({ ...form, full_description: e.target.value })
                  }
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <StringListEditor
                  label="Key Features"
                  placeholder="Add key feature..."
                  items={form.key_features}
                  onChange={(next) => setForm({ ...form, key_features: next })}
                />
                <StringListEditor
                  label="Technology Stack"
                  placeholder="e.g. TypeScript, Cloudflare D1..."
                  items={form.tech_stack}
                  onChange={(next) => setForm({ ...form, tech_stack: next })}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <MediaPicker
                  label="Cover / Primary Screenshot"
                  entityType="project"
                  value={form.cover_media_id ?? null}
                  onChange={(id) => setForm({ ...form, cover_media_id: id })}
                />
                <MediaPicker
                  label="Social Share Image (Open Graph)"
                  entityType="project"
                  value={form.social_media_id ?? null}
                  onChange={(id) => setForm({ ...form, social_media_id: id })}
                />
              </div>

              {skills.length > 0 && (
                <div className="space-y-2">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Related Skills
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {skills.map((skill) => {
                      const selected = form.skill_ids.includes(skill.id);
                      return (
                        <button
                          key={skill.id}
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              skill_ids: selected
                                ? form.skill_ids.filter((id) => id !== skill.id)
                                : [...form.skill_ids, skill.id],
                            })
                          }
                          className={`cursor-pointer rounded-md border px-3 py-1.5 font-mono text-xs transition-colors ${
                            selected
                              ? "border-ink bg-ink text-ivory"
                              : "border-silver bg-ivory text-navy"
                          }`}
                        >
                          {skill.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Live URL
                  </label>
                  <Input
                    type="url"
                    value={form.live_url}
                    onChange={(e) => setForm({ ...form, live_url: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    GitHub URL
                  </label>
                  <Input
                    type="url"
                    value={form.github_url}
                    onChange={(e) => setForm({ ...form, github_url: e.target.value })}
                    placeholder="https://github.com/..."
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Documentation URL
                  </label>
                  <Input
                    type="url"
                    value={form.documentation_url}
                    onChange={(e) =>
                      setForm({ ...form, documentation_url: e.target.value })
                    }
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Start Date
                  </label>
                  <Input
                    type="date"
                    value={form.start_date ?? ""}
                    onChange={(e) =>
                      setForm({ ...form, start_date: e.target.value || null })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Last Update Date
                  </label>
                  <Input
                    type="date"
                    value={form.update_date ?? ""}
                    onChange={(e) =>
                      setForm({ ...form, update_date: e.target.value || null })
                    }
                  />
                </div>
              </div>

              <div className="grid gap-4 rounded-lg border border-silver bg-ivory/60 p-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Publication Status
                  </label>
                  <select
                    value={form.publication_status}
                    onChange={(e) =>
                      setForm({
                        ...form,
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
                    Display Order
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={form.display_order}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        display_order: Number(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2.5 self-end pb-2 text-sm font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) =>
                      setForm({ ...form, featured: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-silver"
                  />
                  <span>Featured on Homepage</span>
                </label>
              </div>

              <div className="grid gap-4 border-t border-silver pt-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    SEO Title
                  </label>
                  <Input
                    value={form.seo_title}
                    onChange={(e) => setForm({ ...form, seo_title: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    SEO Description
                  </label>
                  <Input
                    value={form.seo_description}
                    onChange={(e) =>
                      setForm({ ...form, seo_description: e.target.value })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-silver px-6 py-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditorOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save changes"
                    : "Create project"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Pre-Publication Preview Modal */}
      {previewProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Project preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-ink p-6 text-ivory shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <Badge variant="amber">Pre-publication Preview</Badge>
                <ProjectStatusBadge
                  status={previewProject.development_status}
                  surface="dark"
                />
              </div>
              <button
                type="button"
                onClick={() => setPreviewProject(null)}
                aria-label="Close preview"
                className="cursor-pointer rounded p-1 text-slate-muted hover:text-ivory"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-5 space-y-4">
              <h3 className="font-display text-2xl font-bold text-ivory">
                {previewProject.name}
              </h3>
              <p className="text-sm leading-relaxed text-slate-muted">
                {previewProject.short_description}
              </p>
              {previewProject.problem && (
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-amber">
                    Problem
                  </p>
                  <p className="mt-1 text-sm text-ivory/90">
                    {previewProject.problem}
                  </p>
                </div>
              )}
              {previewProject.tech_stack.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {previewProject.tech_stack.map((t) => (
                    <span
                      key={t}
                      className="rounded border border-border bg-navy px-2 py-0.5 font-mono text-[11px] text-slate-muted"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Permanently delete project?"
        description={`Deleting "${deleteTarget?.name ?? ""}" cannot be undone. Archiving hides it from the public site while preserving your history.`}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
