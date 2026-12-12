# Sitewide Reading, Static Pages, and Journey Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Unify the reading axis and ending order while preserving distinct article, news, static, and journey experiences.

**Architecture:** Articles and news share a CSS reading grid and an accessible TOC but keep separate mastheads and existing generated HTML. About and error pages reuse the same frame primitives; the static journey remains an independent HTML document linked to the existing series. Extend the static contract gate and verify scroll behavior and geometry separately in a browser.

**Tech Stack:** TypeScript, React 19, React Router Framework Mode, Vite, CSS, static HTML, Node `node:test`, pnpm 11.19.0.

## Global Constraints

- Approved source: `docs/superpowers/specs/2026-12-11-sitewide-layout-redesign-design.md` §§2–3, 6–12. Start after the foundation and home/indexes plans pass. Read `AGENTS.md`, `PRODUCT.md`, and `DESIGN.md`.
- 不修改现有 URL 和路由结构；不修改主导航名称；不改写文章、新闻和静态页正文；不改变 SEO 元数据和 canonical 规则。
- 不替换品牌名称、Logo、水墨图片和主色体系；不引入新的前端框架或设计系统依赖；不使用卡片堆叠、阴影盒子、AI 渐变或高强度动画。
- Node `>=20.9.0` and pnpm `>=11.19.0 <12` per `package.json`; use pinned pnpm 11.19.0 on a compatible Node runtime. No changes to authored Markdown, generated manifests, route config, feeds, aliases, publishing workflows, or deployment. No push.
- 1180px and wider: 11–13rem TOC track, 42–44rem body and symmetric right track. 768–1179px and narrower: single axis; reachable folded TOC; mobile rows at least 48px. Preserve static HTML and hash history. A long real title is allowed to expand a masthead; it must never be clipped to meet a height target.

---

## File structure

- `app/routes/article.tsx`, `app/routes/news-issue.tsx`: separate mastheads, unchanged `bodyHtml`, aligned close nav and sources.
- `app/components/ArticleToc.tsx`: static anchors and an opt-in sections-only mode, with observation-driven state. `app/styles/global.css`: reading grid, prose, TOC visibility, paper masking, about and recovery layouts; retire last legacy typography/gutter values.
- `app/routes/about.tsx`: existing generated narrative and widened matrix. `app/components/RecoveryPage.tsx` (new), `app/routes/not-found.tsx`, `app/root.tsx`: one recovery presentation rendered once inside shared `SiteFrame`; missing article/news use the same component.
- `static/journeys/xibei-73-days/index.html`: independent magazine HTML, six local destinations and contextual links. `app/components/SiteFrame.tsx`: add series shortcut in the drawer without changing the existing journey link or primary labels.
- `scripts/test-site-reading.mjs`, `scripts/site-layout-fetch-fixture.mjs` (new): contract and local deployment verifier fixture. `scripts/verify-deployment.mjs`: scope issue identity to the redesigned masthead without weakening exact-title or canonical checks. `scripts/check-build.mjs`: register Phase 3 suite after green.
- `DESIGN.md`, `qa/{desktop,ultrawide,mobile}/{04-article,05-about}.png`, `docs/superpowers/qa/2026-12-12-sitewide-layout-reading.md`: document the implemented system and visual evidence; do not modify locked references.

- [ ] Run `pnpm install --frozen-lockfile && pnpm test && pnpm typecheck && pnpm build && pnpm check`. Use `corepack pnpm` if needed. Verify previous phases are green and record the baseline spec commit `cec69ad` for invariant diffs.

### Task 1: Center the ordinary article and preserve the closing order

**Files:**
- Modify: `app/routes/article.tsx:23-52`, `app/styles/global.css`
- Test: `scripts/test-site-reading.mjs` (new)

**Interfaces:**
- Consumes: `ArticleToc({ headings }: { headings?: Post['headings'] })`, `--frame-content`, `--frame-reading`, `.reading-axis`.
- Produces: `.reading-grid > .reading-content`, `.article-hero__inner.reading-axis`, `.article-close.reading-axis` for the common reading axis.

- [ ] **Step 1: Write the failing contract.**

```js
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { builtPage, escapeHtml, mainHtml } from './site-layout-fixtures.mjs';
const manifest = JSON.parse(await readFile('app/generated/content.json', 'utf8'));

test('articles are co-axial with and without headings', async () => {
  for (const slug of ['why-restart-personal-blog', 'second-poem']) {
    const post = manifest.posts.find((p) => p.slug === slug);
    const page = await builtPage(post.permalink);
    const main = mainHtml(page);
    assert.match(main, /article-hero__inner reading-axis/);
    assert.match(main, /class="reading-grid"/);
    assert.match(main, /article class="prose reading-content"/);
    assert.match(main, /article-close reading-axis/);
    assert.equal(main.includes('本文目录'), Boolean(post.headings.length));
    assert.doesNotMatch(main, /article-reading--without-toc/);
    assert.ok(main.includes(post.bodyHtml));
    assert.ok(main.indexOf('</article>') < main.indexOf('article-close reading-axis'));
    assert.ok(page.includes(`rel="canonical" href="https://heyiweiben.com${post.permalink}"`));
  }
});
```

- [ ] **Step 2: Observe red.** `node --test --test-name-pattern='articles are co-axial' scripts/test-site-reading.mjs`; expect missing reading axis on the masthead.
- [ ] **Step 3: Change article markup without touching metadata or copy.** Add the classes below to article's existing successful branch. Keep the `article-hero__haze`, formatted date and count, `post.lead`, exact generated body and closing signature. Add `.meta-unit` separately to the `<time>` and count `<span>`. Missing posts still use the existing error branch until Task 5.

```tsx
<div className="article-hero__inner reading-axis">
  <p className="article-hero__meta">
    <time className="meta-unit" dateTime={post.date}>{formatDate(post.date)}</time>
    <span className="meta-unit">{post.wordCount} 字</span>
  </p>
  <h1 className="title-balance">{post.title}</h1>
  <p className="article-hero__summary">{post.lead}</p>
</div>
// Between the existing header and reading close:
<div className="reading-grid">
  <ArticleToc headings={headings} />
  <article className="prose reading-content" dangerouslySetInnerHTML={{ __html: post.bodyHtml }} />
</div>
<nav className="article-close reading-axis" aria-label="文章结束">
  <p>写于问题之下。</p><Link to="/posts/">返回全部文章</Link>
</nav>
```

