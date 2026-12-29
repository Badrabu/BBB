import { useEffect } from "react";
import { BRAND } from "@shared/constants/brand";

interface PageMetaOptions {
  title?: string;
  description?: string;
  canonicalPath?: string;
  noIndex?: boolean;
}

export function usePageMeta({
  title,
  description,
  canonicalPath,
  noIndex = false,
}: PageMetaOptions) {
  useEffect(() => {
    const fullTitle = title
      ? `${title} — ${BRAND.name}`
      : `${BRAND.name} — ${BRAND.headline}`;
    document.title = fullTitle;

    const metaDescription = description ?? BRAND.supportingStatement;
    setMetaTag("name", "description", metaDescription);
    setMetaTag("property", "og:title", fullTitle);
    setMetaTag("property", "og:description", metaDescription);

    if (noIndex) {
      setMetaTag("name", "robots", "noindex, nofollow");
    } else {
      setMetaTag("name", "robots", "index, follow");
    }

    if (canonicalPath) {
      const origin = window.location.origin;
      const href = `${origin}${canonicalPath.startsWith("/") ? canonicalPath : `/${canonicalPath}`}`;
      let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!link) {
        link = document.createElement("link");
        link.rel = "canonical";
        document.head.appendChild(link);
      }
      link.href = href;
      setMetaTag("property", "og:url", href);
    }
  }, [title, description, canonicalPath, noIndex]);
}

function setMetaTag(attr: "name" | "property", key: string, value: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = value;
}
