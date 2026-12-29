import { Hono } from "hono";
import type { AppEnv } from "../env";
import { mediaMetaUpdateSchema } from "@shared/schemas/cms";
import {
  buildMediaObjectKey,
  mapMediaRow,
  normalizeEntityType,
  validateUploadedImage,
  type MediaAssetRow,
} from "../services/media";
import { nowIso } from "../services/cms";

export const publicMediaRoutes = new Hono<AppEnv>();

publicMediaRoutes.get("/:id", async (c) => {
  const id = c.req.param("id");
  if (!id || id.length > 100) {
    return c.json({ error: "Not found" }, 404);
  }

  const asset = await c.env.DB.prepare(
    "SELECT * FROM media_assets WHERE id = ? AND is_archived = 0"
  )
    .bind(id)
    .first<MediaAssetRow>();

  if (!asset) {
    return c.json({ error: "Media asset not found" }, 404);
  }

  if (!c.env.MEDIA) {
    return c.json(
      { error: "Media storage (R2) is not enabled on this deployment yet." },
      503
    );
  }

  const object = await c.env.MEDIA.get(asset.object_key);
  if (!object) {
    return c.json({ error: "Media object unavailable" }, 404);
  }

  const etag = object.httpEtag ?? `"${asset.id}-${asset.updated_at}"`;
  const ifNoneMatch = c.req.header("If-None-Match");
  if (ifNoneMatch && ifNoneMatch === etag) {
    return c.body(null, 304, { ETag: etag });
  }

  return new Response(object.body, {
    status: 200,
    headers: {
      "Content-Type": asset.mime_type,
      "Content-Length": String(asset.byte_size),
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: etag,
    },
  });
});

export const adminMediaRoutes = new Hono<AppEnv>();

