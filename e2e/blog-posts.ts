import { listPosts } from "../src/lib/blog";

// Entwürfe und veröffentlichte Beiträge aus content/blog lesen, statt Slugs
// fest einzutragen: Gibt Mitsch einen Entwurf frei (D-153), bleiben die Tests
// gültig.
const all = listPosts({ includeDrafts: true });

export const draftSlugs = all.filter((p) => p.draft).map((p) => p.slug);
export const publishedSlugs = all.filter((p) => !p.draft).map((p) => p.slug);
