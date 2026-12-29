import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Copy,
  Eye,
  GripVertical,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { BookRecord, CategoryRecord } from "@shared/types/cms";
import type { BookInput } from "@shared/schemas/cms";
import {
  PUBLICATION_STATUSES,
  type PublicationStatus,
} from "@shared/constants/brand";
import {
  createAdminBook,
  deleteAdminBook,
  duplicateAdminBook,
  fetchAdminBooks,
  fetchAdminCategories,
  reorderAdminBooks,
  setAdminBookStatus,
  updateAdminBook,
} from "@/lib/adminApi";
import { usePageMeta } from "@/lib/seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { CategoryManager } from "@/components/admin/CategoryManager";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { StringListEditor } from "@/components/admin/StringListEditor";

function emptyBookForm(nextOrder: number): BookInput {
  return {
    title: "",
    subtitle: "",
    slug: undefined,
    short_description: "",
    full_description: "",
    cover_media_id: null,
    gallery: [],
    interior_previews: [],
    age_range: "",
    category_ids: [],
    learning_objectives: [],
    activity_highlights: [],
    format: "",
    amazon_url: "",
    landing_page_url: "",
    publication_date: null,
    featured: false,
    display_order: nextOrder,
    publication_status: "draft",
    seo_title: "",
    seo_description: "",
    social_media_id: null,
  };
}

function recordToBookForm(book: BookRecord): BookInput {
  return {
    title: book.title,
    subtitle: book.subtitle,
    slug: book.slug,
    short_description: book.short_description,
    full_description: book.full_description,
    cover_media_id: book.cover_media_id,
    gallery: book.gallery.map(({ media_id, caption, alt_text }) => ({
      media_id,
      caption,
      alt_text,
    })),
    interior_previews: book.interior_previews.map(
      ({ media_id, caption, alt_text }) => ({
        media_id,
        caption,
        alt_text,
      })
    ),
    age_range: book.age_range,
    category_ids: book.category_ids,
    learning_objectives: book.learning_objectives,
    activity_highlights: book.activity_highlights,
    format: book.format,
    amazon_url: book.amazon_url,
    landing_page_url: book.landing_page_url,
    publication_date: book.publication_date,
    featured: book.featured,
    display_order: book.display_order,
    publication_status: book.publication_status,
    seo_title: book.seo_title,
    seo_description: book.seo_description,
    social_media_id: book.social_media_id,
  };
}

