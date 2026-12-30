import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { builtPage, escapeHtml, mainHtml } from "./site-layout-fixtures.mjs";

const manifest = JSON.parse(await readFile("app/generated/content.json", "utf8"));
const chronological = (entries) => [...entries].sort((a, b) => b.date.localeCompare(a.date));
const rows = (html) => [...html.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/g)].map(([row]) => row);
const links = (html) => [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(([, href]) => href);
const termUrl = (kind, term) => `/${kind}/${encodeURIComponent(term)}/`;

function assertPosts(html, posts) {
  assert.deepEqual(rows(html).map((row) => links(row)[0]), chronological(posts).map((post) => post.permalink));
}

function assertToc(html, headings) {
  const desktop = html.match(/<nav class="article-toc"[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? "";
  const compact = html.match(/<details class="article-toc-mobile"[^>]*>[\s\S]*?<\/details>/)?.[0] ?? "";
  assert.equal(Boolean(desktop && compact), Boolean(headings.length));
  for (const nav of [desktop, compact]) {
    assert.doesNotMatch(nav, /aria-current|\sopen=/);
    assert.deepEqual(links(nav), headings.map(({ id }) => `#${encodeURIComponent(id)}`));
  }
}

test("site frame, skip target, closed drawer and editorial scale are prerendered", async () => {
  for (const url of ["/", "/posts/", "/news/", "/categories/", "/tags/", "/series/", "/about/", "/404/", "/404.html",
    ...manifest.posts.filter((post) => post.layout !== "journey").map((post) => post.permalink), ...manifest.news.map((issue) => issue.permalink)]) {
    const page = await builtPage(url);
    const main = mainHtml(page);
    assert.match(main, /^<main\b[^>]* id="main-content"[^>]*tabindex="-1"/);
    assert.equal((page.match(/<header class="site-header site-frame"/g) ?? []).length, 1);
    assert.match(page, /class="skip-link" href="#main-content"/);
    const drawer = page.match(/<dialog\b[^>]*id="site-index"[^>]*>[\s\S]*?<\/dialog>/)[0];
    assert.doesNotMatch(drawer.split(">")[0], /\sopen(?:\s|=|$)/);
    for (const href of ["/posts/", "/news/", "/about/", "/categories/", "/tags/", "/series/", "/journeys/xibei-73-days/"]) {
      assert.ok(links(drawer).includes(href), `${url}: ${href}`);
    }
    assert.equal((page.match(/<footer class="site-footer"/g) ?? []).length, 1);
    assert.ok(page.indexOf('class="site-footer"') > page.indexOf("</main>"));
    assert.match(page, /site-footer__inner content-frame/);
  }
  const css = (await builtPage()).match(/<style>([\s\S]*?)<\/style>/)[1];
  for (const role of ["meta", "ui", "body", "lead", "list", "section", "feature", "page", "display"]) {
    assert.match(css, new RegExp(`--text-${role}:\\s*clamp\\(`));
  }
  assert.doesNotMatch(css, /@import|@font-face|--page-gutter/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.equal((css.match(/var\(--text-display\)/g) ?? []).length, 1);
  for (const [, size] of css.matchAll(/\bfont-size:\s*([^;}]+)/g)) assert.match(size.trim(), /^(var\(--text-[\w-]+\)|inherit)$/);
});

test("home links the lead headline of the latest public news issue before selected writing", async () => {
  const main = mainHtml(await builtPage());
  const block = main.match(/<section\b[^>]*class="[^"]*\bhome-news\b[^"]*"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(block, "homepage news section is missing");
  assert.ok(main.indexOf(block) < main.indexOf('id="writing"'));
  const issue = chronological(manifest.news)[0];
  assert.deepEqual(links(block), issue ? [issue.permalink, "/news/"] : ["/news/"]);
  if (issue) {
    assert.match(block, new RegExp(`<time\\b[^>]*datetime="${issue.date}"`, "i"));
    const index = issue.headings.findIndex(({ depth, text }) => depth === 2 && text === "今日重点");
    const lead = index >= 0 ? issue.headings[index + 1] : undefined;
    if (!issue.legacySections) {
      const headline = escapeHtml(issue.title);
      assert.ok(block.includes(">" + headline + "</a>"));
      assert.ok(mainHtml(await builtPage(issue.permalink)).includes(">" + headline + "</h1>"));
      assert.ok(mainHtml(await builtPage("/news/")).includes(">" + headline + "</a>"));
    } else if (lead?.depth === 3 && Array.from(lead.text).length <= 32) {
      assert.ok(block.includes(escapeHtml(lead.text)));
      assert.ok(mainHtml(await builtPage(issue.permalink)).includes(`>${escapeHtml(lead.text)}</h1>`));
      assert.ok(mainHtml(await builtPage("/news/")).includes(`>${escapeHtml(lead.text)}</a>`));
    }
  }
});

test("roadbook is removed from the homepage body and footer, but remains in the site index", async () => {
  const page = await builtPage();
  const href = "/journeys/xibei-73-days/";
  assert.ok(!links(mainHtml(page)).includes(href));
  assert.ok(!links(page.match(/<footer\b[\s\S]*?<\/footer>/)[0]).includes(href));
  assert.ok(links(page.match(/<dialog\b[\s\S]*?<\/dialog>/)[0]).includes(href));
});

test("home separates chronological writing updates from the single recommended article", async () => {
  const main = mainHtml(await builtPage());
  const section = (id) => main.match(new RegExp(`<section\\b[^>]*id="${id}"[^>]*>[\\s\\S]*?<\\/section>`))?.[0];
  const updates = section("writing");
  const reading = section("recommended");
  assert.ok(updates && reading, "updates and recommended reading must be separate sections");
  assert.ok(main.indexOf(updates) < main.indexOf(reading));
  assert.match(updates, />最新更新<\/h2>/);
  assert.match(reading, />推荐阅读<\/h2>/);
  assert.doesNotMatch(main, /编辑精选/);
  const recommended = manifest.posts.find(({ slug }) => slug === "why-restart-personal-blog");
  const latest = chronological(manifest.posts.filter(({ layout, slug }) => layout !== "journey" && slug !== recommended.slug)).slice(0, 3);
  assert.deepEqual(links(updates), [...latest.map(({ permalink }) => permalink), "/posts/"]);
  for (const post of latest) assert.match(updates, new RegExp(`<time\\b[^>]*datetime="${post.date}"`, "i"));
  assert.deepEqual(links(reading), [recommended.permalink]);
  assert.ok(reading.includes(escapeHtml(recommended.summary)));
});

test("archive and taxonomy give chronological results and accurate counts", async () => {
  const archive = mainHtml(await builtPage("/posts/"));
  assert.match(archive, /<details class="archive-filter"/);
  assertPosts(archive, manifest.posts);
  for (const kind of ["categories", "tags", "series"]) {
    const terms = [...new Set(manifest.posts.flatMap((post) => post[kind]))].sort((a, b) => a.localeCompare(b, "zh-CN"));
    const inventory = mainHtml(await builtPage(`/${kind}/`));
    const entries = [...inventory.matchAll(/<li>([\s\S]*?)<\/li>/g)];
    assert.equal(entries.length, terms.length);
    for (const [i, term] of terms.entries()) {
      const posts = manifest.posts.filter((post) => post[kind].includes(term));
      assert.equal(links(entries[i][1])[0], termUrl(kind, term));
      assert.ok(entries[i][1].includes(`>${posts.length} 篇文章<`));
      const detail = mainHtml(await builtPage(termUrl(kind, term)));
      const context = links(detail.match(/<nav class="term-context"[^>]*>[\s\S]*?<\/nav>/)[0]);
      assert.deepEqual(context.slice(0, 2), ["/posts/", `/${kind}/`]);
      assert.ok(context.length <= 4);
      assertPosts(detail, posts);
      if (kind === "series") assert.ok(links(entries[i][1]).includes(chronological(posts).at(-1).permalink));
    }
  }
});

test("ordinary article HTML, canonical and hash TOC are preserved on the shared reading axis", async () => {
  for (const post of manifest.posts.filter((post) => post.layout !== "journey")) {
    const page = await builtPage(post.permalink);
    const main = mainHtml(page);
    assert.match(main, /article-hero__inner reading-axis/);
    assert.ok(main.includes(`<article class="prose reading-content">${post.bodyHtml}</article>`));
    assertToc(main, post.headings);
    assert.ok(main.indexOf("</article>") < main.indexOf("article-close reading-axis"));
    assert.ok(page.includes(`rel="canonical" href="https://heyiweiben.com${post.permalink}"`));
  }
});

test("news opens with the lead story, preserving archive navigation, metadata and sources", async () => {
  const items = rows(mainHtml(await builtPage("/news/")));
  assert.equal(items.length, manifest.news.length);
  for (const [i, issue] of chronological(manifest.news).entries()) {
    assert.deepEqual(links(items[i]), [issue.permalink]);
    const page = await builtPage(issue.permalink);
    const main = mainHtml(page);
    const masthead = main.match(/<header class="news-masthead"[^>]*>[\s\S]*?<\/header>/)[0];
    const [y, m, d] = issue.date.split("-").map(Number);
    for (const block of [items[i], masthead]) {
      assert.ok(block.includes(`data-issue-title="${escapeHtml(issue.title)}"`));
      assert.equal((block.match(/<time\b/g) ?? []).length, 1);
      if (issue.legacySections || block === items[i]) assert.ok(block.includes(escapeHtml(issue.summary)));
      else assert.doesNotMatch(block, /news-masthead__summary/);
      assert.doesNotMatch(block.match(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/)[1].replace(/<[^>]+>/g, ""), new RegExp(`(?:${y}年${m}月${d}日|${issue.date})$`));
    }
    assert.ok(main.includes(`<article class="prose news-prose reading-content">${issue.bodyHtml}</article>`));
    if (issue.legacySections) {
      assert.match(issue.bodyHtml, /^\s*<h2[^>]*>今天怎么看<\/h2>\s*<p>/);
      assertToc(main, issue.headings.filter(({ depth }) => depth === 2));
    } else {
      assert.ok(masthead.includes(">" + escapeHtml(issue.title) + "</h1>"));
      assert.match(issue.bodyHtml, /^\s*<p>/);
      assert.doesNotMatch(main, /article-toc|今天怎么看|今日重点/);
      assert.ok(issue.headings.length >= 1 && issue.headings.every(({ depth }) => depth === 2));
      assert.equal((issue.bodyHtml.match(/<p>/g) ?? []).length, issue.headings.length + 1);
    }
    for (const source of issue.sources) assert.ok(links(main).includes(escapeHtml(source.url)));
    const sources = main.indexOf('class="news-sources reading-axis"');
    assert.ok(sources > main.indexOf("</article>") && sources < main.indexOf("article-close reading-axis"));
  }
});

test("local deployment evidence verifies the real build and rejects the wrong SHA", async () => {
  const { commit, newsDigest } = JSON.parse(await readFile("build/client/build-meta.json", "utf8"));
  const issue = manifest.news[0];
  if (!issue) return;
  const verify = (sha) => execFileSync(process.execPath, ["--import", "./scripts/site-layout-fetch-fixture.mjs", "scripts/verify-deployment.mjs", issue.date, sha], {
    encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, SITE_URL: "https://heyiweiben.com", DEPLOY_VERIFY_ATTEMPTS: "1" },
  });
  const report = JSON.parse(verify(commit));
  assert.deepEqual([report.ok, report.commit, report.newsDigest, report.sourceCount], [true, commit, newsDigest, issue.sources.length]);
  assert.throws(() => verify(`${commit}-wrong`), /deployed commit/);
});

test("About preserves narrative; error and standalone journey offer working recovery links", async () => {
  const about = mainHtml(await builtPage("/about/"));
  assert.match(about, /about-heading reading-axis/);
  assert.ok(about.includes(`<article class="prose prose--about content-frame">${manifest.about.html}</article>`));
  for (const url of ["/404/", "/404.html"]) assert.deepEqual(links(mainHtml(await builtPage(url))), ["/", "/posts/"]);
  const journey = await builtPage("/journeys/xibei-73-days/");
  const nav = (name) => journey.match(new RegExp(`<nav class="${name}"[^>]*>[\\s\\S]*?<\\/nav>`))[0];
  const targets = links(nav("journey-contents"));
  assert.deepEqual(targets, Array.from({ length: 6 }, (_, i) => `#chapter-0${i + 1}`));
  for (const hash of targets) assert.equal(journey.split(`id="${hash.slice(1)}"`).length, 2);
  for (const group of ["journey-context", "journey-nav"]) {
    for (const href of ["/", "/posts/", termUrl("series", "西北行")]) assert.ok(links(nav(group)).includes(href));
  }
  assert.match(journey, /href="amapuri:\/\/workInAmap\//);
});
