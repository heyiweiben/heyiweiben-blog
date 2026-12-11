import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";

const manifest = JSON.parse(await fs.readFile("app/generated/content.json", "utf8"));
const postFiles = (await fs.readdir("content/posts")).filter((file) => file.endsWith(".md") && file !== "_index.md");
const expected = new Set();
const newsFiles = (await fs.readdir("content/news")).filter((file) => file.endsWith(".md"));

for (const file of postFiles) {
  const source = await fs.readFile(path.join("content/posts", file), "utf8");
  const parsed = matter(source);
  if (parsed.data.draft === true) continue;
  expected.add(String(parsed.data.slug ?? path.basename(file, path.extname(file))));
}

if (manifest.posts.length !== expected.size) {
  throw new Error(`expected ${expected.size} public posts, found ${manifest.posts.length}`);
}
for (const post of manifest.posts) {
  if (!expected.has(post.slug)) throw new Error(`unexpected public post: ${post.slug}`);
  if (post.draft !== false) throw new Error(`draft leaked: ${post.slug}`);
  if (!post.html || !post.title || !post.date) throw new Error(`incomplete post: ${post.slug}`);
  if (!post.permalink?.startsWith("/") || !post.permalink.endsWith("/")) {
    throw new Error(`invalid permalink: ${post.slug}`);
  }
  if (!["article", "journey"].includes(post.layout)) throw new Error(`invalid layout: ${post.slug}`);
  if (!Array.isArray(post.headings)) throw new Error(`headings missing: ${post.slug}`);
  for (const heading of post.headings) {
    if (![2, 3].includes(heading.depth) || !heading.id || !heading.text) {
      throw new Error(`invalid heading entry: ${post.slug}`);
    }
    if (!post.bodyHtml.includes(`<h${heading.depth} id="${heading.id}">`)) {
      throw new Error(`heading anchor missing from HTML: ${post.slug}#${heading.id}`);
    }
  }
}
for (const slug of expected) {
  if (!manifest.posts.some((post) => post.slug === slug)) throw new Error(`missing public post: ${slug}`);
}
const xibei = manifest.posts.find((post) => post.slug === "xibei-73-days");
if (!xibei) throw new Error("missing journey article index: xibei-73-days");
if (xibei.permalink !== "/journeys/xibei-73-days/" || xibei.layout !== "journey") {
  throw new Error("journey article index does not target the standalone roadbook");
}
if (!xibei.categories.includes("生活札记") || !xibei.series.includes("西北行")) {
  throw new Error("journey article taxonomy is incomplete");
}
if (manifest.news.length !== newsFiles.length) {
  throw new Error(`expected ${newsFiles.length} news issues, found ${manifest.news.length}`);
}
for (const issue of manifest.news) {
  if (!issue.date || !issue.title || !issue.summary || !issue.bodyHtml) {
    throw new Error(`incomplete news issue: ${issue.date || "unknown"}`);
  }
  if (issue.permalink !== `/news/${issue.date}/`) {
    throw new Error(`invalid news permalink: ${issue.date}`);
  }
  if (!issue.sources?.length || issue.sources.some((source) => !source.title || !source.url || !source.publisher)) {
    throw new Error(`news sources missing: ${issue.date}`);
  }

  const sourcePath = path.join("content/news", `${issue.date}.md`);
  const source = await fs.readFile(sourcePath, "utf8");
  const body = matter(source).content.trimStart();
  if (!body.startsWith("## 今天怎么看")) {
    throw new Error(`news issue must open with 今天怎么看: ${issue.date}`);
  }
  const publicProcessPhrases = ["已打开核验", "已经打开核验", "本轮主线", "## 今日观察", "对我们意味着什么"];
  const leakedPhrase = publicProcessPhrases.find((phrase) => body.includes(phrase));
  if (leakedPhrase) {
    throw new Error(`public news contains internal/report wording (${leakedPhrase}): ${issue.date}`);
  }
}
console.log(`content test: ${expected.size} published posts and ${manifest.news.length} news issues present; drafts excluded`);
