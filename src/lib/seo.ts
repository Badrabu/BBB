import { useEffect } from "react";
import { BRAND } from "@shared/constants/brand";

interface PageMetaOptions {
  title?: string;
  description?: string;
  canonicalPath?: string;
  ogImage?: string | null;
  ogType?: "website" | "article" | "book";
  noIndex?: boolean;
}

export function usePageMeta({
  title,
  description,
  canonicalPath,
  ogImage,
  ogType = "website",
  noIndex = false,
}: PageMetaOptions) {
  useEffect(() => {
    const fullTitle = title
      ? `${title} — ${BRAND.name}`
      : `${BRAND.name} — ${BRAND.headline}`;
    document.title = fullTitle;

    const metaDescription = description?.trim() || BRAND.supportingStatement;
    setMetaTag("name", "description", metaDescription);
    setMetaTag("property", "og:title", fullTitle);
    setMetaTag("property", "og:description", metaDescription);
    setMetaTag("property", "og:type", ogType);
    setMetaTag("name", "twitter:title", fullTitle);
    setMetaTag("name", "twitter:description", metaDescription);
    setMetaTag("name", "robots", noIndex ? "noindex, nofollow" : "index, follow");

    if (ogImage) {
      const absoluteImage = ogImage.startsWith("http")
        ? ogImage
        : `${window.location.origin}${ogImage.startsWith("/") ? ogImage : `/${ogImage}`}`;
      setMetaTag("property", "og:image", absoluteImage);
      setMetaTag("name", "twitter:image", absoluteImage);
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
  }, [title, description, canonicalPath, ogImage, ogType, noIndex]);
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