export function AdminLibraryPage() {
  usePageMeta({
    title: "Library Manager",
    canonicalPath: "/admin/library",
    noIndex: true,
  });

  const [books, setBooks] = useState<BookRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Full Editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<BookInput>(() => emptyBookForm(0));
  const [saving, setSaving] = useState(false);

  // Preview & Delete confirmation
  const [previewBook, setPreviewBook] = useState<BookRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BookRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Drag reorder state
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [booksRes, catsRes] = await Promise.all([
        fetchAdminBooks({ status: statusFilter, q: searchQuery }),
        fetchAdminCategories("book-categories"),
      ]);
      setBooks(booksRes.items);
      setCategories(catsRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load books.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyBookForm(books.length));
    setEditorOpen(true);
  };

  const openEdit = (book: BookRecord) => {
    setEditingId(book.id);
    setForm(recordToBookForm(book));
    setEditorOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const payload: BookInput = {
        ...form,
        slug: form.slug?.trim() ? form.slug.trim() : undefined,
      };
      if (editingId) {
        await updateAdminBook(editingId, payload);
        setNotice("Book updated.");
      } else {
        await createAdminBook(payload);
        setNotice("Book created.");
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
      await setAdminBookStatus(id, action);
      setNotice(`Book status updated (${action}).`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed.");
    }
  };

  const handleQuickFeatureToggle = async (book: BookRecord) => {
    setError(null);
    try {
      await updateAdminBook(book.id, {
        ...recordToBookForm(book),
        featured: !book.featured,
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    }
  };

  const handleDuplicate = async (id: string) => {
    setError(null);
    try {
      await duplicateAdminBook(id);
      setNotice("Created a draft duplicate.");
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
      await deleteAdminBook(deleteTarget.id);
      setDeleteTarget(null);
      setNotice("Book permanently deleted.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeleting(false);
    }
  };

  const applyReorder = async (nextList: BookRecord[]) => {
    setBooks(nextList);
    try {
      await reorderAdminBooks(
        nextList.map((b, idx) => ({ id: b.id, display_order: idx }))
      );
      setNotice("Display order saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reorder failed.");
      await loadData();
    }
  };

  const moveIndex = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= books.length) return;
    const copy = [...books];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    applyReorder(copy);
  };

  const handleDropOn = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    const fromIdx = books.findIndex((b) => b.id === draggedId);
    const toIdx = books.findIndex((b) => b.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const copy = [...books];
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
            Admin · The Library
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">
            Library Manager
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, quick-edit, drag-to-reorder, preview, publish, or archive books.
          </p>
        </div>
        <Button type="button" onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Book</span>
        </Button>
      </div>

      <CategoryManager
        kind="book-categories"
        title="Book Categories"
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

      {/* Search & Status Filters */}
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
            placeholder="Search books..."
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

      {/* Books List with Drag-and-Drop & Quick Edit */}
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading books...</p>
      ) : books.length === 0 ? (
        <div className="rounded-xl border border-dashed border-silver bg-pure/70 p-12 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-silver" aria-hidden="true" />
          <p className="mt-3 font-display text-base font-semibold text-ink">
            No books yet
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add your first title as a draft, preview it, and publish when ready.
          </p>
          <Button type="button" className="mt-4" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create first book</span>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {books.map((book, idx) => (
            <div
              key={book.id}
              draggable
              onDragStart={() => setDraggedId(book.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropOn(book.id)}
              className="flex flex-col gap-4 rounded-xl border border-silver bg-pure p-4 transition-colors hover:border-ink/35 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span
                  title="Drag to reorder"
                  className="cursor-grab text-muted-foreground hover:text-ink"
                >
                  <GripVertical className="h-4 w-4" aria-hidden="true" />
                </span>
                {book.cover_url ? (
                  <img
                    src={book.cover_url}
                    alt={book.title}
                    className="h-14 w-11 shrink-0 rounded border border-silver object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-11 shrink-0 items-center justify-center rounded border border-silver bg-ivory text-muted-foreground">
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-display text-base font-bold text-ink">
                      {book.title}
                    </h2>
                    <Badge
                      variant={
                        book.publication_status === "published"
                          ? "forest"
                          : book.publication_status === "archived"
                            ? "muted"
                            : "amber"
                      }
                    >
                      {book.publication_status}
                    </Badge>
                    {book.featured && <Badge variant="amber">Featured</Badge>}
                  </div>
                  <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
                    /library/{book.slug}
                    {book.format ? ` · ${book.format}` : ""}
                  </p>
                </div>
              </div>

              {/* Quick Actions */}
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
                  disabled={idx === books.length - 1}
                  onClick={() => moveIndex(idx, 1)}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={book.featured ? "Unfeature" : "Feature"}
                  onClick={() => handleQuickFeatureToggle(book)}
                >
                  <Star
                    className={`h-4 w-4 ${book.featured ? "fill-amber text-amber" : "text-muted-foreground"}`}
                  />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Preview book"
                  onClick={() => setPreviewBook(book)}
                >
                  <Eye className="h-4 w-4" />
                </Button>
                {book.publication_status !== "published" ? (
                  <Button
                    type="button"
                    variant="forest"
                    size="sm"
                    onClick={() => handleQuickStatus(book.id, "publish")}
                  >
                    Publish
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickStatus(book.id, "draft")}
                  >
                    Unpublish
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openEdit(book)}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Duplicate book"
                  onClick={() => handleDuplicate(book.id)}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
                {book.publication_status !== "archived" && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Archive book"
                    onClick={() => handleQuickStatus(book.id, "archive")}
                  >
                    <Archive className="h-3.5 w-3.5" />
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Delete book"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleteTarget(book)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full Book Edit Modal */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? "Edit Book" : "New Book"}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleSave}
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-silver bg-pure shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-silver px-6 py-4">
              <h2 className="font-display text-xl font-bold text-ink">
                {editingId ? "Edit Book" : "Create Book"}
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
                    Title *
                  </label>
                  <Input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Subtitle
                  </label>
                  <Input
                    value={form.subtitle}
                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Slug (auto if empty)
                  </label>
                  <Input
                    value={form.slug ?? ""}
                    onChange={(e) =>
                      setForm({ ...form, slug: e.target.value || undefined })
                    }
                    placeholder="auto-generated-from-title"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Format
                  </label>
                  <Input
                    value={form.format}
                    onChange={(e) => setForm({ ...form, format: e.target.value })}
                    placeholder="Paperback / eBook"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Age Range
                  </label>
                  <Input
                    value={form.age_range}
                    onChange={(e) => setForm({ ...form, age_range: e.target.value })}
                    placeholder="e.g. Ages 6–9 or Adult"
                  />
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

              <div className="space-y-1.5">
                <label className="block font-mono text-xs uppercase tracking-wider">
                  Full Description
                </label>
                <Textarea
                  rows={5}
                  value={form.full_description}
                  onChange={(e) =>
                    setForm({ ...form, full_description: e.target.value })
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <MediaPicker
                  label="Cover Image"
                  entityType="book"
                  value={form.cover_media_id ?? null}
                  onChange={(id) => setForm({ ...form, cover_media_id: id })}
                />
                <MediaPicker
                  label="Social Share Image (Open Graph)"
                  entityType="book"
                  value={form.social_media_id ?? null}
                  onChange={(id) => setForm({ ...form, social_media_id: id })}
                />
              </div>

              {categories.length > 0 && (
                <div className="space-y-2">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Categories
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => {
                      const selected = form.category_ids.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              category_ids: selected
                                ? form.category_ids.filter((id) => id !== cat.id)
                                : [...form.category_ids, cat.id],
                            })
                          }
                          className={`cursor-pointer rounded-md border px-3 py-1.5 font-mono text-xs transition-colors ${
                            selected
                              ? "border-ink bg-ink text-ivory"
                              : "border-silver bg-ivory text-navy"
                          }`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <StringListEditor
                  label="Learning Objectives"
                  placeholder="Add an objective..."
                  items={form.learning_objectives}
                  onChange={(next) =>
                    setForm({ ...form, learning_objectives: next })
                  }
                />
                <StringListEditor
                  label="Activity Highlights"
                  placeholder="Add an activity highlight..."
                  items={form.activity_highlights}
                  onChange={(next) =>
                    setForm({ ...form, activity_highlights: next })
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Amazon URL
                  </label>
                  <Input
                    type="url"
                    value={form.amazon_url}
                    onChange={(e) => setForm({ ...form, amazon_url: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Landing Page URL
                  </label>
                  <Input
                    type="url"
                    value={form.landing_page_url}
                    onChange={(e) =>
                      setForm({ ...form, landing_page_url: e.target.value })
                    }
                    placeholder="https://..."
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-mono text-xs uppercase tracking-wider">
                    Publication Date
                  </label>
                  <Input
                    type="date"
                    value={form.publication_date ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        publication_date: e.target.value || null,
                      })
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
                {saving ? "Saving..." : editingId ? "Save changes" : "Create book"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Pre-Publication Preview Modal */}
      {previewBook && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Book preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-silver bg-ivory p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-silver pb-4">
              <div className="flex items-center gap-2">
                <Badge variant="amber">Pre-publication Preview</Badge>
                <Badge variant="muted">{previewBook.publication_status}</Badge>
              </div>
              <button
                type="button"
                onClick={() => setPreviewBook(null)}
                aria-label="Close preview"
                className="cursor-pointer rounded p-1 hover:bg-secondary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-6 grid gap-6 sm:grid-cols-12">
              {previewBook.cover_url && (
                <img
                  src={previewBook.cover_url}
                  alt={previewBook.title}
                  className="aspect-[3/4] w-full rounded-lg border border-silver object-cover sm:col-span-4"
                />
              )}
              <div className={previewBook.cover_url ? "sm:col-span-8" : "sm:col-span-12"}>
                <h3 className="font-display text-2xl font-bold text-ink">
                  {previewBook.title}
                </h3>
                {previewBook.subtitle && (
                  <p className="mt-1 text-sm font-medium text-muted-foreground">
                    {previewBook.subtitle}
                  </p>
                )}
                <p className="mt-3 text-sm leading-relaxed text-navy/85">
                  {previewBook.short_description || previewBook.full_description}
                </p>
                {previewBook.learning_objectives.length > 0 && (
                  <div className="mt-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-forest">
                      Learning Objectives
                    </p>
                    <ul className="mt-1.5 list-disc pl-4 text-xs text-navy/80">
                      {previewBook.learning_objectives.map((o, i) => (
                        <li key={i}>{o}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Permanently delete book?"
        description={`Deleting "${deleteTarget?.title ?? ""}" cannot be undone. Archiving hides it from the public site while keeping your record safe.`}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
