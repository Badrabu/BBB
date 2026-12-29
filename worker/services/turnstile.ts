export interface TurnstileVerificationResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

export async function verifyTurnstileToken(options: {
  token: string;
  secretKey?: string;
  remoteIp?: string | null;
  environment?: string;
  fetchFn?: typeof fetch;
}): Promise<TurnstileVerificationResult> {
  const secret = options.secretKey?.trim();
  const isProd = options.environment === "production";

  if (!secret) {
    if (isProd) {
      return {
        ok: false,
        error: "Spam protection is not configured on the server.",
      };
    }
    // Allowed only in non-production environments when secret is intentionally unset
    return { ok: true, skipped: true };
  }

  const token = options.token?.trim();
  if (!token) {
    return {
      ok: false,
      error: "Please complete the Turnstile verification challenge.",
    };
  }

  const formBody = new URLSearchParams();
  formBody.set("secret", secret);
  formBody.set("response", token);
  if (options.remoteIp) {
    formBody.set("remoteip", options.remoteIp);
  }

  const doFetch = options.fetchFn ?? fetch;
  try {
    const res = await doFetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formBody.toString(),
      }
    );
    if (!res.ok) {
      return {
        ok: false,
        error: "Unable to verify Turnstile challenge right now.",
      };
    }
    const data = (await res.json()) as {
      success?: boolean;
      "error-codes"?: string[];
    };
    if (!data.success) {
      return {
        ok: false,
        error: "Turnstile verification failed. Please retry the challenge.",
      };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Unable to reach Turnstile verification service.",
    };
  }
}
