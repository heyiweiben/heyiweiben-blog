import fs from "node:fs/promises";
import { escapeHtml } from "./site-layout-fixtures.mjs";

const siteUrl = process.env.SITE_URL || "https://heyiweiben.com";
const date = process.argv[2];
const commitArg = process.argv[3];
const attempts = Number(process.env.DEPLOY_VERIFY_ATTEMPTS || 20);
const intervalMs = Number(process.env.DEPLOY_VERIFY_INTERVAL_MS || 30000);

if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? "")) {
  throw new Error("usage: node scripts/verify-deployment.mjs YYYY-MM-DD [commit]");
}

const localMeta = JSON.parse(await fs.readFile("build/client/build-meta.json", "utf8"));
const manifest = JSON.parse(await fs.readFile("app/generated/content.json", "utf8"));
const issue = manifest.news.find((entry) => entry.date === date);
if (!issue) throw new Error(`local news issue not found: ${date}`);
const expectedCommit = commitArg || localMeta.commit;

async function fetchText(path) {
  const separator = path.includes("?") ? "&" : "?";
  const response = await fetch(`${siteUrl}${path}${separator}verify=${encodeURIComponent(expectedCommit)}-${Date.now()}`, {
    headers: { "cache-control": "no-cache" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
  return response.text();
}

async function fetchJson(path) {
  return JSON.parse(await fetchText(path));
}

let deployedMeta;
let lastError;
for (let attempt = 1; attempt <= attempts; attempt += 1) {
  try {
    deployedMeta = await fetchJson("/build-meta.json");
    if (deployedMeta.commit !== expectedCommit) {
      throw new Error(`deployed commit ${deployedMeta.commit} does not match ${expectedCommit}`);
    }
    if (deployedMeta.newsDigest !== localMeta.newsDigest) {
      throw new Error("deployed news digest does not match local build");
    }
    break;
  } catch (error) {
    lastError = error;
    if (attempt === attempts) break;
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}
if (!deployedMeta || deployedMeta.commit !== expectedCommit || deployedMeta.newsDigest !== localMeta.newsDigest) {
  throw new Error(`deployment was not verified: ${lastError?.message || "unknown error"}`);
}

const [indexHtml, issueHtml, rss, sitemap] = await Promise.all([
  fetchText("/news/"),
  fetchText(`/news/${date}/`),
  fetchText("/news/index.xml"),
  fetchText("/sitemap.xml"),
]);
const absoluteUrl = `${siteUrl}/news/${date}/`;
const rssCount = rss.split(`<link>${absoluteUrl}</link>`).length - 1;
const sitemapCount = sitemap.split(`<loc>${absoluteUrl}</loc>`).length - 1;
const banned = ["已打开核验", "已经打开核验", "本轮主线", "今日观察", "对我们意味着什么", "内部提醒"];

const titleAttribute = `data-issue-title="${escapeHtml(issue.title)}"`;
const indexMain = indexHtml.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] ?? "";
const indexRow = [...indexMain.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/g)].find(([row]) =>
  row.split(">")[0].includes(titleAttribute))?.[0];
if (!indexRow?.match(/<h2\b[^>]*>[\s\S]*?<\/h2>/)?.[0].includes(`href="${issue.permalink}"`)) {
  throw new Error("news index does not contain the expected issue title and linked entry");
}
const masthead = issueHtml.match(/<header\b[^>]*class="news-masthead"[^>]*>[\s\S]*?<\/header>/)?.[0] ?? "";
if (!masthead.split(">")[0].includes(titleAttribute) || !masthead.match(/<h1\b[^>]*>([^<]+)<\/h1>/)?.[1].trim() ||
    !issueHtml.includes(`<title>${escapeHtml(issue.title)}｜何以为本</title>`)) {
  throw new Error("news issue page does not contain the expected title and masthead");
}
if (issue.legacySections) {
  if (!issueHtml.includes("今天怎么看")) throw new Error("news issue page does not contain 今天怎么看");
} else {
  const main = issueHtml.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] ?? "";
  if (/今天怎么看|今日重点|article-toc|news-masthead__summary/.test(main) ||
      !masthead.includes(">" + escapeHtml(issue.title) + "</h1>") ||
      !/^\s*<p>/.test(issue.bodyHtml) || !main.includes(issue.bodyHtml)) {
    throw new Error("deployed news must open directly with the expected stories");
  }
}
if (banned.some((phrase) => issueHtml.includes(phrase))) throw new Error("news issue page contains blocked internal/report wording");
if (!issueHtml.includes(`<link rel="canonical" href="${absoluteUrl}"`)) throw new Error("news issue canonical URL is incorrect");
if (rssCount !== 1) throw new Error(`news URL appears ${rssCount} times in RSS`);
if (sitemapCount !== 1) throw new Error(`news URL appears ${sitemapCount} times in sitemap`);
for (const source of issue.sources) {
  if (!issueHtml.includes(source.title) || !issueHtml.includes(source.publisher)) {
    throw new Error(`deployed source is incomplete: ${source.title}`);
  }
}

console.log(JSON.stringify({
  ok: true,
  date,
  commit: expectedCommit,
  newsDigest: localMeta.newsDigest,
  sourceCount: issue.sources.length,
  url: absoluteUrl,
}, null, 2));
