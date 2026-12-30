import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";

const manifest = JSON.parse(await fs.readFile("app/generated/content.json", "utf8"));
const postFiles = (await fs.readdir("content/posts")).filter((file) => file.endsWith(".md") && file !== "_index.md");
const expected = new Set();
const newsFiles = (await fs.readdir("content/news")).filter((file) => file.endsWith(".md"));

function dateOnly(value) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value ?? "").slice(0, 10);
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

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

const publishedNews = [];
const draftNews = [];
for (const file of newsFiles) {
  const source = await fs.readFile(path.join("content/news", file), "utf8");
  const parsed = matter(source);
  const fileDate = path.basename(file, path.extname(file));
  const date = dateOnly(parsed.data.date ?? fileDate);
  const record = { file, parsed, fileDate, date, body: parsed.content.trimStart() };
  if (parsed.data.draft === true) draftNews.push(record);
  else publishedNews.push(record);
}

if (manifest.news.length !== publishedNews.length) {
  throw new Error(`expected ${publishedNews.length} public news issues, found ${manifest.news.length}`);
}

const dateOwners = new Map();
for (const record of publishedNews) {
  if (!isValidDate(record.fileDate)) throw new Error(`news filename must be YYYY-MM-DD.md: ${record.file}`);
  if (record.date !== record.fileDate) throw new Error(`news date must match filename: ${record.file}`);
  if (dateOwners.has(record.date)) {
    throw new Error(`duplicate news date ${record.date}: ${dateOwners.get(record.date)} and ${record.file}`);
  }
  dateOwners.set(record.date, record.file);
}

const publicProcessPhrases = [
  "已打开核验",
  "已经打开核验",
  "本轮主线",
  "## 今日观察",
  "对我们意味着什么",
  "内部提醒",
  "董事长办公室",
  "董事长群",
  "CURRENT-STRATEGY",
  "CURRENT-PORTFOLIO",
  "/Users/hehaoguo",
  "你应该怎么做",
  "建议你立即",
];

const manifestDates = new Set();
const manifestPermalinks = new Set();
for (const issue of manifest.news) {
  if (!issue.date || !issue.title || !issue.summary || !issue.bodyHtml) {
    throw new Error(`incomplete news issue: ${issue.date || "unknown"}`);
  }
  if (!isValidDate(issue.date)) throw new Error(`invalid news date: ${issue.date}`);
  if (manifestDates.has(issue.date)) throw new Error(`duplicate news date in manifest: ${issue.date}`);
  manifestDates.add(issue.date);
  if (manifestPermalinks.has(issue.permalink)) throw new Error(`duplicate news permalink: ${issue.permalink}`);
  manifestPermalinks.add(issue.permalink);
  if (issue.permalink !== `/news/${issue.date}/`) {
    throw new Error(`invalid news permalink: ${issue.date}`);
  }
  if (!issue.sources?.length || issue.sources.some((source) => !source.title || !source.url || !source.publisher)) {
    throw new Error(`news sources missing: ${issue.date}`);
  }

  const record = publishedNews.find((entry) => entry.date === issue.date);
  if (!record) throw new Error(`news source file missing: ${issue.date}`);
  if (issue.legacySections) {
    if (!record.body.startsWith("## 今天怎么看")) {
      throw new Error(`news issue must open with 今天怎么看: ${issue.date}`);
    }
    if ((record.body.match(/^## 今天怎么看\s*$/gm) ?? []).length !== 1) {
      throw new Error(`news issue must contain exactly one 今天怎么看: ${issue.date}`);
    }
  } else {
    const blocks = record.body.trim().split(/\r?\n[ \t]*\r?\n+/);
    const titles = new Set([issue.title.trim()]);
    const cited = new Set();
    if (![3, 5, 7].includes(blocks.length) || /今天怎么看|今日重点|今日观察|今日点评|午后特别版/.test([issue.title, issue.summary, record.body].join("\n"))) {
      throw new Error("news must contain 2–4 direct stories with no digest sections: " + issue.date);
    }
    for (const [i, block] of blocks.entries()) {
      if (i % 2) {
        const title = block.match(/^## ([^#\r\n].*)$/)?.[1].trim();
        if (!title || titles.has(title) || /^(目录|导读|今日新闻|今日看点|重点新闻)$/.test(title)) {
          throw new Error("expected a unique story headline: " + issue.date);
        }
        titles.add(title);
        continue;
      }
      const refs = [...block.matchAll(/\[(\d+)\]\((https:\/\/[^)\s]+)\)/g)];
      if (/^\s*(?:#|[-*+]\s|\d+[.、]\s)/m.test(block) || (block.match(/[\u4e00-\u9fff]/g) ?? []).length < 20 ||
          !refs.length || refs.length !== (block.match(/https?:\/\//gi) ?? []).length) {
        throw new Error("expected a story paragraph with inline sources: " + issue.date);
      }
      for (const [, number, url] of refs) {
        if (String(Number(number)) !== number || issue.sources[Number(number) - 1]?.url !== url) {
          throw new Error("citation does not match numbered source: " + issue.date);
        }
        cited.add(url);
      }
    }
    if (cited.size !== issue.sources.length) throw new Error("uncited news source: " + issue.date);
  }

  const publicText = [
    issue.title,
    issue.summary,
    record.body,
    ...issue.sources.flatMap((source) => [source.title, source.publisher, source.url]),
  ].join("\n");
  const leakedPhrase = publicProcessPhrases.find((phrase) => publicText.includes(phrase));
  if (leakedPhrase) {
    throw new Error(`public news contains internal/report wording (${leakedPhrase}): ${issue.date}`);
  }

  const sourceUrls = new Set();
  for (const source of issue.sources) {
    let url;
    try {
      url = new URL(source.url);
    } catch {
      throw new Error(`invalid news source URL (${source.url}): ${issue.date}`);
    }
    if (url.protocol !== "https:") throw new Error(`news source URL must use https (${source.url}): ${issue.date}`);
    if (sourceUrls.has(source.url)) throw new Error(`duplicate news source URL (${source.url}): ${issue.date}`);
    sourceUrls.add(source.url);
    if (!record.body.includes(source.url)) {
      throw new Error(`news source is not cited in body (${source.url}): ${issue.date}`);
    }
  }
}

for (const record of draftNews) {
  if (!publishedNews.some((issue) => issue.date === record.date) && manifest.news.some((issue) => issue.date === record.date)) {
    throw new Error(`draft news leaked into manifest: ${record.file}`);
  }
}

console.log(`content test: ${expected.size} published posts and ${manifest.news.length} news issues present; drafts excluded`);
