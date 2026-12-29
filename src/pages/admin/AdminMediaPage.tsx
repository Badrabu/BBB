import { useCallback, useEffect, useRef, useState } from "react";
import {
  Archive,
  Check,
  Image as ImageIcon,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import type { MediaAssetRecord } from "@shared/types/cms";
import {
  archiveAdminMedia,
  deleteAdminMedia,
  fetchAdminMedia,
  patchAdminMedia,
  replaceAdminMedia,
  uploadAdminMedia,
} from "@/lib/adminApi";
import { usePageMeta } from "@/lib/seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";

const ENTITY_TYPES = ["all", "book", "project", "profile", "site", "general"] as const;

export function AdminMediaPage() {
  usePageMeta({
    title: "Media Library",
    canonicalPath: "/admin/media",
    noIndex: true,
  });

  const [assets, setAssets] = useState<MediaAssetRecord[]>([]);
  const [entityFilter, setEntityFilter] = useState<string>("all");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadEntityType, setUploadEntityType] = useState<string>("general");
  const [uploadAltText, setUploadAltText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [editingAltId, setEditingAltId] = useState<string | null>(null);
  const [altDraft, setAltDraft] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<MediaAssetRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const uploadInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminMedia({
        entityType: entityFilter,
        includeArchived,
      });
      setAssets(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load media.");
    } finally {
      setLoading(false);
    }
  }, [entityFilter, includeArchived]);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  const handleUpload = async (file: File) => {
    setUploading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      await uploadAdminMedia(file, {
        entityType: uploadEntityType,
        altText: uploadAltText.trim(),
      });
      setUploadAltText("");
      setSuccessMsg(`Uploaded "${file.name}" to Cloudflare R2.`);
      await loadMedia();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleReplaceFile = async (file: File) => {
    if (!replaceTargetId) return;
    setError(null);
    setSuccessMsg(null);
    try {
      await replaceAdminMedia(replaceTargetId, file);
      setSuccessMsg("Image replaced in-place; linked records now serve the updated asset.");
      await loadMedia();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Replacement failed.");
    } finally {
      setReplaceTargetId(null);
    }
  };

  const handleSaveAlt = async (id: string) => {
    try {
      await patchAdminMedia(id, { alt_text: altDraft });
      setEditingAltId(null);
      await loadMedia();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update alt text.");
    }
  };

  const handleArchive = async (id: string) => {
    setError(null);
    try {
      await archiveAdminMedia(id);
      setSuccessMsg("Media asset archived (no longer served publicly).");
      await loadMedia();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Archive failed.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteAdminMedia(deleteTarget.id);
      setDeleteTarget(null);
      setSuccessMsg("Media asset permanently deleted from R2 and D1.");
      await loadMedia();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-silver pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-forest">
          Cloudflare R2 Storage
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">
          Media Library
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Upload, preview, replace in-place, archive, or delete book covers,
          screenshots, and social images. Server-side magic-byte validation
          enforces PNG, JPEG, WebP, GIF, and AVIF up to 10 MB.
        </p>
      </div>

      {/* Upload Box */}
      <div className="rounded-xl border border-silver bg-pure p-6">
        <h2 className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink">
          Upload New Image
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-12">
          <div className="sm:col-span-3">
            <label
              htmlFor="upload-entity-type"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-muted-foreground"
            >
              Collection
            </label>
            <select
              id="upload-entity-type"
              value={uploadEntityType}
              onChange={(e) => setUploadEntityType(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
            >
              {ENTITY_TYPES.filter((t) => t !== "all").map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-6">
            <label
              htmlFor="upload-alt-text"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-muted-foreground"
            >
              Alt Text (Accessibility)
            </label>
            <Input
              id="upload-alt-text"
              value={uploadAltText}
              onChange={(e) => setUploadAltText(e.target.value)}
              placeholder="Describe the image for screen readers..."
            />
          </div>
          <div className="flex items-end sm:col-span-3">
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              className="w-full"
              disabled={uploading}
              onClick={() => uploadInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>{uploading ? "Uploading..." : "Select & Upload"}</span>
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}
      {successMsg && (
        <div
          role="status"
          className="rounded-lg border border-forest/30 bg-forest/10 px-4 py-3 text-sm text-forest"
        >
          {successMsg}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {ENTITY_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setEntityFilter(type)}
              className={`cursor-pointer rounded-md border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                entityFilter === type
                  ? "border-ink bg-ink text-ivory"
                  : "border-silver bg-pure text-navy/75 hover:border-ink/40"
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 font-mono text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => setIncludeArchived(e.target.checked)}
            className="h-4 w-4 rounded border-silver"
          />
          <span>Show archived</span>
        </label>
      </div>

      {/* Hidden replacement file input */}
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleReplaceFile(file);
          e.target.value = "";
        }}
      />

      {/* Media Grid */}
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading media library...</p>
      ) : assets.length === 0 ? (
        <div className="rounded-xl border border-dashed border-silver bg-pure/70 p-12 text-center">
          <ImageIcon className="mx-auto h-8 w-8 text-silver" aria-hidden="true" />
          <p className="mt-3 font-display text-base font-semibold text-ink">
            No media assets found
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload book covers, project screenshots, or social images above.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {assets.map((asset) => (
            <div
              key={asset.id}
              className="flex flex-col overflow-hidden rounded-xl border border-silver bg-pure"
            >
              <div className="relative aspect-[16/10] w-full border-b border-silver bg-ivory">
                {!asset.is_archived ? (
                  <img
                    src={`${asset.url}?v=${encodeURIComponent(asset.updated_at)}`}
                    alt={asset.alt_text || asset.original_filename}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-mono text-xs uppercase text-muted-foreground">
                    Archived Asset
                  </div>
                )}
                <div className="absolute left-3 top-3 flex gap-1.5">
                  <Badge variant="default">{asset.entity_type}</Badge>
                  {asset.is_archived && <Badge variant="muted">Archived</Badge>}
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div className="space-y-2">
                  <p className="truncate font-mono text-xs font-medium text-ink">
                    {asset.original_filename}
                  </p>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {asset.mime_type} · {Math.max(1, Math.round(asset.byte_size / 1024))} KB
                  </p>

                  {editingAltId === asset.id ? (
                    <div className="flex gap-1.5 pt-1">
                      <Input
                        value={altDraft}
                        onChange={(e) => setAltDraft(e.target.value)}
                        placeholder="Alt text"
                        className="h-8 text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleSaveAlt(asset.id)}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAltId(asset.id);
                        setAltDraft(asset.alt_text);
                      }}
                      className="block w-full cursor-pointer truncate text-left text-xs text-muted-foreground hover:text-ink"
                    >
                      Alt: {asset.alt_text || "Click to add alt text"}
                    </button>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-silver/70 pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setReplaceTargetId(asset.id);
                      replaceInputRef.current?.click();
                    }}
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Replace</span>
                  </Button>
                  {!asset.is_archived && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleArchive(asset.id)}
                    >
                      <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Archive</span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="ml-auto text-destructive hover:text-destructive"
                    onClick={() => setDeleteTarget(asset)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Permanently delete media?"
        description={`Deleting "${deleteTarget?.original_filename ?? ""}" removes it from Cloudflare R2 and D1 permanently. Consider archiving instead if it may be needed later.`}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