- [ ] **Step 4: Replace the reading axis CSS.** Remove the `.article-reading--without-toc` rules, and migrate the `.article-reading` grid to `.reading-grid` for articles; leave scoped legacy `.news-issue .article-reading` and its prose width for Task 3. Remove mobile overrides for article masthead typography, prose width and `.article-close` width. Preserve existing landscape image/alt treatment; clip decorative bounds in `.article-page`, and put a light paper mask behind small type. Leave `pre` scroll internal, render wide tables as block-level scrolling tables scoped to prose, and wrap code/link text rather than widening the document. TOC breakpoints and lines change in Task 2.

```css
.article-page { position: relative; isolation: isolate; overflow-x: clip; padding-block-end: var(--space-5); }
.article-hero { position: relative; display: grid; align-content: center;
  min-height: clamp(17.5rem, 15.8rem + 2.4vw, 21.25rem); padding-block: var(--space-3); }
.article-hero__inner { position: relative; z-index: 1; }
.article-hero__meta { display: flex; flex-wrap: wrap; gap: .35rem 1rem; margin: 0 0 .6rem;
  color: var(--ink-soft); font: 550 var(--text-meta)/var(--line-meta) var(--sans); letter-spacing: .05em; }
.article-hero h1 { margin: 0; font: 670 var(--text-page)/var(--line-page) var(--sans); letter-spacing: -.04em; }
.article-hero__summary { margin: .85rem 0 0; color: var(--ink-soft); font: var(--text-lead)/var(--line-lead) var(--serif); }
.reading-grid { display: grid; grid-template-columns: minmax(0, 1fr);
  width: min(var(--frame-reading), calc(100% - 2 * var(--gutter))); margin-inline: auto; align-items: start; }
.reading-grid > .reading-content { grid-column: 1; width: 100%; min-width: 0; margin: 0; }
@media (width >= 1180px) {
  .reading-grid { width: min(var(--frame-content), calc(100% - 2 * var(--gutter)));
    grid-template-columns: minmax(0, 1fr) minmax(0, var(--frame-reading)) minmax(0, 1fr);
    column-gap: var(--space-2); }
  .reading-grid > .reading-content { grid-column: 2; grid-row: 1; }
  .reading-grid > .article-toc { grid-column: 1; grid-row: 1; justify-self: end; width: min(12rem, 100%); }
}
.prose { position: relative; z-index: 1; font: var(--text-body)/var(--line-body) var(--serif); overflow-wrap: anywhere; }
.prose h2 { font-size: var(--text-section); line-height: var(--line-section); }
.prose h3 { font-size: var(--text-list); line-height: var(--line-list); }
.prose :is(h2,h3) { text-wrap: balance; line-break: strict; }
.prose table { display: block; max-width: 100%; overflow-x: auto; }
.prose pre { max-width: 100%; font-size: var(--text-ui); }
.prose code { font-size: inherit; }
.article-close { margin-block-start: var(--space-4); padding-block-start: var(--space-2); border-block-start: 1px solid var(--line);
  display: flex; flex-wrap: wrap; justify-content: space-between; gap: .6rem 1rem; color: var(--ink-soft);
  font: var(--text-body)/var(--line-body) var(--serif); }
.article-close a:hover { color: var(--coral-interactive); }
```

- [ ] **Step 5: Verify green.** `pnpm build && node --test scripts/test-site-reading.mjs`; expect unchanged generated body with and without headings. In browser compare the left coordinates of H1, lead, prose and close at widths 1180 and 390 on both fixtures, allowing at most one CSS pixel of rounding.
- [ ] **Step 6: Commit.**

```bash
git add app/routes/article.tsx app/styles/global.css scripts/test-site-reading.mjs
git diff --cached --check && git commit -m "feat(reading): center article titles, body and closing links"
```

### Task 2: Track real chapter position and keep the folded TOC keyboard-safe

**Files:**
- Modify: `app/components/ArticleToc.tsx:1-75`, `app/styles/global.css`
- Test: `scripts/test-site-reading.mjs`

**Interfaces:**
- Consumes: `Post['headings']`, `.reading-grid` and real heading IDs.
- Produces: `ArticleToc(props: { headings?: Post['headings']; sectionsOnly?: boolean }): React.JSX.Element | null`; sections-only selects depth `2`. Wide sticky `.article-toc` or narrow `.article-toc-mobile` displays `aria-current="location"` only after a heading reaches the reading band.

- [ ] **Step 1: Append the failing contract.**

```js
test('article TOC is initially inactive and provides valid hash destinations', async () => {
  const post = manifest.posts.find((p) => p.slug === 'why-restart-personal-blog');
  const html = mainHtml(await builtPage(post.permalink));
  const nav = html.match(/<nav\b[^>]*class="article-toc"[^>]*>[\s\S]*?<\/nav>/)?.[0];
  const folded = html.match(/<details\b[^>]*class="article-toc-mobile"[^>]*>[\s\S]*?<\/details>/)?.[0];
  assert.ok(nav && folded);
  for (const toc of [nav, folded]) {
    assert.doesNotMatch(toc, /aria-current=/);
    for (const heading of post.headings) {
      assert.ok(toc.includes(`href="#${escapeHtml(encodeURIComponent(heading.id))}"`));
      assert.ok(post.bodyHtml.includes(`id="${escapeHtml(heading.id)}"`));
    }
  }
});
```

- [ ] **Step 2: Observe red.** `node --test --test-name-pattern='TOC is initially' scripts/test-site-reading.mjs`; expect `aria-current` on first chapter.
- [ ] **Step 3: Replace `ArticleToc.tsx`.** The single geometry pass chooses the last heading before the bottom of the reading band; before any header reaches it, active is empty, and scrolling back above it clears the state. Observe scroll/resize passively with one animation frame. Use real hrefs without intercepting modified clicks or hash history. Compact TOC closes after native hash navigation, then hands focus to the destination and realigns it after the panel height changes, without a second animated jump.

