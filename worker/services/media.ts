import type { MediaAssetRecord } from "@shared/types/cms";

export const MAX_MEDIA_BYTES = 10 * 1024 * 1024; // 10 MiB

export interface DetectedImageType {
  mimeType: "image/png" | "image/jpeg" | "image/webp" | "image/gif" | "image/avif";
  allowedExtensions: readonly string[];
  canonicalExtension: string;
}

const IMAGE_TYPES: Record<DetectedImageType["mimeType"], DetectedImageType> = {
  "image/png": {
    mimeType: "image/png",
    allowedExtensions: ["png"],
    canonicalExtension: "png",
  },
  "image/jpeg": {
    mimeType: "image/jpeg",
    allowedExtensions: ["jpg", "jpeg"],
    canonicalExtension: "jpg",
  },
  "image/webp": {
    mimeType: "image/webp",
    allowedExtensions: ["webp"],
    canonicalExtension: "webp",
  },
  "image/gif": {
    mimeType: "image/gif",
    allowedExtensions: ["gif"],
    canonicalExtension: "gif",
  },
  "image/avif": {
    mimeType: "image/avif",
    allowedExtensions: ["avif"],
    canonicalExtension: "avif",
  },
};

const VALID_ENTITY_TYPES = new Set([
  "book",
  "project",
  "profile",
  "site",
  "general",
]);

/**
 * Inspects actual binary magic bytes rather than trusting client-provided
 * Content-Type headers or filenames. Blocks SVG and non-image payloads.
 */
export function detectImageFromMagicBytes(bytes: Uint8Array): DetectedImageType | null {
  if (bytes.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return IMAGE_TYPES["image/png"];
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return IMAGE_TYPES["image/jpeg"];
  }

  // GIF: GIF87a or GIF89a
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return IMAGE_TYPES["image/gif"];
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return IMAGE_TYPES["image/webp"];
  }

  // AVIF: ....ftypavif or ....ftypavis
  if (
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70 &&
    bytes[8] === 0x61 &&
    bytes[9] === 0x76 &&
    bytes[10] === 0x69 &&
    (bytes[11] === 0x66 || bytes[11] === 0x73)
  ) {
    return IMAGE_TYPES["image/avif"];
  }

  return null;
}

export function extractSafeExtension(filename: string): string {
  const base = filename.split(/[/\\]/).pop() ?? "";
  const lastDot = base.lastIndexOf(".");
  if (lastDot <= 0 || lastDot === base.length - 1) return "";
  return base
    .slice(lastDot + 1)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function sanitizeDisplayFilename(filename: string, canonicalExt: string): string {
  const base = (filename.split(/[/\\]/).pop() ?? "upload")
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return `${base || "image"}.${canonicalExt}`;
}

export function validateUploadedImage(
  bytes: Uint8Array,
  originalFilename: string
):
  | {
      ok: true;
      detected: DetectedImageType;
      safeFilename: string;
    }
  | { ok: false; error: string } {
  if (bytes.byteLength === 0) {
    return { ok: false, error: "Uploaded file is empty." };
  }
  if (bytes.byteLength > MAX_MEDIA_BYTES) {
    return {
      ok: false,
      error: `File exceeds maximum allowed size of ${MAX_MEDIA_BYTES / (1024 * 1024)} MB.`,
    };
  }

  const detected = detectImageFromMagicBytes(bytes);
  if (!detected) {
    return {
      ok: false,
      error: "Unsupported or invalid image format. Allowed formats: PNG, JPEG, WebP, GIF, AVIF.",
    };
  }

  const ext = extractSafeExtension(originalFilename);
  if (ext && !detected.allowedExtensions.includes(ext)) {
    return {
      ok: false,
      error: `File extension '.${ext}' does not match detected image type (${detected.mimeType}).`,
    };
  }

  return {
    ok: true,
    detected,
    safeFilename: sanitizeDisplayFilename(originalFilename, detected.canonicalExtension),
  };
}

export function buildMediaObjectKey(
  entityType: string,
  canonicalExtension: string,
  assetId: string
): string {
  const safeEntity = VALID_ENTITY_TYPES.has(entityType) ? entityType : "general";
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `uploads/${safeEntity}/${year}/${month}/${assetId}.${canonicalExtension}`;
}

export function mediaUrlForId(id: string | null | undefined): string | null {
  return id ? `/media/${id}` : null;
}

export interface MediaAssetRow {
  id: string;
  object_key: string;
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
  is_archived: number;
  created_at: string;
  updated_at: string;
}

export function mapMediaRow(row: MediaAssetRow): MediaAssetRecord {
  return {
    id: row.id,
    object_key: row.object_key,
    url: `/media/${row.id}`,
    original_filename: row.original_filename,
    mime_type: row.mime_type,
    file_extension: row.file_extension,
    byte_size: row.byte_size,
    width: row.width,
    height: row.height,
    alt_text: row.alt_text,
    entity_type: row.entity_type,
    entity_id: row.entity_id,
    uploaded_by: row.uploaded_by,
    is_archived: Boolean(row.is_archived),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function normalizeEntityType(
  raw: string | null | undefined
): "book" | "project" | "profile" | "site" | "general" {
  if (raw && VALID_ENTITY_TYPES.has(raw)) {
    return raw as "book" | "project" | "profile" | "site" | "general";
  }
  return "general";
}
