import type { MiddlewareHandler } from "hono";
import type { AdminIdentity, AppEnv, WorkerBindings } from "../env";

interface JwkKey {
  kid?: string;
  kty: string;
  alg?: string;
  n?: string;
  e?: string;
  use?: string;
}

interface JwksResponse {
  keys: JwkKey[];
}

interface AccessJwtHeader {
  alg?: string;
  kid?: string;
}

interface AccessJwtPayload {
  aud?: string | string[];
  iss?: string;
  sub?: string;
  email?: string;
  exp?: number;
  nbf?: number;
  iat?: number;
}

const jwksCache = new Map<string, { keys: JwkKey[]; fetchedAt: number }>();
const JWKS_CACHE_TTL_MS = 5 * 60 * 1000;

function parseAllowedEmails(raw?: string): Set<string> {
  if (!raw) return new Set();
  return new Set(
    raw
      .split(",")
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean)
  );
}

function base64UrlToUint8Array(segment: string): Uint8Array<ArrayBuffer> {
  const padded = segment
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(segment.length / 4) * 4, "=");
  const binary = atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeJwtPart<T>(segment: string): T {
  const bytes = base64UrlToUint8Array(segment);
  const json = new TextDecoder().decode(bytes);
  return JSON.parse(json) as T;
}

async function fetchJwks(teamDomain: string, forceRefresh = false): Promise<JwkKey[]> {
  const normalized = teamDomain
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
  const cacheKey = normalized.toLowerCase();
  const cached = jwksCache.get(cacheKey);
  if (!forceRefresh && cached && Date.now() - cached.fetchedAt < JWKS_CACHE_TTL_MS) {
    return cached.keys;
  }

  const url = `https://${normalized}/cdn-cgi/access/certs`;
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch Cloudflare Access JWKS (${response.status})`);
  }
  const data = (await response.json()) as JwksResponse;
  const keys = Array.isArray(data.keys) ? data.keys : [];
  jwksCache.set(cacheKey, { keys, fetchedAt: Date.now() });
  return keys;
}

export async function verifyCloudflareAccessJwt(
  token: string,
  teamDomain: string,
  expectedAud: string
): Promise<AccessJwtPayload | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [headerSeg, payloadSeg, sigSeg] = parts;
  let header: AccessJwtHeader;
  let payload: AccessJwtPayload;

  try {
    header = decodeJwtPart<AccessJwtHeader>(headerSeg);
    payload = decodeJwtPart<AccessJwtPayload>(payloadSeg);
  } catch {
    return null;
  }

  if (header.alg !== "RS256" || !header.kid) {
    return null;
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== "number" || payload.exp <= nowSeconds) {
    return null;
  }
  if (typeof payload.nbf === "number" && payload.nbf > nowSeconds + 60) {
    return null;
  }

  const normalizedDomain = teamDomain
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
  const expectedIssuer = `https://${normalizedDomain}`;
  if (payload.iss !== expectedIssuer) {
    return null;
  }

  const audList = Array.isArray(payload.aud)
    ? payload.aud
    : payload.aud
      ? [payload.aud]
      : [];
  if (!audList.includes(expectedAud)) {
    return null;
  }

  let keys = await fetchJwks(normalizedDomain, false);
  let matchingKey = keys.find((k) => k.kid === header.kid && k.kty === "RSA");
  if (!matchingKey) {
    keys = await fetchJwks(normalizedDomain, true);
    matchingKey = keys.find((k) => k.kid === header.kid && k.kty === "RSA");
  }
  if (!matchingKey) {
    return null;
  }

  const cryptoKey = await crypto.subtle.importKey(
    "jwk",
    matchingKey as JsonWebKey,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );

  const signingInput = new TextEncoder().encode(`${headerSeg}.${payloadSeg}`);
  const signature = base64UrlToUint8Array(sigSeg);

  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    signature,
    signingInput
  );

  return valid ? payload : null;
}

function extractAccessCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const name = part.slice(0, idx).trim();
    if (name === "CF_Authorization") {
      return part.slice(idx + 1).trim() || null;
    }
  }
  return null;
}

export async function authenticateAdminRequest(
  headers: Headers,
  env?: Partial<WorkerBindings>
): Promise<
  | { ok: true; identity: AdminIdentity }
  | { ok: false; status: 401 | 403; error: string }
> {
  const allowedEmails = parseAllowedEmails(env?.ADMIN_ALLOWED_EMAILS);
  const jwtAssertion =
    headers.get("Cf-Access-Jwt-Assertion") ??
    headers.get("cf-access-jwt-assertion") ??
    extractAccessCookie(headers.get("Cookie") ?? headers.get("cookie"));

  // Production / real Access JWT verification path
  if (jwtAssertion) {
    const teamDomain = env?.CF_ACCESS_TEAM_DOMAIN?.trim();
    const aud = env?.CF_ACCESS_AUD?.trim();

    if (!teamDomain || !aud) {
      return {
        ok: false,
        status: 401,
        error: "Cloudflare Access configuration is incomplete on the server.",
      };
    }

    if (allowedEmails.size === 0) {
      return {
        ok: false,
        status: 403,
        error: "No admin identities are configured in ADMIN_ALLOWED_EMAILS.",
      };
    }

    try {
      const payload = await verifyCloudflareAccessJwt(jwtAssertion, teamDomain, aud);
      if (!payload || !payload.email) {
        return {
          ok: false,
          status: 401,
          error: "Invalid or expired Cloudflare Access token.",
        };
      }

      const email = payload.email.trim().toLowerCase();
      if (!allowedEmails.has(email)) {
        return {
          ok: false,
          status: 403,
          error: "Authenticated identity is not authorized for admin access.",
        };
      }

      return {
        ok: true,
        identity: {
          email,
          subject: payload.sub ?? email,
          authMethod: "cloudflare_access",
        },
      };
    } catch {
      return {
        ok: false,
        status: 401,
        error: "Failed to verify Cloudflare Access token.",
      };
    }
  }

  // Strictly local development fallback (NEVER active when ENVIRONMENT !== "development")
  if (
    env?.ENVIRONMENT === "development" &&
    env?.DEV_BYPASS_ACCESS_EMAIL?.trim()
  ) {
    const devEmail = env.DEV_BYPASS_ACCESS_EMAIL.trim().toLowerCase();
    if (allowedEmails.size > 0 && !allowedEmails.has(devEmail)) {
      return {
        ok: false,
        status: 403,
        error: "Development bypass identity is not in ADMIN_ALLOWED_EMAILS.",
      };
    }
    return {
      ok: true,
      identity: {
        email: devEmail,
        subject: `dev:${devEmail}`,
        authMethod: "dev_bypass",
      },
    };
  }

  return {
    ok: false,
    status: 401,
    error: "Cloudflare Zero Trust Access authentication required.",
  };
}

export const requireAdminAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  const result = await authenticateAdminRequest(c.req.raw.headers, c.env);
  if (!result.ok) {
    return c.json(
      {
        error: result.status === 403 ? "Forbidden" : "Unauthorized",
        message: result.error,
      },
      result.status
    );
  }

  c.set("adminIdentity", result.identity);
  await next();
};
