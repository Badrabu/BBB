import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "@worker/index";
import { createTestEnv } from "./helpers/testEnv";

function toBase64Url(input: Uint8Array | string): string {
  const bytes =
    typeof input === "string" ? new TextEncoder().encode(input) : input;
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function signRs256Jwt(
  privateKey: CryptoKey,
  kid: string,
  payload: Record<string, unknown>
): Promise<string> {
  const header = toBase64Url(JSON.stringify({ alg: "RS256", typ: "JWT", kid }));
  const body = toBase64Url(JSON.stringify(payload));
  const signingInput = new TextEncoder().encode(`${header}.${body}`);
  const sigBuf = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    privateKey,
    signingInput
  );
  return `${header}.${body}.${toBase64Url(new Uint8Array(sigBuf))}`;
}

describe("Phase 7: Cryptographic Cloudflare Access JWT & Security Hardening", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("verifies real RS256 Cloudflare Access JWTs against JWKS and enforces aud, exp, signature, and email allowlist", async () => {
    const keyPair = await crypto.subtle.generateKey(
      {
        name: "RSASSA-PKCS1-v1_5",
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-256",
      },
      true,
      ["sign", "verify"]
    );

    const publicJwk = (await crypto.subtle.exportKey(
      "jwk",
      keyPair.publicKey
    )) as JsonWebKey;
    const kid = "test-cf-access-key-1";
    const teamDomain = "badrdeen-test.cloudflareaccess.com";
    const expectedAud = "aud-tag-123456";

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === "string" ? input : input.toString();
        if (url === `https://${teamDomain}/cdn-cgi/access/certs`) {
          return new Response(
            JSON.stringify({
              keys: [{ ...publicJwk, kid, alg: "RS256", use: "sig" }],
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response("Unexpected fetch", { status: 500 });
      })
    );

    const app = createApp();
    const { env } = createTestEnv({
      ENVIRONMENT: "production",
      CF_ACCESS_TEAM_DOMAIN: teamDomain,
      CF_ACCESS_AUD: expectedAud,
      ADMIN_ALLOWED_EMAILS: "owner@builtbybadrdeen.com",
      DEV_BYPASS_ACCESS_EMAIL: "",
    });

    const now = Math.floor(Date.now() / 1000);

    // 1. Valid JWT for allowlisted admin -> 200
    const validJwt = await signRs256Jwt(keyPair.privateKey, kid, {
      iss: `https://${teamDomain}`,
      aud: [expectedAud],
      sub: "user-123",
      email: "owner@builtbybadrdeen.com",
      iat: now - 10,
      exp: now + 300,
    });
    const okRes = await app.request(
      "/api/admin/me",
      { headers: { "Cf-Access-Jwt-Assertion": validJwt } },
      env
    );
    expect(okRes.status).toBe(200);
    const okBody = (await okRes.json()) as {
      identity: { email: string; authMethod: string };
    };
    expect(okBody.identity.email).toBe("owner@builtbybadrdeen.com");
    expect(okBody.identity.authMethod).toBe("cloudflare_access");

    // 2. Valid JWT for non-allowlisted email -> 403 Forbidden
    const otherUserJwt = await signRs256Jwt(keyPair.privateKey, kid, {
      iss: `https://${teamDomain}`,
      aud: [expectedAud],
      sub: "user-999",
      email: "someone-else@example.com",
      iat: now - 10,
      exp: now + 300,
    });
    const forbiddenRes = await app.request(
      "/api/admin/me",
      { headers: { "Cf-Access-Jwt-Assertion": otherUserJwt } },
      env
    );
    expect(forbiddenRes.status).toBe(403);

    // 3. Wrong audience -> 401
    const wrongAudJwt = await signRs256Jwt(keyPair.privateKey, kid, {
      iss: `https://${teamDomain}`,
      aud: ["wrong-aud"],
      sub: "user-123",
      email: "owner@builtbybadrdeen.com",
      exp: now + 300,
    });
    expect(
      (
        await app.request(
          "/api/admin/me",
          { headers: { "Cf-Access-Jwt-Assertion": wrongAudJwt } },
          env
        )
      ).status
    ).toBe(401);

    // 4. Expired token -> 401
    const expiredJwt = await signRs256Jwt(keyPair.privateKey, kid, {
      iss: `https://${teamDomain}`,
      aud: [expectedAud],
      sub: "user-123",
      email: "owner@builtbybadrdeen.com",
      exp: now - 60,
    });
    expect(
      (
        await app.request(
          "/api/admin/me",
          { headers: { "Cf-Access-Jwt-Assertion": expiredJwt } },
          env
        )
      ).status
    ).toBe(401);

    // 5. Tampered payload with original signature -> 401
    const [h, , s] = validJwt.split(".");
    const tamperedPayload = toBase64Url(
      JSON.stringify({
        iss: `https://${teamDomain}`,
        aud: [expectedAud],
        sub: "attacker",
        email: "owner@builtbybadrdeen.com",
        exp: now + 99999,
      })
    );
    expect(
      (
        await app.request(
          "/api/admin/me",
          { headers: { "Cf-Access-Jwt-Assertion": `${h}.${tamperedPayload}.${s}` } },
          env
        )
      ).status
    ).toBe(401);
  });

  it("sets production CSP, HTTPS HSTS, and noindex/no-store headers on admin endpoints", async () => {
    const app = createApp();
    const { env } = createTestEnv({ ENVIRONMENT: "production" });

    const publicRes = await app.request(
      "https://builtbybadrdeen.com/api/health",
      {},
      env
    );
    expect(publicRes.status).toBe(200);
    expect(publicRes.headers.get("content-security-policy")).toContain(
      "frame-ancestors 'none'"
    );
    expect(publicRes.headers.get("strict-transport-security")).toContain(
      "max-age=31536000"
    );

    const adminRes = await app.request(
      "https://builtbybadrdeen.com/api/admin/me",
      {},
      env
    );
    expect(adminRes.status).toBe(401);
    expect(adminRes.headers.get("cache-control")).toContain("no-store");
    expect(adminRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });
});
