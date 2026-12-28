import { expect, test } from "@playwright/test";

import messages from "../messages/de.json";
import { draftSlugs, publishedSlugs } from "./blog-posts";

test("sitemap lists website pages but no app routes", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBe(true);
  const xml = await response.text();
  for (const path of ["/preise", "/blog", "/impressum"]) {
    expect(xml).toContain(`${path}</loc>`);
  }
  for (const path of ["/dashboard", "/api", "/g/", "/login"]) {
    expect(xml).not.toContain(path);
  }
  // Entwürfe erscheinen nicht.
  for (const slug of draftSlugs) expect(xml).not.toContain(`/blog/${slug}<`);
  for (const slug of publishedSlugs) {
    expect(xml).toContain(`/blog/${slug}</loc>`);
  }
});

test("robots.txt blocks app and api; only Google and Bing may read noindex pages", async ({
  request,
}) => {
  const text = await (await request.get("/robots.txt")).text();
  const groups = text.split(/\n\s*\n/);
  const group = (agent: string) =>
    groups.find((g) => g.includes(`User-Agent: ${agent}\n`)) ?? "";
  for (const path of ["/dashboard", "/api", "/g/", "/login"]) {
    expect(group("*")).toContain(`Disallow: ${path}`);
  }
  for (const agent of ["Googlebot", "Bingbot"]) {
    expect(group(agent)).toContain("Disallow: /dashboard");
    expect(group(agent)).toContain("Disallow: /api");
    expect(group(agent)).not.toContain("Disallow: /g/");
    expect(group(agent)).not.toContain("Disallow: /login");
  }
  expect(text).toMatch(/Sitemap: https?:\/\/\S+\/sitemap\.xml/);
});

test("client galleries and the app are noindex", async ({ page, request }) => {
  const gallery = await request.get("/g/gibt-es-nicht");
  expect(gallery.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  await page.goto("/g/gibt-es-nicht");
  const robots = await page
    .locator('meta[name="robots"]')
    .evaluateAll((metas) => metas.map((m) => m.getAttribute("content")));
  expect(robots.length).toBeGreaterThan(0);
  for (const content of robots) expect(content).toContain("noindex");
  const login = await request.get("/login");
  expect(login.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  const home = await request.get("/");
  expect(home.headers()["x-robots-tag"]).toBeUndefined();
});

test("website pages carry canonical, open graph and JSON-LD", async ({
  page,
  request,
}) => {
  await page.goto("/preise");
  await expect(page).toHaveTitle(
    "Preise: Online-Galerie für Hochzeitsfotografen | Roses Gallery",
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /\/preise$/,
  );

  await page.goto("/");
  await expect(page).toHaveTitle(
    "Online-Galerie für Hochzeitsfotografen & Videografen | Roses Gallery",
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /^https?:\/\/[^/]+\/?$/,
  );
  const ogImage = await page
    .locator('meta[property="og:image"]')
    .first()
    .getAttribute("content");
  expect(ogImage).toMatch(/^https?:\/\/.+\/opengraph-image/);
  const image = await request.get(new URL(ogImage!).pathname);
  expect(image.headers()["content-type"]).toBe("image/png");

  const ld = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ??
      "[]",
  ) as { "@type": string; offers?: { price: string }[] }[];
  expect(ld.map((x) => x["@type"])).toEqual([
    "Organization",
    "SoftwareApplication",
  ]);
  expect(ld[1].offers?.length).toBe(4);
});

test("www host redirects permanently to the apex domain", async ({
  request,
}) => {
  const res = await request.get("/preise?x=1", {
    headers: { host: "www.roses-gallery.app" },
    maxRedirects: 0,
  });
  expect(res.status()).toBe(308);
  expect(res.headers().location).toBe("https://roses-gallery.app/preise?x=1");

  const apex = await request.get("/preise", { maxRedirects: 0 });
  expect(apex.status()).toBe(200);
});

test("logo: header mark, favicon, apple icon and logo file", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("banner").getByTestId("brand-mark").first(),
  ).toBeVisible();
  const icon = await page
    .locator('link[rel="icon"][type="image/svg+xml"]')
    .getAttribute("href");
  expect(icon).toMatch(/^\/icon\.svg/);
  for (const path of [icon!, "/apple-icon.png", "/logo.png"]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
  }
});