adminMediaRoutes.get("/", async (c) => {
  const entityType = c.req.query("entity_type");
  const includeArchived = c.req.query("include_archived") === "true";

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (!includeArchived) {
    conditions.push("is_archived = 0");
  }
  if (entityType && entityType !== "all") {
    conditions.push("entity_type = ?");
    params.push(normalizeEntityType(entityType));
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const stmt = c.env.DB.prepare(
    `SELECT * FROM media_assets ${where} ORDER BY created_at DESC`
  );
  const { results } = await (params.length > 0 ? stmt.bind(...params) : stmt).all<MediaAssetRow>();

  return c.json({
    items: (results ?? []).map(mapMediaRow),
  });
});

adminMediaRoutes.post("/upload", async (c) => {
  const admin = c.get("adminIdentity");
  if (!admin) return c.json({ error: "Unauthorized" }, 401);
  if (!c.env.MEDIA) {
    return c.json(
      { error: "Cloudflare R2 is not enabled yet. Enable R2 in Cloudflare Dashboard and redeploy." },
      503
    );
  }

  const formData = await c.req.formData().catch(() => null);
  if (!formData) {
    return c.json({ error: "Expected multipart/form-data upload" }, 400);
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return c.json({ error: "Missing 'file' field in upload" }, 400);
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const validation = validateUploadedImage(bytes, file.name);
  if (!validation.ok) {
    return c.json({ error: validation.error }, 400);
  }

  const assetId = crypto.randomUUID();
  const entityType = normalizeEntityType(
    typeof formData.get("entity_type") === "string"
      ? (formData.get("entity_type") as string)
      : "general"
  );
  const entityIdRaw = formData.get("entity_id");
  const entityId =
    typeof entityIdRaw === "string" && entityIdRaw.trim() ? entityIdRaw.trim() : null;
  const altTextRaw = formData.get("alt_text");
  const altText =
    typeof altTextRaw === "string" ? altTextRaw.trim().slice(0, 300) : "";

  const objectKey = buildMediaObjectKey(
    entityType,
    validation.detected.canonicalExtension,
    assetId
  );

  await c.env.MEDIA.put(objectKey, bytes, {
    httpMetadata: {
      contentType: validation.detected.mimeType,
      cacheControl: "public, max-age=31536000, immutable",
    },
    customMetadata: {
      assetId,
      uploadedBy: admin.email,
      entityType,
    },
  });

  const ts = nowIso();
  await c.env.DB.prepare(
    `INSERT INTO media_assets (
      id, object_key, original_filename, mime_type, file_extension,
      byte_size, alt_text, entity_type, entity_id, uploaded_by,
      is_archived, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
  )
    .bind(
      assetId,
      objectKey,
      validation.safeFilename,
      validation.detected.mimeType,
      validation.detected.canonicalExtension,
      bytes.byteLength,
      altText,
      entityType,
      entityId,
      admin.email,
      ts,
      ts
    )
    .run();

  const created = await c.env.DB.prepare("SELECT * FROM media_assets WHERE id = ?")
    .bind(assetId)
    .first<MediaAssetRow>();

  return c.json({ item: mapMediaRow(created!) }, 201);
});

adminMediaRoutes.put("/:id/replace", async (c) => {
  const admin = c.get("adminIdentity");
  if (!admin) return c.json({ error: "Unauthorized" }, 401);
  if (!c.env.MEDIA) {
    return c.json(
      { error: "Cloudflare R2 is not enabled yet. Enable R2 in Cloudflare Dashboard and redeploy." },
      503
    );
  }

  const id = c.req.param("id");
  const existing = await c.env.DB.prepare("SELECT * FROM media_assets WHERE id = ?")
    .bind(id)
    .first<MediaAssetRow>();
  if (!existing) {
    return c.json({ error: "Media asset not found" }, 404);
  }

  const formData = await c.req.formData().catch(() => null);
  if (!formData) {
    return c.json({ error: "Expected multipart/form-data upload" }, 400);
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return c.json({ error: "Missing 'file' field in replacement upload" }, 400);
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const validation = validateUploadedImage(bytes, file.name);
  if (!validation.ok) {
    return c.json({ error: validation.error }, 400);
  }

  const altTextRaw = formData.get("alt_text");
  const altText =
    typeof altTextRaw === "string"
      ? altTextRaw.trim().slice(0, 300)
      : existing.alt_text;

  const newKey = buildMediaObjectKey(
    existing.entity_type,
    validation.detected.canonicalExtension,
    `${existing.id}-v${Date.now()}`
  );

  await c.env.MEDIA.put(newKey, bytes, {
    httpMetadata: {
      contentType: validation.detected.mimeType,
      cacheControl: "public, max-age=31536000, immutable",
    },
    customMetadata: {
      assetId: existing.id,
      uploadedBy: admin.email,
      replacedAt: nowIso(),
    },
  });

  const ts = nowIso();
  await c.env.DB.prepare(
    `UPDATE media_assets
     SET object_key = ?, original_filename = ?, mime_type = ?, file_extension = ?,
         byte_size = ?, alt_text = ?, is_archived = 0, updated_at = ?
     WHERE id = ?`
  )
    .bind(
      newKey,
      validation.safeFilename,
      validation.detected.mimeType,
      validation.detected.canonicalExtension,
      bytes.byteLength,
      altText,
      ts,
      existing.id
    )
    .run();

  if (existing.object_key !== newKey) {
    await c.env.MEDIA.delete(existing.object_key).catch((err) => {
      console.warn("Failed to remove previous R2 object during replace:", err);
    });
  }

  const updated = await c.env.DB.prepare("SELECT * FROM media_assets WHERE id = ?")
    .bind(existing.id)
    .first<MediaAssetRow>();

  return c.json({ item: mapMediaRow(updated!) });
});

adminMediaRoutes.patch("/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json().catch(() => null);
  const parsed = mediaMetaUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      400
    );
  }

  const existing = await c.env.DB.prepare("SELECT * FROM media_assets WHERE id = ?")
    .bind(id)
    .first<MediaAssetRow>();
  if (!existing) {
    return c.json({ error: "Media asset not found" }, 404);
  }

  const ts = nowIso();
  await c.env.DB.prepare(
    `UPDATE media_assets
     SET alt_text = ?, entity_type = ?, entity_id = ?, updated_at = ?
     WHERE id = ?`
  )
    .bind(
      parsed.data.alt_text ?? existing.alt_text,
      parsed.data.entity_type ?? existing.entity_type,
      parsed.data.entity_id !== undefined ? parsed.data.entity_id : existing.entity_id,
      ts,
      id
    )
    .run();

  const updated = await c.env.DB.prepare("SELECT * FROM media_assets WHERE id = ?")
    .bind(id)
    .first<MediaAssetRow>();

  return c.json({ item: mapMediaRow(updated!) });
});

adminMediaRoutes.post("/:id/archive", async (c) => {
  const id = c.req.param("id");
  const res = await c.env.DB.prepare(
    "UPDATE media_assets SET is_archived = 1, updated_at = ? WHERE id = ?"
  )
    .bind(nowIso(), id)
    .run();
  if ((res.meta?.changes ?? 0) === 0) {
    return c.json({ error: "Media asset not found" }, 404);
  }
  return c.json({ ok: true, id, is_archived: true });
});

adminMediaRoutes.delete("/:id", async (c) => {
  if (c.req.query("confirm") !== "true") {
    return c.json(
      {
        error: "Confirmation required",
        message:
          "Pass ?confirm=true to permanently delete media, or use POST /:id/archive to archive safely.",
      },
      400
    );
  }

  const id = c.req.param("id");
  const existing = await c.env.DB.prepare("SELECT * FROM media_assets WHERE id = ?")
    .bind(id)
    .first<MediaAssetRow>();
  if (!existing) {
    return c.json({ error: "Media asset not found" }, 404);
  }

  if (c.env.MEDIA) {
    await c.env.MEDIA.delete(existing.object_key);
  }
  await c.env.DB.prepare("DELETE FROM media_assets WHERE id = ?").bind(id).run();

  return c.json({ ok: true, id, deleted: true });
});
