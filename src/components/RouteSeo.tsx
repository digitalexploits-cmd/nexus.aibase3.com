import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { canonicalForPath, ROUTE_SEO, SHARE_IMAGE } from "@/data/seo";

function setMeta(attribute: "name" | "property", key: string, content: string) {
  const matches = Array.from(document.head.querySelectorAll<HTMLMetaElement>(`meta[${attribute}="${key}"]`));
  const tag = matches[0] ?? document.createElement("meta");
  matches.slice(1).forEach((duplicate) => duplicate.remove());
  tag.setAttribute(attribute, key);
  tag.content = content;
  if (!tag.parentNode) document.head.append(tag);
}

export function RouteSeo() {
  const { pathname } = useLocation();
  useEffect(() => {
    const metadata = ROUTE_SEO[pathname] ?? {
      title: "Page not found | Nexus",
      description: "The requested Nexus page was not found. Return to Mission Brief, The Founder, or Contact.",
    };
    document.title = metadata.title;
    setMeta("name", "description", metadata.description);
    const links = Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel="canonical"]'));
    const canonical = links[0] ?? document.createElement("link");
    links.slice(1).forEach((duplicate) => duplicate.remove());
    canonical.rel = "canonical";
    canonical.href = canonicalForPath(pathname);
    if (!canonical.parentNode) document.head.append(canonical);

    // Reset share metadata on every route so Founder tags cannot leak onto home.
    setMeta("property", "og:title", metadata.title);
    setMeta("property", "og:description", metadata.description);
    setMeta("property", "og:url", canonicalForPath(pathname));
    setMeta("property", "og:image", SHARE_IMAGE);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", metadata.title);
    setMeta("name", "twitter:description", metadata.description);
    setMeta("name", "twitter:image", SHARE_IMAGE);
  }, [pathname]);
  return null;
}