```tsx
import { useEffect, useMemo, useState, type MouseEvent } from "react";
import type { Post } from "~/types";

const noHeadings: Post["headings"] = [];
type ArticleTocProps = { headings?: Post["headings"]; sectionsOnly?: boolean };

export function ArticleToc({ headings = noHeadings, sectionsOnly = false }: ArticleTocProps) {
  const entries = useMemo(() => sectionsOnly ? headings.filter(({ depth }) => depth === 2) : headings, [headings, sectionsOnly]);
  const [activeId, setActiveId] = useState("");
  useEffect(() => {
    let frame = 0;
    const elements = entries.map(({ id }) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));
    const measure = () => {
      frame = 0;
      const line = window.innerHeight * .28;
      let current = "";
      for (const element of elements) {
        if (element.getBoundingClientRect().top > line) break;
        current = element.id;
      }
      setActiveId(current);
    };
    const queue = () => { if (!frame) frame = window.requestAnimationFrame(measure); };
    queue();
    for (const event of ["scroll", "resize", "hashchange", "pageshow"]) window.addEventListener(event, queue, { passive: true });
    return () => {
      for (const event of ["scroll", "resize", "hashchange", "pageshow"]) window.removeEventListener(event, queue);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [entries]);
  if (!entries.length) return null;
  const closeAfterJump = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const details = event.currentTarget.closest("details");
    if (!details) return;
    window.requestAnimationFrame(() => {
      details.open = false;
      const destination = document.getElementById(id);
      if (!destination) return;
      destination.tabIndex = -1;
      destination.focus({ preventScroll: true });
      // Closing an expanded compact TOC changes target geometry.
      destination.scrollIntoView({ behavior: "instant", block: "start" });
    });
  };
  const links = () => entries.map(({ id, text, depth }) => <li className={`article-toc__item article-toc__item--level-${depth}`} key={id}>
    <a href={`#${encodeURIComponent(id)}`} aria-current={activeId === id ? "location" : undefined}
      onClick={(event) => closeAfterJump(event, id)}>{text}</a>
  </li>);
  return <>
    <nav className="article-toc" aria-label="本文目录"><p className="article-toc__label">目录</p><ol>{links()}</ol></nav>
    <details className="article-toc-mobile"><summary>本文目录</summary><nav aria-label="本文目录"><ol>{links()}</ol></nav></details>
  </>;
}
```

- [ ] **Step 4: Replace all TOC CSS and the 900px TOC media block.** Remove old 1280px TOC layout overrides. Do not add a long left rule or a colored background. Keep one rendition visible at a time, and use existing reduced-motion scroll rules and focus outline. At no heading page there is no spacing reserved for a folded panel.

```css
.article-toc { display: none; }
.article-toc-mobile { display: block; margin: 0 0 var(--space-2); border-block: 1px solid var(--line); }
.article-toc-mobile summary, .article-toc-mobile a { min-height: 48px; align-content: center; }
.article-toc-mobile summary { padding-inline: .75rem; cursor: pointer; font: 580 var(--text-ui)/var(--line-ui) var(--sans); }
.article-toc :is(p,ol), .article-toc-mobile ol { margin: 0; padding: 0; list-style: none; }
.article-toc .article-toc__label { margin-block-end: .5rem; font-size: var(--text-meta); color: var(--ink-soft); }
.article-toc__item a { display: block; position: relative; padding: .4rem .75rem; text-decoration: none; overflow-wrap: anywhere;
  font: 540 var(--text-ui)/var(--line-ui) var(--sans); }
.article-toc__item--level-3 a { padding-inline-start: 1.55rem; }
.article-toc__item a:hover { color: var(--coral-interactive); }
.article-toc__item a[aria-current] { color: var(--coral-interactive); font-weight: 620; }
.article-toc__item a[aria-current]::before { content: ""; width: 3px; height: 1em; background: var(--coral);
  position: absolute; inset-inline-start: 0; inset-block-start: 50%; transform: translateY(-50%); }
