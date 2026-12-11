import fs from "node:fs";
import path from "node:path";
import type { Config } from "@react-router/dev/config";

type Manifest = {
  posts: Array<{ slug: string; layout: "article" | "journey"; categories: string[]; tags: string[]; series: string[] }>;
  news: Array<{ date: string }>;
};

function loadManifest(): Manifest {
  const target = path.resolve("app/generated/content.json");
  if (!fs.existsSync(target)) return { posts: [], news: [] };
  return JSON.parse(fs.readFileSync(target, "utf8")) as Manifest;
}

const manifest = loadManifest();
const paths = new Set(["/", "/posts", "/news", "/about", "/categories", "/tags", "/series", "/404"]);

for (const post of manifest.posts) {
  if (post.layout === "article") paths.add(`/posts/${post.slug}`);
}
for (const issue of manifest.news) {
  paths.add(`/news/${issue.date}`);
}
for (const term of new Set(manifest.posts.flatMap((post) => post.categories))) {
  paths.add(`/categories/${encodeURIComponent(term)}`);
}
for (const term of new Set(manifest.posts.flatMap((post) => post.tags))) {
  paths.add(`/tags/${encodeURIComponent(term)}`);
}
for (const term of new Set(manifest.posts.flatMap((post) => post.series))) {
  paths.add(`/series/${encodeURIComponent(term)}`);
}

export default {
  ssr: true,
  // Cloudflare serves only the prerendered files, so there is no runtime
  // /__manifest endpoint. Embed the complete route manifest in every page.
  routeDiscovery: { mode: "initial" },
  prerender: [...paths],
} satisfies Config;
