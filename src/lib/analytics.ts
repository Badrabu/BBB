import {
  normalizeAttributionSource,
  type AnalyticsEventType,
} from "@shared/constants/analytics";

const SOURCE_STORAGE_KEY = "bbb_source_attribution";
const recentEventTimestamps = new Map<string, number>();

export function captureSourceAttribution(search: string): string {
  const params = new URLSearchParams(search);
  const raw = params.get("source");
  if (raw && raw.trim()) {
    const normalized = normalizeAttributionSource(raw);
    try {
      window.sessionStorage.setItem(SOURCE_STORAGE_KEY, normalized);
    } catch {
      // sessionStorage may be unavailable in strict private contexts
    }
    return normalized;
  }
  return getActiveSourceAttribution();
}

export function getActiveSourceAttribution(): string {
  try {
    const stored = window.sessionStorage.getItem(SOURCE_STORAGE_KEY);
    if (stored) return normalizeAttributionSource(stored);
  } catch {
    // ignore storage errors
  }
  return "direct";
}

export function trackEvent(params: {
  eventType: Exclude<AnalyticsEventType, "contact_submission">;
  path?: string;
  entityType?: "book" | "project" | "page";
  entitySlug?: string;
}) {
  if (typeof window === "undefined") return;

  const path = (params.path ?? window.location.pathname).split(/[?#]/)[0] || "/";
  const entityType = params.entityType ?? "page";
  const entitySlug = params.entitySlug ?? "";
  const sourceAttribution = getActiveSourceAttribution();

  // Deduplicate accidental React StrictMode double-invocations on page views
  const isViewEvent =
    params.eventType === "library_visit" ||
    params.eventType === "book_view" ||
    params.eventType === "workshop_visit" ||
    params.eventType === "project_view" ||
    params.eventType === "expertise_visit";

  if (isViewEvent) {
    const dedupKey = `${params.eventType}:${path}:${entitySlug}`;
    const last = recentEventTimestamps.get(dedupKey) ?? 0;
    const now = Date.now();
    if (now - last < 1500) return;
    recentEventTimestamps.set(dedupKey, now);
  }

  const payload = JSON.stringify({
    event_type: params.eventType,
    path,
    entity_type: entityType,
    entity_slug: entitySlug,
    source_attribution: sourceAttribution,
  });

  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      const queued = navigator.sendBeacon("/api/analytics/event", blob);
      if (queued) return;
    }
  } catch {
    // fall through to keepalive fetch
  }

  fetch("/api/analytics/event", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => {
    // analytics failures must never affect user experience
  });
}