.prose :is(h2,h3)[id] { scroll-margin-block-start: 2.5rem; }
@media (width >= 1180px) {
  .article-toc { display: block; position: sticky; top: 2rem; max-height: calc(100svh - 4rem); overflow: auto; padding: .4rem; }
  .article-toc-mobile { display: none; }
}
```

- [ ] **Step 5: Verify green and exercise state.** `pnpm build && node --test scripts/test-site-reading.mjs`. In `pnpm dev`, open `/posts/why-restart-personal-blog/` at 1440px and verify no selected entry while still in its introduction, active update on first and later sections, clear on upward scroll, and resolved direct hash, back/forward, and route navigation to another post. At widths 1179, 1024, 768, 390, 320, activate compact summary and a link with Enter, confirm 48px link target, collapsed panel, focused heading and correct hash. Test both with reduced motion and with scripts disabled; no-JS links must still reach real heading IDs.
- [ ] **Step 6: Commit.**

```bash
git add app/components/ArticleToc.tsx app/styles/global.css scripts/test-site-reading.mjs
git diff --cached --check && git commit -m "feat(reading): make contents track real section position"
```

### Task 3: Add the compact news masthead and align sources and exits

**Files:**
- Modify: `app/routes/news-issue.tsx:23-58`, `app/styles/global.css`, `scripts/verify-deployment.mjs`
- Create: `scripts/site-layout-fetch-fixture.mjs`
- Test: `scripts/test-site-reading.mjs`

**Interfaces:**
- Consumes: `newsDisplayTitle(issue: Pick<NewsIssue, 'title' | 'date'>): string`, `ArticleToc({ headings, sectionsOnly: true })`, `.reading-grid`, `.reading-axis`.
- Produces: `.news-masthead[data-issue-title]`, `.news-sources.reading-axis`, unchanged `.news-prose`, and a `node --import` fetch fixture that reads allowlisted local files while preserving production canonical expectations.

- [ ] **Step 1: Append static failing tests.**

```js
test('news has a compact issue masthead, leading analysis, section-only TOC and ordered exits', async () => {
  assert.ok(manifest.news.length, 'use the public news fixture from the approved baseline');
  for (const issue of manifest.news) {
    const page = await builtPage(issue.permalink);
    const html = mainHtml(page);
    const masthead = html.match(/<header\b[^>]*class="news-masthead"[^>]*>[\s\S]*?<\/header>/)?.[0];
    assert.ok(masthead && masthead.includes(`data-issue-title="${escapeHtml(issue.title)}"`));
    assert.equal((masthead.match(/<time\b/g) ?? []).length, 1);
    assert.doesNotMatch(masthead, /article-hero/);
    const body = html.match(/<article class="prose news-prose reading-content">([\s\S]*?)<\/article>/)?.[1];
    assert.equal(body, issue.bodyHtml);
    assert.match(body, /^\s*<h2[^>]*>今天怎么看<\/h2>\s*<p>/);
    const toc = html.match(/<nav\b[^>]*class="article-toc"[^>]*>[\s\S]*?<\/nav>/)?.[0];
    assert.ok(toc);
    assert.equal((toc.match(/<a\b/g) ?? []).length, issue.headings.filter((h) => h.depth === 2).length);
    assert.doesNotMatch(toc, /level-3/);
    assert.ok(html.indexOf('</article>') < html.indexOf('news-sources reading-axis'));
    assert.ok(html.indexOf('news-sources reading-axis') < html.indexOf('article-close reading-axis'));
    assert.match(html, /href="\/news\/"[^>]*>返回新闻列表/);
    assert.ok(page.indexOf('class="site-footer"') > page.indexOf('</main>'));
    assert.ok(page.includes(`rel="canonical" href="https://heyiweiben.com${issue.permalink}"`));
  }
});
```

- [ ] **Step 2: Observe red.** `node --test --test-name-pattern='news has a compact' scripts/test-site-reading.mjs`; expect missing news masthead.
- [ ] **Step 3: Replace the news detail markup.** Import `newsDisplayTitle` from `~/content`. Leave meta export and all generated body/headings/summary/date/sources fields untouched. Replace only successful route JSX; missing issue handled in Task 5. Preserve all source attributes and publisher text. Reuse the approved existing short branded intro as the first rendered paragraph, not a new card or edited copy.

```tsx
return <main className="article-page news-issue" id="main-content" tabIndex={-1}>
  <header className="news-masthead" data-issue-title={issue.title}>
    <div className="news-masthead__inner reading-axis">
      <p className="article-hero__meta">
        <time className="meta-unit" dateTime={issue.date}>{formatDate(issue.date)}</time>
        <span className="meta-unit">{issue.sources.length} 个原始来源</span>
      </p>
      <h1 className="title-balance">{newsDisplayTitle(issue)}</h1>
      <p className="news-masthead__summary">{issue.summary}</p>
    </div>
  </header>
  <div className="reading-grid">
    <ArticleToc headings={issue.headings} sectionsOnly />
    <article className="prose news-prose reading-content" dangerouslySetInnerHTML={{ __html: issue.bodyHtml }} />
  </div>
  <aside className="news-sources reading-axis" aria-labelledby="news-sources-title">
    <h2 id="news-sources-title">本期来源</h2>
    <ol>{issue.sources.map((source) => <li key={source.url}>
      <a href={source.url} rel="noreferrer">{source.title}</a><span>{source.publisher}</span>
    </li>)}</ol>
  </aside>
  <nav className="article-close reading-axis" aria-label="新闻结束"><Link to="/news/">返回新闻列表</Link></nav>
</main>;
```

- [ ] **Step 4: Add news typography and remove obsolete reading overrides.** Replace `.news-issue__hero`, `.news-prose > h2`, old `.news-sources*` and remaining `.article-reading*` rules, including mobile width overrides. The trusted generator already emits `h2#今天怎么看` first; use structural CSS to style it and its immediate p, with no HTML transform. Decrease masthead padding and folded TOC margin before altering font size if the lead text misses the fold.

```css
.news-masthead { min-height: clamp(12.5rem, 10.9rem + 3vw, 17.5rem); display: grid;
  align-content: center; padding-block: var(--space-2); background: var(--paper); }
.news-masthead h1 { margin: 0; font: 660 var(--text-feature)/var(--line-feature) var(--sans); letter-spacing: -.035em; }
.news-masthead__summary { margin: .6rem 0 0; font: var(--text-body)/var(--line-body) var(--serif); color: var(--ink-soft); }
.news-prose > h2:first-child { margin-block: 0 .5rem; }
.news-prose > h2:first-child::before { content: ""; display: block; width: 2.5rem; height: 1px; background: var(--coral); margin-block-end: .6rem; }
.news-prose > h2:first-child + p { line-height: var(--line-lead); }
.news-sources { margin-block-start: var(--space-4); padding-block-start: var(--space-2); border-block-start: 1px solid var(--line); }
.news-sources h2 { margin: 0 0 .5rem; font: 640 var(--text-list)/var(--line-list) var(--sans); }
.news-sources ol { margin: 0; padding-inline-start: 1.25rem; }
.news-sources li { padding-block: .45rem; overflow-wrap: anywhere; font: var(--text-body)/var(--line-body) var(--serif); }
.news-sources li span { display: block; color: var(--ink-soft); font: 550 var(--text-meta)/var(--line-meta) var(--sans); }
.news-sources a:hover { color: var(--coral-interactive); }
```

- [ ] **Step 5: Write the verifier fixture and integration check.** In the test file add `import { execFileSync } from 'node:child_process';` with other imports and append the test below. No network is called; Step 6 makes the pre-existing title expectation precise before replacing it.

```js
// scripts/site-layout-fetch-fixture.mjs
import { readFile } from 'node:fs/promises';
import { builtPage } from './site-layout-fixtures.mjs';
globalThis.fetch = async (input) => {
  const url = new URL(input);
  if (url.origin !== 'https://heyiweiben.com') throw new Error(`Unexpected URL: ${url.origin}`);
  const route = url.pathname;
  if (/^\/news\/(?:\d{4}-\d{2}-\d{2}\/)?$/.test(route)) return new Response(await builtPage(route));
  if (['/build-meta.json', '/news/index.xml', '/sitemap.xml'].includes(route)) {
    return new Response(await readFile(`build/client${route}`, 'utf8'));
  }
  throw new Error(`Unexpected path: ${route}`);
};
```

```js
test('deployment verifier accepts prerendered news and preserves digest checks', async () => {
  const { commit, newsDigest } = JSON.parse(await readFile('build/client/build-meta.json', 'utf8'));
  const { date } = manifest.news.find((entry) => entry.date === '2026-12-11') ?? manifest.news[0];
  const run = (sha) => execFileSync(process.execPath,
    ['--import', './scripts/site-layout-fetch-fixture.mjs', 'scripts/verify-deployment.mjs', date, sha],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env,
      SITE_URL: 'https://heyiweiben.com', DEPLOY_VERIFY_ATTEMPTS: '1' } });
  const report = JSON.parse(run(commit));
  assert.equal(report.ok, true);
  assert.equal(report.commit, commit);
  assert.equal(report.newsDigest, newsDigest);
  assert.throws(() => run(`${commit}-wrong`), /deployed commit/);
});
```

