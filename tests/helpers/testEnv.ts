import fs from "node:fs";
import path from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import type { WorkerBindings } from "@worker/env";

class SqliteD1PreparedStatement {
  private boundParams: SQLInputValue[] = [];
  private readonly db: DatabaseSync;
  private readonly sql: string;

  constructor(db: DatabaseSync, sql: string) {
    this.db = db;
    this.sql = sql;
  }

  bind(...values: unknown[]) {
    this.boundParams = values.map((v) =>
      v === undefined ? null : (v as SQLInputValue)
    );
    return this;
  }

  async first<T = Record<string, unknown>>(): Promise<T | null> {
    const stmt = this.db.prepare(this.sql);
    const row = stmt.get(...this.boundParams);
    return (row as T | undefined) ?? null;
  }

  async all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: boolean }> {
    const stmt = this.db.prepare(this.sql);
    const rows = stmt.all(...this.boundParams) as T[];
    return { results: rows, success: true };
  }

  async run(): Promise<{ success: boolean; meta: { changes: number } }> {
    const stmt = this.db.prepare(this.sql);
    const info = stmt.run(...this.boundParams);
    return {
      success: true,
      meta: { changes: Number(info.changes ?? 0) },
    };
  }
}

export function createTestD1(): { db: D1Database; sqlite: DatabaseSync } {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");

  const migrationsDir = path.resolve(import.meta.dirname, "../../migrations");
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf-8");
    sqlite.exec(sql);
  }

  const db = {
    prepare(sql: string) {
      return new SqliteD1PreparedStatement(sqlite, sql);
    },
  } as unknown as D1Database;

  return { db, sqlite };
}

export function createTestR2(): {
  bucket: R2Bucket;
  objects: Map<string, { data: Uint8Array; contentType?: string; etag: string }>;
} {
  const objects = new Map<
    string,
    { data: Uint8Array; contentType?: string; etag: string }
  >();

  const bucket = {
    async put(
      key: string,
      value: ArrayBuffer | ArrayBufferView | string | ReadableStream,
      options?: R2PutOptions
    ) {
      let data: Uint8Array;
      if (value instanceof Uint8Array) {
        data = new Uint8Array(value);
      } else if (ArrayBuffer.isView(value)) {
        data = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
      } else if (value instanceof ArrayBuffer) {
        data = new Uint8Array(value);
      } else if (typeof value === "string") {
        data = new TextEncoder().encode(value);
      } else {
        throw new Error("Unsupported test R2 value type");
      }

      const etag = `"etag-${Date.now()}-${Math.random().toString(16).slice(2)}"`;
      const httpMeta = options?.httpMetadata;
      const contentType =
        httpMeta && !(httpMeta instanceof Headers) ? httpMeta.contentType : undefined;
      objects.set(key, { data, contentType, etag });
      return { key, httpEtag: etag };
    },

    async get(key: string) {
      const entry = objects.get(key);
      if (!entry) return null;
      const copy = new Uint8Array(entry.data);
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(copy);
          controller.close();
        },
      });
      return {
        key,
        body: stream,
        httpEtag: entry.etag,
        size: copy.byteLength,
      };
    },

    async delete(key: string | string[]) {
      if (Array.isArray(key)) {
        for (const k of key) objects.delete(k);
      } else {
        objects.delete(key);
      }
    },
  } as unknown as R2Bucket;

  return { bucket, objects };
}

export function createTestEnv(
  overrides: Partial<WorkerBindings> = {}
): {
  env: WorkerBindings;
  sqlite: DatabaseSync;
  r2Objects: Map<string, { data: Uint8Array; contentType?: string; etag: string }>;
} {
  const { db, sqlite } = createTestD1();
  const { bucket, objects } = createTestR2();

  const env: WorkerBindings = {
    DB: db,
    MEDIA: bucket,
    ASSETS: {
      fetch: async () => new Response("SPA", { status: 200 }),
    } as unknown as Fetcher,
    ENVIRONMENT: "development",
    SITE_URL: "https://builtbybadrdeen.com",
    ADMIN_ALLOWED_EMAILS: "owner@builtbybadrdeen.com",
    DEV_BYPASS_ACCESS_EMAIL: "owner@builtbybadrdeen.com",
    ...overrides,
  };

  return { env, sqlite, r2Objects: objects };
}
