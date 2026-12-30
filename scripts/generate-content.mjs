import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";

const root = process.cwd();
const postsDir = path.join(root, "content", "posts");
const newsDir = path.join(root, "content", "news");
const output = path.join(root, "app", "generated", "content.json");

function nodeText(node) {
  if (node.type === "text") return node.value;
  if (!Array.isArray(node.children)) return "";
  return node.children.map(nodeText).join("");
}

function collectHeadings() {
  return (tree, file) => {
    const headings = [];

    function visit(node) {
      if (
        node.type === "element"
        && (node.tagName === "h2" || node.tagName === "h3")
        && typeof node.properties?.id === "string"
      ) {
        headings.push({
          depth: Number(node.tagName.slice(1)),
          id: node.properties.id,
          text: nodeText(node).trim(),
        });
      }
      if (Array.isArray(node.children)) node.children.forEach(visit);
    }

    visit(tree);
    file.data.headings = headings;
  };
}

let imageManifest = {};
try {
  imageManifest = JSON.parse(await fs.readFile(path.join(root, "app", "generated", "images.json"), "utf8"));
} catch {
  imageManifest = {};
}

const IMAGE_SIZES = "(min-width:720px) 704px, 100vw";

function srcSet(list) {
  return list.map((item) => `${item.url} ${item.width}w`).join(", ");
}

// 把正文里的 <img> 换成 AVIF/WebP 双源 + 两档宽度的 <picture>，并补上尺寸与懒加载。
// 清单来自 scripts/prepare-post-images.mjs；没有清单条目时原样保留，不会破坏构建。
function rehypeResponsiveImages() {
  return (tree) => {
    const walk = (node) => {
      if (!Array.isArray(node.children)) return;
      node.children = node.children.map((child) => {
        walk(child);
        if (child.type !== "element" || child.tagName !== "img") return child;
        const src = child.properties?.src;
        const entry = typeof src === "string" ? imageManifest[src] : null;
        if (!entry?.variants?.avif?.length || !entry.variants.webp?.length) return child;
        const alt = child.properties?.alt ?? "";
        const fallback = entry.variants.webp.at(-1);
        return {
          type: "element",
          tagName: "picture",
          properties: {},
          children: [
            {
              type: "element",
              tagName: "source",
              properties: { type: "image/avif", srcSet: srcSet(entry.variants.avif), sizes: IMAGE_SIZES },
              children: [],
            },
            {
              type: "element",
              tagName: "img",
              properties: {
                src: fallback.url,
                srcSet: srcSet(entry.variants.webp),
                sizes: IMAGE_SIZES,
                width: entry.width,
                height: entry.height,
                alt,
                loading: "lazy",
                decoding: "async",
              },
              children: [],
            },
          ],
        };
      });
    };
    walk(tree);
  };
}

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeSlug)
  .use(rehypeResponsiveImages)
  .use(collectHeadings)
  .use(rehypeStringify);

function list(value) {
  if (!value) return [];
  return Array.isArray(value) ? value.map(String) : [String(value)];
}

function sources(value) {
  if (!Array.isArray(value)) return [];
  return value.map((source) => ({
    title: String(source?.title ?? ""),
    publisher: String(source?.publisher ?? ""),
    url: String(source?.url ?? ""),
  })).filter((source) => source.title && source.publisher && source.url);
}

function dateOnly(value) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value ?? "").slice(0, 10);
}

function plain(markdown) {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[>*_~|-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wordCount(text) {
  const han = text.match(/[\p{Script=Han}]/gu)?.length ?? 0;
  const words = text.replace(/[\p{Script=Han}]/gu, " ").match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  return han + words;
}

async function render(markdown) {
  const result = await processor.process(markdown);
  return {
    html: String(result),
    headings: result.data.headings ?? [],
  };
}

async function readPost(file) {
  const source = await fs.readFile(path.join(postsDir, file), "utf8");
  const parsed = matter(source);
  if (parsed.data.draft === true || file === "_index.md") return null;
  const plainText = plain(parsed.content);
  const leadBlock = parsed.content
    .split(/\r?\n\s*\r?\n/)
    .find((block) => block.trim() && !/^\s*#{1,6}\s/.test(block) && !/^\s*[-*+]\s/.test(block));
  const fallbackSlug = path.basename(file, path.extname(file));
  const slug = String(parsed.data.slug ?? fallbackSlug);
  const rendered = await render(parsed.content);
  const html = rendered.html;
  // 把第一段提升为导语：从正文剥离第一个 <p> 块。若文章只有一个段落
  // （例如短诗），剥离后正文会变空，此时回退为完整 HTML，避免正文区空白。
  const stripped = html.replace(/^<p>[\s\S]*?<\/p>\s*/, "");
  const bodyHtml = stripped.trim() ? stripped : html;
  return {
    title: String(parsed.data.title ?? fallbackSlug),
    date: dateOnly(parsed.data.date),
    draft: false,
    summary: String(parsed.data.summary ?? plainText.slice(0, 120)),
    slug,
    permalink: String(parsed.data.permalink ?? `/posts/${slug}/`),
    layout: String(parsed.data.layout ?? "article"),
    aliases: list(parsed.data.aliases),
    pinned: parsed.data.pinned === true,
    categories: list(parsed.data.categories),
    tags: list(parsed.data.tags),
    series: list(parsed.data.series),
    html,
    bodyHtml,
    headings: rendered.headings,
    plainText,
    lead: plain(leadBlock ?? parsed.data.summary ?? ""),
    wordCount: wordCount(plainText),
  };
}

async function readNewsIssue(file) {
  const source = await fs.readFile(path.join(newsDir, file), "utf8");
  const parsed = matter(source);
  if (parsed.data.draft === true) return null;
  const date = dateOnly(parsed.data.date ?? path.basename(file, path.extname(file)));
  const rendered = await render(parsed.content);
  const plainText = plain(parsed.content);
  return {
    title: String(parsed.data.title ?? `每日新闻｜${date}`),
    date,
    summary: String(parsed.data.summary ?? plainText.slice(0, 120)),
    legacySections: date < "2026-12-30",
    permalink: `/news/${date}/`,
    html: rendered.html,
    bodyHtml: rendered.html,
    headings: rendered.headings,
    plainText,
    wordCount: wordCount(plainText),
    sources: sources(parsed.data.sources),
  };
}

const files = (await fs.readdir(postsDir)).filter((file) => file.endsWith(".md"));
const posts = (await Promise.all(files.map(readPost))).filter(Boolean);
posts.sort((a, b) => b.date.localeCompare(a.date));
const newsFiles = (await fs.readdir(newsDir)).filter((file) => file.endsWith(".md"));
const news = (await Promise.all(newsFiles.map(readNewsIssue))).filter(Boolean);
news.sort((a, b) => b.date.localeCompare(a.date));

const aboutSource = await fs.readFile(path.join(root, "content", "about.md"), "utf8");
const aboutParsed = matter(aboutSource);
const aboutText = plain(aboutParsed.content);
const about = {
  title: String(aboutParsed.data.title ?? "关于"),
  html: (await render(aboutParsed.content)).html,
  plainText: aboutText,
};

await fs.mkdir(path.dirname(output), { recursive: true });
await fs.writeFile(output, `${JSON.stringify({ generatedAt: new Date().toISOString(), posts, news, about }, null, 2)}\n`, "utf8");
console.log(`content: ${posts.length} published posts, ${news.length} news issues, ${files.length - posts.length - 1} drafts excluded`);