- [ ] **Step 6: Exercise red and preserve production verifier guarantees.** Raw global title search can pass on `<title>`, so first replace the old issue-page title condition with the temporary baseline assertion below. Run `pnpm build && node --test --test-name-pattern='deployment verifier' scripts/test-site-reading.mjs`; it must fail with `news issue page does not contain the expected title in the h1`. Then replace that temporary assertion with the final implementation in the second block. Phase 2 already imports `escapeHtml` and checks the list. Keep every canonical, RSS, digest, source and prohibited-copy assertion unchanged.

```js
const displayed = issueHtml.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1];
if (displayed !== escapeHtml(issue.title)) throw new Error('news issue page does not contain the expected title in the h1');
```

```js
const masthead = issueHtml.match(/<header\b[^>]*class="news-masthead"[^>]*>[\s\S]*?<\/header>/)?.[0] ?? '';
const mastheadTitle = masthead.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1];
if (!masthead.split('>')[0].includes(`data-issue-title="${escapeHtml(issue.title)}"`) || !mastheadTitle?.trim() ||
    !issueHtml.includes(`<title>${escapeHtml(issue.title)}｜何以为本</title>`)) {
  throw new Error('news issue page does not contain the expected title and masthead');
}
```

- [ ] **Step 7: Verify green.** `pnpm build && node --test scripts/test-site-reading.mjs`. At 1440×900 and 390×844 confirm the first “今天怎么看” paragraph has visible text at the initial fold, masthead is 200–280px with committed fixture, date is spoken once within masthead and sources/return follow body along the same axis.
- [ ] **Step 8: Commit.**

```bash
git add app/routes/news-issue.tsx app/styles/global.css scripts/verify-deployment.mjs scripts/site-layout-fetch-fixture.mjs scripts/test-site-reading.mjs
git diff --cached --check && git commit -m "feat(news): lay out compact issues on the reading axis"
```

### Task 4: Preserve About text on a reading axis with a wide matrix

**Files:**
- Modify: `app/routes/about.tsx:10-20`, `app/styles/global.css`
- Test: `scripts/test-site-reading.mjs`

**Interfaces:**
- Consumes: `content.about.html: string`, `.reading-axis`, `.content-frame`.
- Produces: `.about-heading.reading-axis` and `.prose--about.content-frame` with its existing direct `<ul>` spanning the wide area. No new content generator or regex split.

- [ ] **Step 1: Append the failing contract.**

```js
test('about keeps exact content and exposes a wide matrix outside the narrative axis', async () => {
  const html = mainHtml(await builtPage('/about/'));
  assert.match(html, /class="about-heading reading-axis"/);
  assert.match(html, /class="prose prose--about content-frame"/);
  assert.ok(html.includes(manifest.about.html));
  assert.equal((html.match(/<li>/g) ?? []).length, 5);
});
```

- [ ] **Step 2: Observe red.** `node --test --test-name-pattern='about keeps' scripts/test-site-reading.mjs`; expect missing About axis class.
- [ ] **Step 3: Update the existing JSX classes; keep the head and HTML data.**

```tsx
<header className="about-heading reading-axis"><h1 className="title-balance">关于</h1></header>
<article className="prose prose--about content-frame" dangerouslySetInnerHTML={{ __html: content.about.html }} />
```

- [ ] **Step 4: Replace About layout and retired `.page-intro*` rules.** A three-track grid centers ordinary blocks while the direct matrix spans all tracks. Draw the existing mountain texture over paper behind a second, quiet paper gradient/surface, not through the small text. Apply mobile image via its existing exact `about-valley-840.webp` URL. Keep fixed text unchanged. Use `var(--text-page)` for H1 at every width.

```css
.about-page { position: relative; isolation: isolate; overflow-x: clip; padding-block: var(--space-4) var(--space-5); }
.about-page__landscape { position: absolute; inset: 0; z-index: -1; pointer-events: none;
  background: linear-gradient(to bottom, rgb(243 240 232 / .76), var(--paper) 88%),
    url("/images/landscape/web/about-valley.webp") center top / cover no-repeat; }
.about-heading { margin-block-end: var(--space-3); }
.about-heading h1 { margin: 0; font: 670 var(--text-page)/var(--line-page) var(--sans); letter-spacing: -.04em; }
.prose--about { display: grid; grid-template-columns: minmax(0, 1fr) min(100%, var(--frame-reading)) minmax(0, 1fr); }
.prose--about > * { grid-column: 2; }
.prose--about > ul { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr));
  list-style: none; padding: var(--space-2) 0; border-block: 1px solid var(--line); background: var(--paper);
  font: 540 var(--text-ui)/var(--line-ui) var(--sans); }
.prose--about > ul > li { min-width: 0; padding-inline: var(--space-2); }
.prose--about > ul > li + li { border-inline-start: 1px solid var(--line); }
@media (width < 768px) {
  .about-page__landscape { background-image: linear-gradient(to bottom, rgb(243 240 232 / .8), var(--paper) 88%),
    url("/images/landscape/web/about-valley-840.webp"); }
  .prose--about > ul { grid-template-columns: minmax(0, 1fr); }
  .prose--about > ul > li { padding: .45rem var(--space-2); }
  .prose--about > ul > li + li { border-inline-start: 0; }
}
```

- [ ] **Step 5: Verify green.** `pnpm build && node --test scripts/test-site-reading.mjs`; at 1440 measure narrative 43rem and wider five-column matrix, at 390 check single column, shared H1 scale, unchanged links, safe email wrap, contrast against landscape.
- [ ] **Step 6: Commit.**

```bash
git add app/routes/about.tsx app/styles/global.css scripts/test-site-reading.mjs
git diff --cached --check && git commit -m "feat(about): separate the narrative axis from the content matrix"
```

### Task 5: Share branded recovery and chrome on all error paths

**Files:**
- Create: `app/components/RecoveryPage.tsx`
- Modify: `app/root.tsx`, `app/routes/not-found.tsx:6-15`, `app/routes/article.tsx:23-27`, `app/routes/news-issue.tsx:23-27`, `app/styles/global.css`
- Test: `scripts/test-site-reading.mjs`

