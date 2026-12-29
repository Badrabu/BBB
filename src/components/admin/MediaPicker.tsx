import { useEffect, useRef, useState } from "react";
import { Image as ImageIcon, Trash2, Upload, X } from "lucide-react";
import type { MediaAssetRecord } from "@shared/types/cms";
import { fetchAdminMedia, uploadAdminMedia } from "@/lib/adminApi";
import { Button } from "@/components/ui/button";

interface MediaPickerProps {
  label: string;
  value: string | null;
  entityType: "book" | "project" | "profile" | "site" | "general";
  onChange: (mediaId: string | null) => void;
}

export function MediaPicker({
  label,
  value,
  entityType,
  onChange,
}: MediaPickerProps) {
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [assets, setAssets] = useState<MediaAssetRecord[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!libraryOpen) return;
    fetchAdminMedia()
      .then((res) => setAssets(res.items))
      .catch(() => setError("Unable to load media library."));
  }, [libraryOpen]);

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const res = await uploadAdminMedia(file, { entityType });
      onChange(res.item.id);
      setLibraryOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block font-mono text-xs uppercase tracking-wider text-navy">
        {label}
      </label>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-silver bg-ivory/60 p-3">
        {value ? (
          <img
            src={`/media/${value}`}
            alt={label}
            className="h-16 w-16 rounded-md border border-silver object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-md border border-dashed border-silver bg-pure text-muted-foreground">
            <ImageIcon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileUpload(file);
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{uploading ? "Uploading..." : "Upload new"}</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setLibraryOpen(true)}
          >
            <span>Choose from library</span>
          </Button>
          {value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange(null)}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Remove</span>
            </Button>
          )}
        </div>
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      {libraryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Select ${label}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[82vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-silver bg-pure shadow-xl">
            <div className="flex items-center justify-between border-b border-silver px-6 py-4">
              <h3 className="font-display text-lg font-bold text-ink">
                Select from Media Library
              </h3>
              <button
                type="button"
                aria-label="Close media picker"
                onClick={() => setLibraryOpen(false)}
                className="cursor-pointer rounded p-1 text-muted-foreground hover:bg-secondary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {assets.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No active media assets yet. Upload an image above.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {assets.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => {
                        onChange(asset.id);
                        setLibraryOpen(false);
                      }}
                      className="group cursor-pointer overflow-hidden rounded-lg border border-silver bg-ivory text-left transition-all hover:border-ink"
                    >
                      <img
                        src={asset.url}
                        alt={asset.alt_text || asset.original_filename}
                        loading="lazy"
                        className="aspect-square w-full object-cover"
                      />
                      <div className="p-2">
                        <p className="truncate font-mono text-[10px] text-ink">
                          {asset.original_filename}
                        </p>
                        <p className="font-mono text-[10px] text-muted-foreground">
                          {Math.round(asset.byte_size / 1024)} KB
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