test("audience pages: own title, canonical, links from home and sitemap", async ({
  page,
  request,
}) => {
  const pages = [
    {
      path: "/fuer-fotografen",
      h1: "Die Online-Galerie für deine Hochzeitsfotos",
      title: /Hochzeitsfotos online ausliefern für Hochzeitsfotografen/,
      link: "Für Fotograf:innen",
      other: "Für Videograf:innen",
    },
    {
      path: "/fuer-videografen",
      h1: "Hochzeitsfilme online übergeben – in bis zu 4K",
      title: /Hochzeitsvideos online ausliefern für Videografen/,
      link: "Für Videograf:innen",
      other: "Für Fotograf:innen",
    },
  ];
  for (const p of pages) {
    await page.goto("/");
    await page
      .getByRole("main")
      .getByRole("link", { name: new RegExp(p.link) })
      .first()
      .click();
    await expect(page).toHaveURL(new RegExp(`${p.path}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(p.h1);
    await expect(page).toHaveTitle(p.title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      new RegExp(`${p.path}$`),
    );
    await expect(
      page.getByRole("main").getByRole("link", { name: p.other }),
    ).toBeVisible();
  }
  // Drafts are never linked; the published post is.
  await page.goto("/fuer-videografen");
  for (const slug of draftSlugs) {
    await expect(page.locator(`a[href="/blog/${slug}"]`)).toHaveCount(0);
  }
  await expect(
    page.locator('a[href="/blog/galerie-link-statt-dropbox"]'),
  ).toHaveCount(1);

  for (const path of ["/", "/fuer-fotografen"]) {
    await page.goto(path);
    await expect(
      page.locator('main a[href="/blog/hochzeitsfotos-ausliefern"]'),
    ).toHaveCount(1);
  }

  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("/fuer-fotografen</loc>");
  expect(xml).toContain("/fuer-videografen</loc>");
});

test("blog posts carry JSON-LD and a further reading block", async ({
  page,
}) => {
  for (const slug of publishedSlugs) {
    await page.goto(`/blog/${slug}`);
    const ld = JSON.parse(
      (await page
        .locator('script[type="application/ld+json"]')
        .textContent()) ?? "[]",
    ) as { "@type": string }[];
    expect(ld.map((x) => x["@type"])).toEqual([
      "BlogPosting",
      "BreadcrumbList",
    ]);
    const links = await page
      .getByRole("region", { name: "Weiterlesen" })
      .getByRole("link")
      .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    expect(links.length).toBeGreaterThan(0);
    expect(links).not.toContain(`/blog/${slug}`);
    for (const draft of draftSlugs) {
      expect(links).not.toContain(`/blog/${draft}`);
    }
  }
});

test("website pages have one h1 and their own title and description", async ({
  request,
}) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const paths = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(
    (m) => new URL(m[1]).pathname,
  );
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const path of paths) {
    const html = await (await request.get(path)).text();
    expect(html.match(/<h1[\s>]/g), path).toHaveLength(1);
    titles.add(/<title>(.*?)<\/title>/.exec(html)?.[1] ?? "");
    descriptions.add(
      /<meta name="description" content="(.*?)"/.exec(html)?.[1] ?? "",
    );
  }
  expect(titles.size).toBe(paths.length);
  expect(descriptions.size).toBe(paths.length);
  // Platzhalter für Screenshots (D-165) gehen nie live.
  const home = await (await request.get("/")).text();
  expect(home).not.toContain("screenshot-placeholder");
});

test("legal pages show their text without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const key of ["impressum", "datenschutz", "agb"] as const) {
    await page.goto(`/${key}`);
    const { sections } = messages.Legal[key];
    await expect(
      page.getByRole("heading", { level: 2, name: sections[0].heading }),
    ).toBeVisible();
  }
  await context.close();
});

test("public pages carry only the texts they need", async ({ request }) => {
  const start = await (await request.get("/")).text();
  // dashboard and legal texts used to be part of every page
  expect(start).not.toContain(messages.Galleries.watermarkOpacity);
  expect(start).not.toContain(messages.Legal.agb.sections[0].heading);
});