**Interfaces:**
- Consumes: `SiteFrame`, `.reading-axis`, `isRouteErrorResponse`.
- Produces: `RecoveryPage(props: { code?: number | string; title: string; detail?: string; news?: boolean }): JSX.Element` with home and archive links, plus the existing `/news/` return for missing issues. One frame per static 404, catchall and runtime error.

- [ ] **Step 1: Append the failing contract.**

```js
test('static 404 is framed once and offers two recovery paths', async () => {
  for (const url of ['/404/', '/404.html']) {
    const page = await builtPage(url);
    const html = mainHtml(page);
    assert.match(html, /这页不在山中。/);
    assert.match(html, /href="\/"[^>]*>回到首页/);
    assert.match(html, /href="\/posts\/"[^>]*>进入文章索引/);
    assert.equal((page.match(/<header class="site-header site-frame"/g) ?? []).length, 1);
    assert.equal((page.match(/<footer class="site-footer"/g) ?? []).length, 1);
  }
});
```

- [ ] **Step 2: Observe red.** `node --test --test-name-pattern='static 404' scripts/test-site-reading.mjs`; expect missing archive recovery link.
- [ ] **Step 3: Implement the shared error component and replace call sites.** Do not change React Router config or status/metadata behavior. Keep `root.tsx`'s `isRouteErrorResponse` discriminate and current message; replace root JSX, remove now-unused `Link` import. In `not-found.tsx` replace `Link` import with `RecoveryPage`; meta stays. In article/news import `RecoveryPage` and replace the early return as shown. Do not include technical stack or source details.

```tsx
// app/components/RecoveryPage.tsx
import { Link } from "react-router";
export function RecoveryPage({ code, title, detail, news = false }: {
  code?: number | string; title: string; detail?: string; news?: boolean;
}) {
  return <main className="error-page reading-axis" id="main-content" tabIndex={-1}>
    {code !== undefined && <p className="error-page__code">{code}</p>}
    <h1 className="title-balance">{title}</h1>
    {detail && <p className="error-page__detail">{detail}</p>}
    <nav aria-label="恢复导航"><Link to="/">回到首页</Link><Link to="/posts/">进入文章索引</Link>
      {news && <Link to="/news/">返回新闻列表</Link>}</nav>
  </main>;
}
```

```tsx
// root.tsx error return
return <SiteFrame><RecoveryPage code={isRouteErrorResponse(error) ? error.status : "错误"} title={message} /></SiteFrame>;
// not-found.tsx component return
return <RecoveryPage code={404} title="这页不在山中。" detail="也许它被移动了，或者从未公开。" />;
// article.tsx missing post branch: retain the existing not-public message and posts destination
return <RecoveryPage title="这篇文章没有公开。" />;
// news-issue.tsx missing issue branch
return <RecoveryPage title="这期新闻没有公开。" news />;
```

```css
.error-page { padding-block: var(--space-5); }
.error-page__code { margin: 0 0 .65rem; font: 580 var(--text-meta)/var(--line-meta) var(--sans); color: var(--coral-interactive); letter-spacing: .12em; }
.error-page h1 { margin: 0; font: 670 var(--text-page)/var(--line-page) var(--sans); letter-spacing: -.04em; }
.error-page__detail { font: var(--text-body)/var(--line-body) var(--serif); }
.error-page nav { display: flex; flex-wrap: wrap; gap: var(--space-2); margin-block-start: var(--space-3); font-size: var(--text-ui); }
.error-page nav a:hover { color: var(--coral-interactive); }
```

- [ ] **Step 4: Verify green and commit before the runtime probe.** Run `pnpm build && node --test scripts/test-site-reading.mjs`. Check `/404.html` in the built static site and `/this-page-does-not-exist/`, `/posts/this-post-does-not-exist/`, `/news/2000-01-01/` in `pnpm dev`.

```bash
git add app/components/RecoveryPage.tsx app/root.tsx app/routes/not-found.tsx app/routes/article.tsx app/routes/news-issue.tsx app/styles/global.css scripts/test-site-reading.mjs
git diff --cached --check && git commit -m "feat(errors): share branded recovery and site chrome"
```

- [ ] **Step 5: Trigger and verify the runtime boundary in dev only.** After `git status --short` is empty, temporarily insert `throw new Error('local site frame probe');` as the first line of `About()` in `app/routes/about.tsx`, reload `/about/` via `pnpm dev`, and check the generic message, one header, one main, one footer, working index/skip link and both recovery URLs. Revert only the probe with `git restore -- app/routes/about.tsx`; rerun `git status --short` and reload About. Never stage the probe.

### Task 6: Connect the six-stage static journey to main-site context

**Files:**
- Modify: `static/journeys/xibei-73-days/index.html:30-204`, `app/components/SiteFrame.tsx`, `app/styles/global.css`
- Test: `scripts/test-site-reading.mjs`

**Interfaces:**
- Consumes: existing static `/journeys/xibei-73-days/`, `termHref(kind: TaxonomyKind, term: string): string`, `uniqueTerms(key: TaxonomyKind): string[]` and the published `西北行` series.
- Produces: no-JS hashes `#chapter-01` through `#chapter-06`, links to `/series/%E8%A5%BF%E5%8C%97%E8%A1%8C/`, and a drawer shortcut if the existing series is published. Preserve independent theme, metadata, manuscript and map deep link.

- [ ] **Step 1: Append failing checks.**

```js
test('static journey has six working local targets and existing site and series exits', async () => {
  const page = await builtPage('/journeys/xibei-73-days/');
  const nav = (className) => page.match(new RegExp(`<nav class="${className}"[^>]*>[\\s\\S]*?<\\/nav>`))?.[0] ?? '';
  const series = '/series/%E8%A5%BF%E5%8C%97%E8%A1%8C/';
  const chapterNav = nav('journey-contents');
  assert.equal((chapterNav.match(/href="#chapter-0[1-6]"/g) ?? []).length, 6);
  for (const n of ['01','02','03','04','05','06']) {
    assert.ok(chapterNav.includes(`href="#chapter-${n}"`));
    assert.equal((page.match(new RegExp(`id="chapter-${n}"`, 'g')) ?? []).length, 1);
  }
  for (const group of ['journey-context','journey-nav']) {
    assert.ok(nav(group).includes(`href="${series}"`));
    assert.ok(nav(group).includes('href="/"'));
    assert.ok(nav(group).includes('href="/posts/"'));
  }
  assert.match(page, /rel="canonical" href="https:\/\/heyiweiben.com\/journeys\/xibei-73-days\/"/);
  assert.match(page, /href="amapuri:\/\/workInAmap\//);
  const index = await builtPage('/');
  assert.match(index, /class="index-panel__journey-context"/);
  assert.ok(index.includes(`href="${series}"`));
});
```

