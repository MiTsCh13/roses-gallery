// SEO-Bausteine der Website: Sitemap, robots.txt, JSON-LD. Alles rein,
// damit es ohne Next-Laufzeit testbar ist.
import type { MetadataRoute } from "next";

import type { PostMeta } from "@/lib/blog";
import { DEMO_PATH, DEMO_READY } from "@/lib/demo-gallery";
import { PLANS, PURCHASABLE_PLAN_IDS } from "@/lib/plans";

export const SITE_NAME = "Roses Gallery";

/** Öffentliche Website-Seiten (ohne Blogbeiträge). */
export const WEBSITE_PATHS = [
  "/",
  "/preise",
  "/fuer-fotografen",
  "/fuer-videografen",
  "/rechner/speicherplatz",
  "/vergleich/pixieset-alternative",
  "/vergleich/pic-time-alternative",
  "/blog",
  "/kontakt",
  "/impressum",
  "/datenschutz",
  "/agb",
] as const;

/** Nie indexieren (und nie in der Sitemap): App, API, Kundengalerien, Login. */
export const PRIVATE_PATHS = ["/dashboard", "/api", "/g/", "/login"] as const;

/**
 * Google und Bing dürfen Galerien und Login abrufen, damit sie dort das
 * `noindex` sehen (next.config.ts). Sonst kann die nackte URL trotz Sperre im
 * Index landen, sobald sie jemand verlinkt (D-171).
 */
export const NOINDEX_CRAWLERS = ["Googlebot", "Bingbot"] as const;
const CRAWLER_BLOCKED_PATHS = ["/dashboard", "/api"] as const;

const SEARCH_BOT = /googlebot|google-inspectiontool|bingbot/i;

/** Abrufe von Google/Bing zählen nicht als Galerie-Aufruf (D-171). */
export function isSearchBot(userAgent: string | null | undefined): boolean {
  return !!userAgent && SEARCH_BOT.test(userAgent);
}

export function buildSitemap(
  base: string,
  posts: PostMeta[],
  demoReady = DEMO_READY,
): MetadataRoute.Sitemap {
  const paths = demoReady ? [...WEBSITE_PATHS, DEMO_PATH] : WEBSITE_PATHS;
  const pages = paths.map((path) => ({
    url: `${base}${path === "/" ? "" : path}`,
    changeFrequency: path === "/blog" ? ("weekly" as const) : undefined,
    priority: path === "/" ? 1 : undefined,
  }));
  const blog = posts
    .filter((post) => !post.draft)
    .map((post) => ({
      url: `${base}/blog/${post.slug}`,
      lastModified: post.date,
    }));
  return [...pages, ...blog];
}

export function buildRobots(base: string): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: [...NOINDEX_CRAWLERS],
        allow: "/",
        disallow: [...CRAWLER_BLOCKED_PATHS],
      },
      { userAgent: "*", allow: "/", disallow: [...PRIVATE_PATHS] },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}

/** JSON-LD für die Startseite: Organisation + Software mit Preisen aus plans.ts. */
export function buildStructuredData(base: string, description: string) {
  const offers = PURCHASABLE_PLAN_IDS.map((id) => {
    const plan = PLANS[id];
    return {
      "@type": "Offer",
      name: plan.name,
      price: (plan.priceMonthlyCents! / 100).toFixed(2),
      priceCurrency: "EUR",
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: (plan.priceMonthlyCents! / 100).toFixed(2),
        priceCurrency: "EUR",
        billingDuration: "P1M",
      },
      url: `${base}/preise`,
    };
  });
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE_NAME,
      url: base,
      logo: `${base}/logo.png`,
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description,
      url: base,
      offers: [
        {
          "@type": "Offer",
          name: PLANS.free.name,
          price: "0.00",
          priceCurrency: "EUR",
          url: `${base}/preise`,
        },
        ...offers,
      ],
    },
  ];
}

/** JSON-LD für einen Blogbeitrag: Artikel + Brotkrumen. */
export function buildPostStructuredData(
  base: string,
  post: PostMeta,
  labels: { home: string; blog: string },
) {
  const url = `${base}/blog/${post.slug}`;
  const publisher = {
    "@type": "Organization",
    name: SITE_NAME,
    url: base,
    logo: { "@type": "ImageObject", url: `${base}/logo.png` },
  };
  const crumbs = [
    { name: labels.home, item: base },
    { name: labels.blog, item: `${base}/blog` },
    { name: post.title, item: url },
  ];
  return [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.description,
      datePublished: post.date,
      inLanguage: "de",
      mainEntityOfPage: url,
      url,
      ...(post.cover ? { image: `${base}${post.cover}` } : {}),
      author:
        post.author === SITE_NAME
          ? { "@type": "Organization", name: SITE_NAME, url: base }
          : { "@type": "Person", name: post.author },
      publisher,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((crumb, i) => ({
        "@type": "ListItem",
        position: i + 1,
        ...crumb,
      })),
    },
  ];
}

/** JSON für ein `<script type="application/ld+json">` (kein `</script>`-Ausbruch). */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
