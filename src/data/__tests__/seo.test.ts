import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalForPath, ROUTE_SEO, SHARE_IMAGE } from "../seo";

const read = (path: string) => readFileSync(path, "utf8");
const publicPaths = [
  "/", "/founder", "/observability-demo", "/apps/esa-dashboard.html",
  "/apps/esa-engine.html", "/apps/motor-intelligence-report.html",
  "/apps/research-horizon.html", "/apps/sentry.html",
  "/apps/sinewaiv-demo.html", "/apps/value-presentation.html",
];

describe("public SEO boundaries", () => {
  it("lists only the ten approved existing public routes in the sitemap", () => {
    const locations = [...read("public/sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
    expect(locations).toEqual(publicPaths.map(path => `https://nexus.aibase3.com${path}`));
    expect(Object.keys(ROUTE_SEO)).toEqual(publicPaths);
    publicPaths.filter(path => path.startsWith("/apps/")).forEach(path => expect(read(`public${path}`)).toContain("<head>"));
  });

  it("self-references each approved route on the primary domain", () => {
    publicPaths.forEach(path => {
      expect(canonicalForPath(path)).toBe(`https://nexus.aibase3.com${path}`);
      if (path.startsWith("/apps/")) {
        expect(read(`public${path}`).match(/<link rel="canonical" href="([^"]+)"/g)).toEqual([`<link rel="canonical" href="https://nexus.aibase3.com${path}"`]);
      }
    });
  });

  it("omits unsupported page modification timestamps", () => {
    expect(read("public/sitemap.xml")).not.toMatch(/<lastmod\b/);
  });

  it("keeps crawlers allowed and advertises the primary-domain sitemap once", () => {
    const robots = read("public/robots.txt");
    expect(robots.split("\n").filter(line => line.startsWith("Sitemap:"))).toEqual(["Sitemap: https://nexus.aibase3.com/sitemap.xml"]);
    expect(robots).not.toMatch(/Disallow:\s*\//);
  });

  it("reuses the installed social image rather than replacing imagery", () => {
    const image = read("index.html").match(/property="og:image" content="([^"]+)"/)?.[1];
    expect(image).toBe("https://nexus.aibase3.com/__l5e/assets-v1/21e00cb8-e589-4642-ab98-02fea9ee7b63/rotunda-hero.png");
    expect(SHARE_IMAGE).toBe(image);
  });

  it("limits structured organization and founder data to the verified facts", () => {
    const json = read("index.html").match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
    expect(json).toBeDefined();
    const schema = JSON.parse(json ?? "null");
    expect(schema).toEqual({
      "@context": "https://schema.org", "@type": "Organization", name: "AI Base³ Solutions LLC",
      address: { "@type": "PostalAddress", addressLocality: "St. Louis", addressRegion: "MO" },
      founder: {
        "@type": "Person", name: "Anthony McGee", jobTitle: "AI Solutions Architect",
        description: "27,000+ verified industrial field hours.",
        hasCredential: {
          "@type": "EducationalOccupationalCredential", name: "AI: Implications for Business Strategy",
          recognizedBy: { "@type": "Organization", name: "MIT Sloan" },
          description: "One of 50 professional certifications.",
        },
      },
    });
  });
});