- [ ] **Step 2: Observe red.** `node --test --test-name-pattern='static journey' scripts/test-site-reading.mjs`; expect zero TOC anchors.
- [ ] **Step 3: Add static navigation and IDs.** Insert `.journey-context` between `<div class="page">` and existing Hero. Insert the TOC after existing `.section-note` and before the first chapter. Give each existing `article.chapter` its sequential ID and `tabindex="-1"` in markup without touching inner content. Add the same series link to `.journey-nav` between existing home and posts links; retain all current destinations. Add the inline rules after the existing journey CSS, not a shared React frame, preserving the original hero/photos/grid/ledger/roadbook images and presentation.

```html
<nav class="journey-context" aria-label="旅程与主站">
  <a href="/">何以为本</a>
  <span>旅程</span>
  <a href="/series/%E8%A5%BF%E5%8C%97%E8%A1%8C/">西北行系列</a>
  <a href="/posts/">全部文章</a>
</nav>
```

```html
<nav class="journey-contents" aria-label="六段旅程目录">
  <ol>
    <li><a href="#chapter-01">01 先把家留在身后</a></li>
    <li><a href="#chapter-02">02 赶上北疆最好的秋天</a></li>
    <li><a href="#chapter-03">03 在封路前，走完整条独库</a></li>
    <li><a href="#chapter-04">04 南疆不是经过，是生活</a></li>
    <li><a href="#chapter-05">05 从火焰山，走回河西走廊</a></li>
    <li><a href="#chapter-06">06 最后一段，是回家的路</a></li>
  </ol>
</nav>
```

```css
.journey-context{display:flex;flex-wrap:wrap;align-items:center;gap:.25rem 1rem;padding:.65rem clamp(20px,5vw,54px);color:var(--paper);background:var(--ink);font-size:.875rem}
.journey-context a,.journey-nav a{overflow-wrap:anywhere}
.journey-contents ol{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 1rem;margin:0 0 1rem;padding:0;list-style:none;border-block-start:1px solid var(--line)}
.journey-contents a{display:grid;align-content:center;min-height:48px;padding:.4rem 0;border-block-end:1px solid var(--line);overflow-wrap:anywhere}
.chapter[id]{scroll-margin-block-start:1rem}
@media(width < 480px){.journey-contents ol{grid-template-columns:minmax(0,1fr)}.amap-open{flex-wrap:wrap;gap:.25rem}.hero-meta .pill{white-space:normal;max-width:100%}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}.js picture img{transition:none}}
@media print{.journey-context,.journey-contents{display:none}}
```

- [ ] **Step 4: Add the contextual app drawer shortcut.** In `SiteFrame.tsx`, import `termHref, uniqueTerms` from `~/content`, compute `const journeySeries = uniqueTerms("series").includes("西北行") ? termHref("series", "西北行") : undefined;` at module scope, and insert the block below after primary links, before `.index-panel__secondary`. It is explicitly a secondary context link, not a renamed `旅程` or a new `/journeys/` route. Existing modal close and current-state handling applies.

```tsx
{journeySeries && <p className="index-panel__journey-context">
  <Link to={journeySeries} aria-current={current(journeySeries)}>旅程 · 西北行系列</Link>
</p>}
```

```css
.index-panel__journey-context { margin: .35rem 0 .6rem; font-size: var(--text-ui); }
.index-panel__journey-context a { display: inline-flex; align-items: center; min-height: 44px; }
```

- [ ] **Step 5: Verify green.** `pnpm build && node --test scripts/test-site-reading.mjs && pnpm check`. Start `python3 -m http.server 1413 --bind 127.0.0.1 --directory build/client` and open `http://127.0.0.1:1413/journeys/xibei-73-days/`; verify the six hash and home/archive links with keyboard and JS disabled. Python's server decodes the percent-encoded series directory name; use `pnpm dev` at `http://127.0.0.1:1313` for both directions between journey and encoded series, and the build link check for the literal on-disk path. At 320px verify all six target headings and the map button remain reachable with no overflow. Confirm existing links and photos are unchanged and reduced motion disables smooth jumps.
- [ ] **Step 6: Commit.**

```bash
git add static/journeys/xibei-73-days/index.html app/components/SiteFrame.tsx app/styles/global.css scripts/test-site-reading.mjs
git diff --cached --check && git commit -m "feat(journey): connect the six-stage roadbook to site context"
```

### Task 7: Enforce final contracts, reconcile design docs and read back all widths

**Files:**
- Modify: `scripts/check-build.mjs`, `DESIGN.md`, `app/styles/global.css`, `qa/{desktop,ultrawide,mobile}/{04-article,05-about}.png`
- Create: `docs/superpowers/qa/2026-12-12-sitewide-layout-reading.md`
- Test: `scripts/test-site-reading.mjs`, `scripts/test-site-foundation.mjs`, `scripts/test-site-indexes.mjs`

**Interfaces:**
- Consumes: three green `node:test` suites, `build/client/build-meta.json` (`commit: string`, `newsDigest: string`, `newsDates: string[]`), and previous phases' QA notes.
- Produces: all contracts running in `pnpm build` and `pnpm check`; release read-back keyed by SHA and digest, only after a separately authorized deployment. No release automation changes.

- [ ] **Step 1: Append the final typography contract, then observe red if any legacy size remains.** In the suite add this check to catch unowned hard-coded sizes (font inheritance is valid for inline code; the derived home feature is the only contextual clamp). `node --test --test-name-pattern='legacy rule' scripts/test-site-reading.mjs`.

