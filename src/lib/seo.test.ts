import { describe, expect, it } from "vitest";

import type { PostMeta } from "@/lib/blog";
import { PLANS } from "@/lib/plans";
import {
  buildPostStructuredData,
  buildRobots,
  buildSitemap,
  buildStructuredData,
  isSearchBot,
  jsonLd,
  PRIVATE_PATHS,
} from "@/lib/seo";

const base = "https://roses-gallery.app";
const post = (slug: string, draft = false): PostMeta => ({
  slug,
  title: slug,
  description: "d",
  date: "2026-11-20",
  author: "a",
  draft,
});

describe("buildSitemap", () => {
  it("lists website pages and published posts only", () => {
    const urls = buildSitemap(base, [post("live"), post("entwurf", true)]).map(
      (e) => e.url,
    );
    expect(urls).toEqual([
      base,
      `${base}/preise`,
      `${base}/fuer-fotografen`,
      `${base}/fuer-videografen`,
      `${base}/rechner/speicherplatz`,
      `${base}/vergleich/pixieset-alternative`,
      `${base}/vergleich/pic-time-alternative`,
      `${base}/blog`,
      `${base}/kontakt`,
      `${base}/impressum`,
      `${base}/datenschutz`,
      `${base}/agb`,
      `${base}/blog/live`,
    ]);
    for (const url of urls) {
      for (const p of PRIVATE_PATHS) expect(url).not.toContain(`${base}${p}`);
    }
  });
});

describe("demo gallery", () => {
  it("is in the sitemap only once real material is in place (D-172)", () => {
    const has = (ready: boolean) =>
      buildSitemap(base, [], ready).some((e) => e.url === `${base}/demo`);
    expect(has(true)).toBe(true);
    expect(has(false)).toBe(false);
  });
});

describe("buildRobots", () => {
  it("allows the website and blocks app, api, galleries and login", () => {
    const robots = buildRobots(base);
    expect(robots.rules).toEqual([
      {
        // must be able to read the noindex of galleries and login (D-171)
        userAgent: ["Googlebot", "Bingbot"],
        allow: "/",
        disallow: ["/dashboard", "/api"],
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/api", "/g/", "/login"],
      },
    ]);
    expect(robots.sitemap).toBe(`${base}/sitemap.xml`);
  });
});

describe("isSearchBot", () => {
  it("recognises Google and Bing, not visitors", () => {
    expect(
      isSearchBot("Mozilla/5.0 (compatible; Googlebot/2.1; +http://x)"),
    ).toBe(true);
    expect(isSearchBot("Mozilla/5.0 (compatible; bingbot/2.0)")).toBe(true);
    expect(isSearchBot("Mozilla/5.0 (iPhone) Safari/604.1")).toBe(false);
    expect(isSearchBot(null)).toBe(false);
  });
});

describe("buildPostStructuredData", () => {
  it("describes the article and its breadcrumbs", () => {
    const [article, crumbs] = buildPostStructuredData(
      base,
      { ...post("live"), author: "Roses Gallery" },
      { home: "Start", blog: "Blog" },
    );
    expect(article).toMatchObject({
      "@type": "BlogPosting",
      headline: "live",
      datePublished: "2026-11-20",
      mainEntityOfPage: `${base}/blog/live`,
      author: { "@type": "Organization" },
    });
    expect(article).not.toHaveProperty("image");
    expect(crumbs).toMatchObject({
      "@type": "BreadcrumbList",
      itemListElement: [
        { position: 1, name: "Start", item: base },
        { position: 2, name: "Blog", item: `${base}/blog` },
        { position: 3, name: "live", item: `${base}/blog/live` },
      ],
    });
  });
});

describe("buildStructuredData", () => {
  it("publishes prices straight from plans.ts", () => {
    const [org, app] = buildStructuredData(base, "Galerien");
    expect(org).toMatchObject({
      "@type": "Organization",
      url: base,
      logo: `${base}/logo.png`,
    });
    expect(app["@type"]).toBe("SoftwareApplication");
    const offers = (app as { offers: { name: string; price: string }[] })
      .offers;
    expect(offers.map((o) => [o.name, o.price])).toEqual([
      ["Free", "0.00"],
      ...(["bud", "bloom", "bouquet"] as const).map((id) => [
        PLANS[id].name,
        (PLANS[id].priceMonthlyCents! / 100).toFixed(2),
      ]),
    ]);
  });

  it("escapes markup in JSON-LD", () => {
    expect(jsonLd({ x: "</script><script>" })).not.toContain("</script>");
  });
});
