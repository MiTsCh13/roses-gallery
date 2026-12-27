import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Static check: follow the imports of every route and compare the namespaces
// used in client components with those its layouts and page provide through
// <ClientMessages>. Without it, a missing namespace only shows up as a raw key.
const SRC = resolve(process.cwd(), "src");
const APP = join(SRC, "app");
const read = (file: string) => readFileSync(file, "utf8");

function resolveImport(spec: string, from: string) {
  const base = spec.startsWith("@/")
    ? join(SRC, spec.slice(2))
    : spec.startsWith(".")
      ? resolve(dirname(from), spec)
      : null;
  if (!base) return null;
  return (
    [".tsx", ".ts", "/index.ts", "/index.tsx"]
      .map((ext) => base + ext)
      .find((file) => existsSync(file)) ?? null
  );
}

function usedNamespaces(entry: string) {
  const used = new Set<string>();
  const seen = new Set<string>();
  const visit = (file: string, inClient: boolean) => {
    const source = read(file);
    const client = inClient || /^\s*["']use client["']/.test(source);
    const key = `${file}:${client}`;
    if (seen.has(key)) return;
    seen.add(key);
    if (/^\s*["']use server["']/.test(source)) return;
    if (client) {
      for (const m of source.matchAll(/useTranslations\(\s*["'`](\w+)/g))
        used.add(m[1]);
    }
    for (const m of source.matchAll(/(?:from|import\()\s*["']([^"']+)["']/g)) {
      const next = resolveImport(m[1], file);
      if (next) visit(next, client);
    }
  };
  visit(entry, false);
  return used;
}

function providedBy(file: string) {
  const names = new Set<string>();
  for (const m of read(file).matchAll(
    /<ClientMessages\s+namespaces=\{\[([^\]]*)\]\}/g,
  ))
    for (const n of m[1].matchAll(/["'](\w+)["']/g)) names.add(n[1]);
  return names;
}

const routes = readdirSync(APP, { recursive: true, encoding: "utf8" })
  .filter((f) => /(^|\/)(page|layout|not-found)\.tsx$/.test(f))
  .sort();

describe("client messages", () => {
  it.each(routes)("%s provides the namespaces its client code uses", (f) => {
    const file = join(APP, f);
    const provided = providedBy(file);
    for (let dir = dirname(file); dir.startsWith(APP); dir = dirname(dir)) {
      const layout = join(dir, "layout.tsx");
      if (existsSync(layout))
        for (const n of providedBy(layout)) provided.add(n);
    }
    const missing = [...usedNamespaces(file)].filter((n) => !provided.has(n));
    expect(missing).toEqual([]);
  });

  it("the check finds client namespaces at all", () => {
    const page = join(APP, "g/[slug]/page.tsx");
    expect([...usedNamespaces(page)]).toContain("PublicGallery");
  });
});