```js
test('no legacy rule uses a freehand font size outside the home feature', async () => {
  const css = (await builtPage()).match(/<style>([\s\S]*?)<\/style>/)[1];
  const sizes = [...css.matchAll(/(?:^|[;{])\s*font-size\s*:\s*([^;\n}]+)/g)].map((m) => m[1].trim());
  assert.ok(sizes.length);
  const rogue = sizes.filter((size) => !(/^var\(--text-/.test(size) || size === 'inherit'));
  assert.deepEqual(rogue, []);
  assert.equal((css.match(/var\(--text-display\)/g) ?? []).length, 1);
  assert.match(css, /--text-feature-home:\s*clamp\(/);
});
```

- [ ] **Step 2: Remove residual obsolete rules, rerun green, and register.** Search with `git grep -nE -- '--page-gutter|font-size:|article-reading|page-intro|760px|900px' app/styles/global.css`. Remove `--page-gutter` and dead selectors; keep Phase 1's explicit 760px footer arrangement and any asset-only legacy breakpoint that doesn't alter type/geometry, or align asset switches to `<768px`. Replace nonsemantic residual size declarations with `var(--text-meta)` for labels and `var(--text-ui)` for controls. Do not alter locked visual refs or the journey's independent magazine typography. `pnpm build && node --test scripts/test-site-reading.mjs`. Then replace the existing check script call with:

```js
execFileSync(process.execPath, ['--test', 'scripts/test-site-foundation.mjs', 'scripts/test-site-indexes.mjs', 'scripts/test-site-reading.mjs'], { stdio: 'inherit' });
```

- [ ] **Step 3: Update `DESIGN.md` without retaining obsolete contradictory numbers.** Replace the old type/spacing, shell and responsive rules with the implemented values and names. Replace the old drawer timings and `inert` implementation with the native modal contract; update footer, Hero composition, article/news heading heights, folded TOC, About matrix and 404 recovery to match. Use this as the normative numeric summary (retain existing brand/content/asset rules):

```markdown
- 站点外框 `84rem`，索引网格 `80rem`，阅读主轴 `43rem`；字号使用 `app/styles/global.css` 的九个 `--text-*` 语义变量。
- 页头在正常文档流中；原生模态索引支持 Escape、焦点限制和回焦；分类、标签和系列是次级索引。
- 首页 84svh（<768px 为 76svh），仅保留一主两辅和文章总览；正文标题与导语共用轴线。
- 阅读页在 1180px 以上使用对称三轨；更窄时目录折叠到正文前，触控高度至少 48px。普通文章与新闻分别使用约 280–340px、200–280px 题头。
- 关于页的五项矩阵独立宽排；404 与运行时错误提供回到首页和进入文章索引的入口。旅程专题保持独立视觉与既有 URL。
```

- [ ] **Step 4: Review the real outputs at all sizes.** Run `pnpm dev` for interaction and the Task 6 static server for built pages. At 1440×1000, 1180×900, 1179×900, 1024×900, 901×900, 900×900, 768×900, 767×900, 761×900, 760×900, 390×844, 360×800, 320×700, use `/posts/why-restart-personal-blog/`, `/posts/second-poem/`, `/news/2026-12-11/`, `/about/`, `/404/`, `/journeys/xibei-73-days/`; recheck home and browse routes after CSS cleanup. Compare Chinese title area, counts and breaks; avoid lonely punctuation or split metadata. Count no more than four competing editorial tiers in each composition; classify meta, UI and ordinary prose as supporting rather than new headline weights. Check color contrast (4.5:1 for normal-sized copy), relative axes, sources → list → footer, keyboard flow and reduced motion. Repeat font measurement with viewport continuously dragged 320–1440px and specifically at 760/761 and 900/901; body, section and page scale must never grow as width decreases. Use this console probe on article:

```js
const rect = (s) => document.querySelector(s).getBoundingClientRect();
const size = (s) => parseFloat(getComputedStyle(document.querySelector(s)).fontSize);
const body = size('.reading-content');
console.table({ overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  headingDelta: rect('.article-hero h1').left - rect('.reading-content').left,
  closeDelta: rect('.article-close').left - rect('.reading-content').left,
  pageRatio: size('.article-hero h1') / body, sectionRatio: size('.prose h2') / body });
```

- [ ] **Step 5: Record QA and refresh visual evidence.** In `docs/superpowers/qa/2026-12-12-sitewide-layout-reading.md` record actual widths, tested routes, computed ratios, keyboard/error/journey findings and any intentional spec clarifications. Update `04-article.png` with `/posts/why-restart-personal-blog/`, `05-about.png` with `/about/`, at 1440×1000, 1920×1080 and 390×844 in each matching QA directory. Read Phase 1 and Phase 2 notes before declaring the redesign ready. Leave `references/locked/v1/` untouched.
- [ ] **Step 6: Verify invariants and commit.** Run the commands below. All checks must exit zero, including all three static suites. Protected-content and route/canonical generator diffs must be empty; verify retained meta blocks/same canonical conditions in the app route diff against `cec69ad`. Inspect the standalone journey `<head>` diff: only CSS changes allowed; JSON-LD, Open Graph and canonical remain identical. Follow `AGENTS.md` on corrective rerun if any check fails.

```bash
pnpm install --frozen-lockfile && pnpm test && pnpm typecheck && pnpm build && pnpm check && git diff --check
git diff --exit-code cec69ad -- content app/routes.ts react-router.config.ts scripts/generate-content.mjs scripts/postbuild.mjs package.json pnpm-lock.yaml
git add scripts/check-build.mjs scripts/test-site-reading.mjs app/styles/global.css DESIGN.md docs/superpowers/qa/2026-12-12-sitewide-layout-reading.md qa/{desktop,ultrawide,mobile}/{04-article,05-about}.png
git diff --cached --check && git commit -m "test(layout): enforce reading contracts and record sitewide QA"
```

- [ ] **Step 7: Record release read-back instructions; do not publish.** From the final implementation commit, run `pnpm release:verify` to generate identity metadata for that exact SHA. Use `git rev-parse HEAD` and `node -p 'JSON.stringify(require("./build/client/build-meta.json"))'` to record the local SHA and news digest. After a separately authorized deploy, run `pnpm verify:deployment "$(node -p 'require("./build/client/build-meta.json").newsDates[0]')" "$(git rev-parse HEAD)"` from the checkout built for that release. Expect its JSON `ok`, `commit`, `newsDigest`, source count and production canonical to match the local evidence. Reopen live home, archive, issue, a regular article, About, 404 and journey once at desktop and mobile sizes to confirm the deployed HTML/rollout; report any mismatch rather than initiating another deploy.
