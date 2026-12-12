# Sitewide Home, Archive, News List, and Taxonomy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the home page and every browse route into a coherent set of editorial entry points with dense, readable lists and no content changes.

**Architecture:** Keep routes and generated data intact; use one composition for home features and one shared list frame for archive, news and taxonomy. Render all content in prerendered HTML and use Phase 1 tokens and test fixtures. Phase 3 reuses the news title presentation helper without changing the data model or feed.

**Tech Stack:** TypeScript, React 19, React Router Framework Mode, Vite, CSS, Node `node:test`, pnpm 11.19.0.

## Global Constraints

- Approved source: `docs/superpowers/specs/2026-12-11-sitewide-layout-redesign-design.md` §§2–5, 8–12. Start after `docs/superpowers/plans/2026-12-12-sitewide-layout-foundation.md` passes its phase gate.
- 不修改现有 URL 和路由结构；不修改主导航名称；不改写文章、新闻和静态页正文；不改变 SEO 元数据和 canonical 规则。
- 不替换品牌名称、Logo、水墨图片和主色体系；不引入新的前端框架或设计系统依赖；不使用卡片堆叠、阴影盒子、AI 渐变或高强度动画。
- Node `>=20.9.0` and pnpm `>=11.19.0 <12` per `package.json`; use pinned pnpm `11.19.0` on a compatible Node runtime. No content, lockfile, route-config, push, deployment, or workflow edits.
- Main nav taxonomy remains secondary, canonical links remain encoded and slash-terminated, and journey links remain ordinary anchors to the static document. The home masthead is the only `--text-display` use; preserve reduced-motion static ink and keyboard focus.

---

## File structure

- `app/routes/home.tsx`, `app/components/HeroLandscape.tsx`, `app/components/ArticleList.tsx`: explicit featured selection, shared entry metadata, and the existing animated landscape. `ArticleList` only serves home; specialize it without a generic variant API.
- `app/components/ListPage.tsx` (new): centered list frame and page heading. `app/components/ArchiveView.tsx`: grouped years and reusable scan rows.
- `app/routes/archive.tsx`, `app/routes/news.tsx`, `app/routes/taxonomy-index.tsx`, `app/routes/taxonomy.tsx`: archive filters, issue list, term inventory, filtered results. `app/content.ts`: small pure title presentation helper and term types/encoded href utility; leave `publishedPosts` intact unless removing dead code in the home patch.
- `app/styles/global.css`: replace obsolete home/list declarations and their old breakpoint duplicates; do not change reading rules.
- `scripts/test-site-indexes.mjs` (new), `scripts/check-build.mjs`: published HTML contracts. `scripts/verify-deployment.mjs`: retain exact title identity verification on the redesigned list. `docs/superpowers/qa/2026-12-12-sitewide-layout-indexes.md` (new at execution): viewport evidence.
- `qa/{desktop,ultrawide,mobile}/{01-hero,02-home-writing,03-archive}.png`: refresh intentional layout differences without changing locked references.

- [ ] From a clean Phase 1 checkout, run `pnpm install --frozen-lockfile && pnpm test && pnpm typecheck && pnpm build && pnpm check`; expect the foundation suite green. Use `corepack pnpm` if no pnpm shim is installed.

### Task 1: Keep the landscape and render explicit one-plus-two features

**Files:**
- Modify: `app/routes/home.tsx:17-32`, `app/components/ArticleList.tsx:1-21`, `app/components/HeroLandscape.tsx:26-56`, `app/styles/global.css`
- Test: `scripts/test-site-indexes.mjs` (new)

**Interfaces:**
- Consumes: `findPost(slug: string): Post | undefined`, `formatDate(date: string): string`, `.site-frame`, `builtPage(url?: string): Promise<string>`, `mainHtml(html: string): string`.
- Produces: `ArticleList({ primary, secondary }: { primary: Post; secondary: readonly Post[] }): JSX.Element` and `.home-features__primary`/`.home-features__secondary`. Published titles and summaries render as-is.

- [ ] **Step 1: Write the failing contract.**

```js
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { builtPage, mainHtml, escapeHtml } from './site-layout-fixtures.mjs';
const manifest = JSON.parse(await readFile('app/generated/content.json', 'utf8'));

test('home has one editorial lead and two complete secondary entries', async () => {
  const html = mainHtml(await builtPage());
  const cards = [...html.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/g)].map((m) => m[0]);
  assert.equal(cards.length, 3);
  assert.match(cards[0], /home-features__primary/);
  assert.match(cards[0], /编辑精选/);
  const slugs = ['why-restart-personal-blog', 'after-ai-becomes-productive-force', 'xibei-73-days'];
  for (const [i, slug] of slugs.entries()) {
    const post = manifest.posts.find((entry) => entry.slug === slug);
    assert.ok(post, slug);
    assert.ok(cards[i].includes(`href="${post.permalink}"`));
    assert.ok(cards[i].includes(escapeHtml(post.summary)));
    if (i) assert.match(cards[i], /home-features__secondary/);
  }
  assert.match(html, /id="home-title"[^>]*>问题之下<\/h1>/);
  assert.match(html, /href="\/posts\/"[^>]*>查看全部文章/);
});
```

- [ ] **Step 2: Observe red.** `node --test --test-name-pattern='home has' scripts/test-site-indexes.mjs`; expect no explicit lead marker in current output.
- [ ] **Step 3: Declare editorial choices and implement the layout components.** In `home.tsx`, replace the `publishedPosts` import with `findPost`. Remove the old `posts` selection. Keep the existing `main`, `HeroLandscape` and `writing-title`, and replace the inner section with this code; no second article module or scroll cue. An unpublished chosen article is a configuration error surfaced by prerender, not a silent swap to a chronological item. Update the named slugs and fixture intentionally only when editorial selection changes.

```tsx
const featureSlugs = {
  primary: "why-restart-personal-blog",
  secondary: ["after-ai-becomes-productive-force", "xibei-73-days"],
} as const;
function selectedPost(slug: string) {
  const post = findPost(slug);
  if (!post) throw new Error(`Home editorial choice is not public: ${slug}`);
  return post;
}
// In Home, after <HeroLandscape />:
<section id="writing" className="home-writing" aria-labelledby="writing-title">
  <div className="home-writing__inner site-frame">
    <h2 id="writing-title">精选</h2>
    <ArticleList primary={selectedPost(featureSlugs.primary)} secondary={featureSlugs.secondary.map(selectedPost)} />
    <Link className="text-link" to="/posts/">查看全部文章<span aria-hidden="true" /></Link>
  </div>
</section>
```

```tsx
// app/components/ArticleList.tsx
import { Link } from "react-router";
import { formatDate } from "~/content";
import type { Post } from "~/types";

function Feature({ post, primary }: { post: Post; primary: boolean }) {
  return <article className={primary ? "home-features__primary" : "home-features__secondary"}>
    <p className="home-features__meta">{primary && <span className="meta-unit">编辑精选</span>}
      <time className="meta-unit" dateTime={post.date}>{formatDate(post.date)}</time></p>
    <h3 className="title-balance">{post.layout === "journey"
      ? <a href={post.permalink}>{post.title}</a> : <Link to={post.permalink}>{post.title}</Link>}</h3>
    <p className="home-features__summary">{post.summary}</p>
  </article>;
}
export function ArticleList({ primary, secondary }: { primary: Post; secondary: readonly Post[] }) {
  return <div className="home-features"><Feature post={primary} primary />
    <div className="home-features__support">{secondary.map((post) => <Feature key={post.slug} post={post} primary={false} />)}</div>
  </div>;
}
```

In `HeroLandscape.tsx`, add `className="title-balance"` after `id="home-title"`; switch all six small-screen `<source>` conditions to `media="(width < 768px)"` (two in each picture). Keep exact assets, order, priorities and existing opt-out effect.

- [ ] **Step 4: Replace the layout CSS.** Remove old `.home-writing*`, `.article-list`, `.article-row*`, Hero copy/height declarations and their breakpoint overrides; keep existing hero image, clip, mist and reduced-motion rules. Use the existing `.hero::after` as the only seam (not a second fog overlay), fading to `var(--paper)` by the bottom 12%; keep `.hero__mist` within the art region. For list titles, hover uses the accessible coral color, focus retains Phase 1 outline, active is one-pixel press, with no added animation. The home feature is a derived semantic role: the generic `--text-feature` floor cannot meet the mobile 1.3 ratio with `--text-list`; use the formula below with no breakpoint jump. On home only, use UI-scale for the section label and body-scale summaries/subtitle; supporting labels/chrome are not competing display levels.

```css
:root { --text-feature-home: clamp(1.72rem, .46rem + 2.47vw, 2.38rem); }
.hero { min-height: 84svh; display: grid; align-items: center; }
.hero::after { content: ""; position: absolute; inset: auto 0 0; height: 12%;
  background: linear-gradient(transparent, var(--paper)); pointer-events: none; }
.hero__copy { position: relative; z-index: 1; width: min(var(--frame-site), calc(100% - 2 * var(--gutter)));
  margin-inline: auto; padding-block: var(--space-3); }
.hero__copy h1 { margin: 0; font-size: var(--text-display); line-height: var(--line-display); font-weight: 680; letter-spacing: -.045em; }
.hero__copy p { margin: var(--space-2) 0 0; font: var(--text-body)/var(--line-body) var(--serif); }
.home-writing { background: var(--paper); padding-block: var(--space-2) var(--space-5); }
.home-writing h2 { margin: 0 0 var(--space-2); font-size: var(--text-ui); letter-spacing: .09em; }
.home-features { display: grid; grid-template-columns: minmax(0, 62fr) minmax(0, 38fr);
  border-block: 1px solid var(--line); }
.home-features article { padding-block: var(--space-2); min-width: 0; }
.home-features__primary { padding-inline-end: var(--space-3); }
.home-features__support { border-inline-start: 1px solid var(--line); padding-inline-start: var(--space-3); }
.home-features__secondary + .home-features__secondary { border-block-start: 1px solid var(--line); }
.home-features h3 { margin: .4rem 0; font-size: var(--text-list); line-height: var(--line-list); font-weight: 640; }
.home-features__primary h3 { font-size: var(--text-feature-home); letter-spacing: -.025em; }
.home-features__meta { display: flex; flex-wrap: wrap; gap: .25rem .75rem; margin: 0;
  font-size: var(--text-meta); line-height: var(--line-meta); color: var(--ink-soft); }
.home-features__summary { margin: .45rem 0 0; font: var(--text-body)/var(--line-body) var(--serif); color: var(--ink-soft); }
.home-features__secondary .home-features__summary { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.home-features h3 a { text-decoration: none; }
.home-features h3 a:hover, .text-link:hover { color: var(--coral-interactive); }
.home-features h3 a:active, .text-link:active { position: relative; top: 1px; }
.text-link { margin-top: var(--space-3); font-size: var(--text-ui); }
@media (width < 768px) {
  .hero { min-height: 76svh; }
  .home-features { grid-template-columns: minmax(0, 1fr); }
  .home-features__primary, .home-features__support { padding-inline: 0; border-inline: 0; }
  .home-features__support { border-block-start: 1px solid var(--line); }
}
```

- [ ] **Step 5: Verify green.** `pnpm build && node --test scripts/test-site-indexes.mjs`. Expect three real feature articles, with the same mountain source files and no duplicate journey entry. In `pnpm dev` verify the feature heading is visible at 1440×1000 and 390×844 with no scroll prompt.
- [ ] **Step 6: Commit.**

```bash
git add app/routes/home.tsx app/components/ArticleList.tsx app/components/HeroLandscape.tsx app/styles/global.css scripts/test-site-indexes.mjs
git diff --cached --check && git commit -m "feat(home): compose one editorial lead and two supporting reads"
```

### Task 2: Share the list frame and compact the archive

**Files:**
- Create: `app/components/ListPage.tsx`
- Modify: `app/routes/archive.tsx:12-31`, `app/components/ArchiveView.tsx:5-27`, `app/styles/global.css`
- Test: `scripts/test-site-indexes.mjs`

**Interfaces:**
- Consumes: `.content-frame`, `chronologicalPosts(): Post[]`, `uniqueTerms(key: 'categories' | 'tags' | 'series'): string[]`.
- Produces: `ListPage(props: { title: string; description?: string; eyebrow?: string; landscape?: boolean; children: ReactNode }): JSX.Element` and `.list-page__inner.content-frame`. Preserve `ArchiveView({ posts }: { posts: Post[] }): JSX.Element` for taxonomy.

- [ ] **Step 1: Append the failing contract.**

```js
test('archive uses the list axis and renders canonical chronological rows', async () => {
  const html = mainHtml(await builtPage('/posts/'));
  assert.match(html, /list-page__inner content-frame/);
  assert.match(html, /<details[^>]*archive-filter/);
  const rows = [...html.matchAll(/<article class="archive-entry">([\s\S]*?)<\/article>/g)].map((m) => m[1]);
  const expected = [...manifest.posts].sort((a,b) => b.date.localeCompare(a.date));
  assert.equal(rows.length, expected.length);
  for (const [i, post] of expected.entries()) {
    assert.ok(rows[i].includes(`href="${post.permalink}"`));
    assert.ok(rows[i].includes(`datetime="${post.date}"`));
    assert.match(rows[i], /archive-entry__category/);
  }
});
```

- [ ] **Step 2: Observe red.** `node --test --test-name-pattern='archive uses' scripts/test-site-indexes.mjs`; expect missing list frame.
- [ ] **Step 3: Implement the frame and route.** Preserve the archive meta export and data calls. CSS switches between a single visible desktop nav and a closed mobile details; ensure the hidden duplicate is `display:none`, so there is one visible set of filters/focus stops. Keep one `main` per route. In `ArchiveView`, keep year grouping and `<h3>` links, add `.meta-unit` to `<time>` and `className="archive-entry__category meta-unit"` to the category `<p>`, and `.title-balance` to `<h3>`.

```tsx
// app/components/ListPage.tsx
import type { ReactNode } from "react";
export function ListPage({ title, description, eyebrow, landscape = false, children }: {
  title: string; description?: string; eyebrow?: string; landscape?: boolean; children: ReactNode;
}) {
  return <main id="main-content" tabIndex={-1} className="list-page">
    {landscape && <div className="archive-page__haze" aria-hidden="true" />}
    <div className="list-page__inner content-frame">
      <header className="list-page__intro">
        {eyebrow && <p className="list-page__eyebrow">{eyebrow}</p>}
        <h1 className="title-balance">{title}</h1>
        {description && <p className="list-page__description">{description}</p>}
      </header>
      {children}
    </div>
  </main>;
}
```

```tsx
// In archive.tsx, import ListPage from ~/components/ListPage; replace the route JSX.
const filters = <nav className="term-filter" aria-label="按分类查看">
  <Link to="/posts/" aria-current="page">全部</Link>
  {categories.map((category) => <Link key={category} to={`/categories/${encodeURIComponent(category)}/`}>{category}</Link>)}
</nav>;
return <ListPage title="文章" description="按时间，回到问题发生的地方。" landscape>
  <div className="archive-filter-wide">{filters}</div>
  <details className="archive-filter"><summary>按分类查看</summary>{filters}</details>
  <ArchiveView posts={posts} />
</ListPage>;
```

- [ ] **Step 4: Implement the scan grid.** Replace the old archive/row rules and overrides. Keep the existing decorative image URL and mobile variant, anchoring `.archive-page__haze` to `.list-page` with `pointer-events:none` and clipping the art only. Add a steady paper overlay over the dense list using `color-mix`; leave the existing taxonomy intro/filter selectors in place until Task 4 if still consumed.

```css
.list-page { position: relative; isolation: isolate; overflow-x: clip; }
.list-page__inner { position: relative; padding-block: var(--space-4) var(--space-5); }
.list-page__intro { margin-block-end: var(--space-2); }
.list-page__intro h1 { margin: 0; font-size: var(--text-page); line-height: var(--line-page); font-weight: 670; letter-spacing: -.04em; }
.list-page__description { margin: .45rem 0 0; color: var(--ink-soft); font: var(--text-body)/var(--line-body) var(--serif); }
.list-page__eyebrow { margin: 0 0 .35rem; font-size: var(--text-meta); color: var(--ink-soft); letter-spacing: .06em; }
.archive-filter { display: none; }
.list-page .term-filter { display: flex; flex-wrap: wrap; gap: .25rem 1rem; margin: 0 0 .75rem;
  font-size: var(--text-ui); }
.list-page .term-filter a { display: inline-flex; align-items: center; min-height: 44px; padding: 0; }
.archive-years { background: color-mix(in srgb, var(--paper) 96%, transparent); border-block-start: 1px solid var(--line); }
.archive-year { display: grid; grid-template-columns: 6rem minmax(0, 1fr); gap: var(--space-2); padding-block: .6rem 1.1rem; }
.archive-year > h2 { margin: .5rem 0 0; font: 620 var(--text-list)/var(--line-list) var(--sans); font-variant-numeric: tabular-nums; }
.archive-year + .archive-year { border-block-start: 1px solid var(--line); }
.archive-entry { display: grid; grid-template-columns: 6rem minmax(0, 1fr) minmax(5rem, 12%); gap: .3rem 1rem;
  align-items: baseline; padding-block: .7rem; }
.archive-entry + .archive-entry { border-block-start: 1px solid var(--line); }
.archive-entry time, .archive-entry__category { margin: 0; font: 550 var(--text-meta)/var(--line-meta) var(--sans); color: var(--ink-soft); }
.archive-entry h3 { margin: 0; font: 620 var(--text-list)/var(--line-list) var(--sans); }
.archive-entry h3 a { text-decoration: none; }
.archive-entry h3 a:hover, .list-page .term-filter a:hover { color: var(--coral-interactive); }
.archive-entry h3 a:active { position: relative; top: 1px; }
@media (width < 768px) {
  .archive-filter-wide { display: none; }
  .archive-filter { display: block; }
  .archive-filter summary { cursor: pointer; min-height: 44px; align-content: center; font-size: var(--text-ui); }
  .archive-year { grid-template-columns: minmax(0, 1fr); gap: .25rem; }
  .archive-entry { grid-template-columns: max-content minmax(0, 1fr); }
  .archive-entry h3 { grid-column: 1 / -1; grid-row: 2; }
}
```

- [ ] **Step 5: Verify green.** `pnpm build && node --test scripts/test-site-indexes.mjs`. In browser, confirm result rows at 1000px and 844px heights, keyboard toggling of mobile filters, no empty space left by the second filter rendition and no duplicate tab targets.
- [ ] **Step 6: Commit.**

```bash
git add app/components/ListPage.tsx app/routes/archive.tsx app/components/ArchiveView.tsx app/styles/global.css scripts/test-site-indexes.mjs
git diff --cached --check && git commit -m "feat(archive): align yearly rows and compact category filters"
```

### Task 3: Give news one date and a useful issue link

**Files:**
- Modify: `app/routes/news.tsx:11-36`, `app/content.ts`, `app/styles/global.css`, `scripts/verify-deployment.mjs:55-76`
- Test: `scripts/test-site-indexes.mjs`

**Interfaces:**
- Consumes: `newsIssues(): NewsIssue[]`, `formatDate(date: string): string`, `ListPage`, `escapeHtml(value: unknown): string`.
- Produces: `newsDisplayTitle(issue: Pick<NewsIssue, "title" | "date">): string` for Phase 3 and `.news-list__item[data-issue-title]` for exact source title checks. Preserve `NewsIssue`, canonicals, content, RSS and sitemap.

- [ ] **Step 1: Append the failing contract.**

```js
test('news entries retain source identity, with one visible date and one linked title', async () => {
  const html = mainHtml(await builtPage('/news/'));
  assert.match(html, /list-page__inner content-frame/);
  assert.doesNotMatch(html, /阅读全文/);
  const rows = [...html.matchAll(/<article\b[^>]*class="news-list__item"[^>]*>[\s\S]*?<\/article>/g)].map((m) => m[0]);
  const issues = [...manifest.news].sort((a,b) => b.date.localeCompare(a.date));
  assert.equal(rows.length, issues.length);
  if (!issues.length) assert.match(html, /今天没有达到公开标准的新闻/);
  for (const [i, issue] of issues.entries()) {
    const body = rows[i].slice(rows[i].indexOf('>') + 1);
    assert.ok(rows[i].includes(`data-issue-title="${escapeHtml(issue.title)}"`));
    assert.ok(body.includes(`href="${issue.permalink}"`));
    assert.equal((body.match(/<a\b/g) ?? []).length, 1);
    assert.equal((body.match(/<time\b/g) ?? []).length, 1);
    assert.ok(body.includes(escapeHtml(issue.summary)));
    assert.ok(body.includes(`${issue.sources.length} 个原始来源`));
    const heading = body.match(/<h2\b[^>]*>[\s\S]*?<\/h2>/)[0];
    const [y,m,d] = issue.date.split('-').map(Number);
    assert.ok(!heading.includes(`${y}年${m}月${d}日`));
  }
});
```

- [ ] **Step 2: Observe red.** `node --test --test-name-pattern='news entries' scripts/test-site-indexes.mjs`; expect missing shared frame or duplicated read link.
- [ ] **Step 3: Render the new list.** Append this helper to `app/content.ts`. Strip only a conventional trailing issue-date suffix, not a date embedded in original editorial copy. Preserve title in data, use accessible link text with date for identical mastheads, and leave the empty-state paragraph unchanged.

```ts
export function newsDisplayTitle(issue: Pick<NewsIssue, "title" | "date">): string {
  for (const date of [formatDate(issue.date), issue.date]) {
    const suffix = `｜${date}`;
    if (issue.title.endsWith(suffix) && issue.title.length > suffix.length) return issue.title.slice(0, -suffix.length);
  }
  return issue.title;
}
```

```tsx
// news.tsx: import ListPage and newsDisplayTitle alongside existing imports; retain the meta export.
return <ListPage title="新闻" eyebrow="每日更新 · 来源可追溯" description="每天选几条值得关注的消息，聊聊它们可能带来的变化。">
  {issues.length ? <div className="news-list">
    {issues.map((issue) => <article className="news-list__item" key={issue.date} data-issue-title={issue.title}>
      <div className="news-list__meta">
        <time className="meta-unit" dateTime={issue.date}>{formatDate(issue.date)}</time>
        <span className="meta-unit">{issue.sources.length} 个原始来源</span>
      </div>
      <div><h2 className="title-balance"><Link to={issue.permalink}
        aria-label={`${newsDisplayTitle(issue)}，${formatDate(issue.date)}`}>{newsDisplayTitle(issue)}</Link></h2>
        <p>{issue.summary}</p></div>
    </article>)}
  </div> : <p className="empty-state">今天没有达到公开标准的新闻。</p>}
</ListPage>;
```

```css
/* Replace .news-page, .page-intro--news, .news-page__eyebrow,
   .news-list__read and all old .news-list selectors/overrides. */
.news-list { border-block-start: 1px solid var(--line); background: var(--paper); }
.news-list__item { display: grid; grid-template-columns: 9rem minmax(0, 1fr); gap: .4rem 1rem;
  padding-block: var(--space-2); border-block-end: 1px solid var(--line); }
.news-list__meta { display: flex; flex-wrap: wrap; gap: .25rem .8rem; align-content: start;
  font: 550 var(--text-meta)/var(--line-meta) var(--sans); color: var(--ink-soft); }
.news-list__item h2 { margin: 0; font: 640 var(--text-list)/var(--line-list) var(--sans); }
.news-list__item a { text-decoration: none; }
.news-list__item a:hover { color: var(--coral-interactive); }
.news-list__item a:active { position: relative; top: 1px; }
.news-list__item p { max-width: var(--frame-reading); margin: .45rem 0 0; font: var(--text-body)/var(--line-body) var(--serif); }
@media (width < 768px) { .news-list__item { grid-template-columns: minmax(0, 1fr); } }
```

- [ ] **Step 4: Preserve deployment identity checks.** In `scripts/verify-deployment.mjs`, import `escapeHtml` from `./site-layout-fixtures.mjs`. Replace only the news-index title condition with the code below. This requires the exact original title in the expected issue row and its canonical href in its visible h2; keep all issue-page, canonical, source, RSS, sitemap and digest assertions unchanged in this task.

```js
const indexMain = indexHtml.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] ?? '';
const issueRow = [...indexMain.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/g)].find(([row]) =>
  row.split('>')[0].includes(`data-issue-title="${escapeHtml(issue.title)}"`));
if (!issueRow?.[0].match(/<h2\b[^>]*>[\s\S]*?<\/h2>/)?.[0].includes(`href="${issue.permalink}"`)) {
  throw new Error('news index does not contain the expected issue title and linked entry');
}
```

- [ ] **Step 5: Verify green.** `pnpm build && node --test scripts/test-site-indexes.mjs && node --check scripts/verify-deployment.mjs`. Phase 3 tests the actual verifier with a local fetch fixture and unchanged production canonical expectations; do not point it at a localhost origin. Review the existing one-issue list in browser; its intro, row divider, dated summary and footer must look complete.
- [ ] **Step 6: Commit.**

```bash
git add app/routes/news.tsx app/content.ts app/styles/global.css scripts/verify-deployment.mjs scripts/test-site-indexes.mjs
git diff --cached --check && git commit -m "feat(news): compact dated issue entries without changing identity"
```

### Task 4: Render taxonomy inventories and keep results first

**Files:**
- Modify: `app/content.ts`, `app/routes/taxonomy-index.tsx:7-24`, `app/routes/taxonomy.tsx:22-46`, `app/styles/global.css`
- Test: `scripts/test-site-indexes.mjs`

**Interfaces:**
- Consumes: `uniqueTerms`, `chronologicalPosts(): Post[]`, `ListPage`, `ArchiveView({ posts }: { posts: Post[] }): JSX.Element`.
- Produces: `TaxonomyKind = "categories" | "tags" | "series"`, `taxonomyLabels: Record<TaxonomyKind, string>`, `termHref(kind: TaxonomyKind, term: string): string`. `西北行` remains the existing journey series; no new front matter or route.

- [ ] **Step 1: Append the failing contract.**

```js
test('taxonomy inventories count real posts and details limit switching', async () => {
  for (const kind of ['categories','tags','series']) {
    const html = mainHtml(await builtPage(`/${kind}/`));
    assert.match(html, /list-page__inner content-frame/);
    const terms = [...new Set(manifest.posts.flatMap((post) => post[kind]))].sort((a,b) => a.localeCompare(b, 'zh-CN'));
    const rows = [...html.matchAll(/<li\b[^>]*data-term-count="(\d+)"[^>]*>[\s\S]*?<\/li>/g)];
    assert.equal(rows.length, terms.length);
    for (const [i, term] of terms.entries()) {
      const href = `/${kind}/${encodeURIComponent(term)}/`;
      assert.ok(rows[i][0].includes(`href="${href}"`));
      assert.equal(Number(rows[i][1]), manifest.posts.filter((post) => post[kind].includes(term)).length);
      const detail = mainHtml(await builtPage(href));
      const nav = detail.match(/<nav\b[^>]*class="term-context"[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? '';
      assert.ok(nav.includes(`href="/${kind}/"`) && nav.includes('href="/posts/"'));
      assert.ok((nav.match(/<a\b/g) ?? []).length <= 4);
      assert.match(detail, /class="archive-years"/);
    }
    if (kind === 'series' && terms.length) assert.match(html, /继续阅读|开始阅读/);
  }
});
```

- [ ] **Step 2: Observe red.** `node --test --test-name-pattern='taxonomy inventories' scripts/test-site-indexes.mjs`; expect missing list frame or counts.
- [ ] **Step 3: Add the shared semantic helpers and render inventories.** In `app/content.ts` use the new `TaxonomyKind` alias as `uniqueTerms`'s parameter type. In `taxonomy-index.tsx` import `ListPage`, `chronologicalPosts`, `formatDate`, `taxonomyLabels`, `termHref`, `uniqueTerms`, and type `TaxonomyKind`; keep `useLocation`, `Link`, and meta. All descriptions are interface labels derived from the term, not fabricated editorial blurbs. Use an ordinary anchor for every freshest/first series entry, including the static journey; the first item for continuous reading is the oldest by publication date.

```ts
export type TaxonomyKind = "categories" | "tags" | "series";
export const taxonomyLabels: Record<TaxonomyKind, string> = { categories: "分类", tags: "标签", series: "系列" };
export function termHref(kind: TaxonomyKind, term: string): string {
  return `/${kind}/${encodeURIComponent(term)}/`;
}
```

```tsx
// Replace TaxonomyIndex's function body.
const kind = useLocation().pathname.split("/").filter(Boolean)[0] as TaxonomyKind;
const terms = uniqueTerms(kind);
const posts = chronologicalPosts();
return <ListPage title={taxonomyLabels[kind]} description="轻量索引，不打断按时间阅读。">
  {terms.length ? <ul className={`term-index-list term-index-list--${kind}`}>
    {terms.map((term) => {
      const matching = posts.filter((post) => post[kind].includes(term));
      const earliest = matching[matching.length - 1];
      return <li key={term} data-term-count={matching.length}>
        <h2 className="title-balance"><Link to={termHref(kind, term)}>{term}</Link></h2>
        <p className="term-index-list__count">{matching.length} 篇文章</p>
        {kind === "categories" && <p>浏览「{term}」分类下的公开文章。</p>}
        {kind === "series" && <><p>按发表顺序阅读「{term}」。</p>
          <p className="term-index-list__count">最近更新：<time className="meta-unit" dateTime={matching[0].date}>{formatDate(matching[0].date)}</time></p>
          <a href={earliest.permalink}>开始阅读</a></>}
      </li>;
    })}
  </ul> : <p className="empty-state">这里暂时没有公开内容。</p>}
</ListPage>;
```

- [ ] **Step 4: Replace the detail navigation.** In `taxonomy.tsx`, import `ListPage` and the semantic helpers; keep existing `kindFromPath`, meta and direct `useParams().term` (do not decode twice). Replace result/empty rendering with the following. `aria-current` is on the current term label, not on an inactive switch link. Unknown terms retain their existing empty message and gain index recovery links instead of changing status behavior.

```tsx
const i = terms.indexOf(term);
const neighbors = i < 0 ? [] : [terms[i - 1], terms[i + 1]].filter((item): item is string => Boolean(item));
return <ListPage title={term || taxonomyLabels[kind]} description="与这个词有关的公开文章。" landscape>
  <nav className="term-context" aria-label="索引上下文">
    <Link to="/posts/">全部文章</Link><Link to={`/${kind}/`}>返回{taxonomyLabels[kind]}索引</Link>
    {term && <span aria-current="page">{term}</span>}
    {neighbors.map((item) => <Link key={item} to={termHref(kind, item)}>{item}</Link>)}
  </nav>
  {posts.length ? <ArchiveView posts={posts} /> : <p className="empty-state">这个索引暂时没有公开文章。</p>}
</ListPage>;
```

- [ ] **Step 5: Style the term views.** Replace old `.term-index-page`, `.term-index-list*`, mobile duplicate rules, and `.empty-state`. Remove old `.archive-page` and `.page-intro--archive` rules once their DOM is gone, but retain `.archive-page__haze` now used by `ListPage`; leave `.page-intro` rules used by the About route until Phase 3. Small inventories use three even tracks on desktop and one below 768px; compact tags sort by `uniqueTerms`'s Chinese locale and auto-fit down to one track. No badges, panels, or shadows.

```css
.term-index-list { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 var(--space-3);
  list-style: none; margin: var(--space-2) 0 0; padding: 0; border-block-start: 1px solid var(--line); }
.term-index-list--tags { grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr)); gap: 0 var(--space-2); }
.term-index-list li { min-width: 0; padding-block: .75rem; border-block-end: 1px solid var(--line); overflow-wrap: anywhere; }
.term-index-list h2 { margin: 0; font: 630 var(--text-list)/var(--line-list) var(--sans); }
.term-index-list h2 a { text-decoration: none; }
.term-index-list p { margin: .25rem 0 0; font: var(--text-body)/var(--line-body) var(--serif); }
.term-index-list .term-index-list__count { font: 550 var(--text-meta)/var(--line-meta) var(--sans); color: var(--ink-soft); }
.term-context { display: flex; align-items: baseline; flex-wrap: wrap; gap: .3rem 1rem; margin-block-end: var(--space-2);
  font-size: var(--text-ui); overflow-wrap: anywhere; }
.term-context [aria-current] { font-weight: 620; text-decoration: underline; text-decoration-color: var(--coral); }
.term-context a:hover, .term-index-list a:hover { color: var(--coral-interactive); }
.term-index-list a:active, .term-context a:active { position: relative; top: 1px; }
.empty-state { margin: var(--space-2) 0; font: var(--text-body)/var(--line-body) var(--serif); color: var(--ink-soft); }
@media (width < 768px) { .term-index-list:not(.term-index-list--tags) { grid-template-columns: minmax(0, 1fr); } }
```

- [ ] **Step 6: Verify green.** `pnpm build && node --test scripts/test-site-indexes.mjs`. Verify every dynamic term in generated HTML and link resolver, including `/series/%E8%A5%BF%E5%8C%97%E8%A1%8C/`; current nav must not occupy an entire first fold on narrow displays.
- [ ] **Step 7: Commit.**

```bash
git add app/content.ts app/routes/taxonomy-index.tsx app/routes/taxonomy.tsx app/styles/global.css scripts/test-site-indexes.mjs
git diff --cached --check && git commit -m "feat(indexes): count taxonomy entries and put results first"
```

### Task 5: Gate browse output and review all responsive sizes

**Files:**
- Modify: `scripts/check-build.mjs`, `qa/{desktop,ultrawide,mobile}/{01-hero,02-home-writing,03-archive}.png`
- Create: `docs/superpowers/qa/2026-12-12-sitewide-layout-indexes.md`
- Test: `scripts/test-site-foundation.mjs`, `scripts/test-site-indexes.mjs`

**Interfaces:**
- Consumes: both green `node:test` files and the prerendered output.
- Produces: `pnpm build` / `pnpm check` running both suites and reproducible browse evidence for Phase 3.

- [ ] **Step 1: Wire the green suite.** Change the existing command in `scripts/check-build.mjs` to:

```js
execFileSync(process.execPath, ['--test', 'scripts/test-site-foundation.mjs', 'scripts/test-site-indexes.mjs'], { stdio: 'inherit' });
```

- [ ] **Step 2: Read back browse pages in a browser.** `pnpm dev`; navigate `/`, `/posts/`, `/news/`, `/categories/`, `/tags/`, `/series/`, and a published detail for each taxonomy (including the encoded 西北行 URL). Use 1440×1000, 1180×900, 1024×900, 901×900, 900×900, 768×900, 761×900, 760×900, 390×844, 360×800, 320×700. Add 767px for layout transition and 1920×1080 for screenshots. Record no horizontal scroll, visible focus, reduced-motion static ink, paper contrast, Chinese headings and metadata line breaks. Inspect title area, characters per line, orphan punctuation and stride from home to archive. Record at least 3 fully visible archive rows at 1440×1000; at 390×844 one whole row and a partial next; tag detail results begin above fold. Check both Hero-height bands and the featured strip entering the initial viewport at those two sizes. Run this probe on home and archive and use inspector to compare heading/list/section ratios (the home ratio is 1.20–1.30 mobile and 1.35–1.60 from 1180px; the 768–1179px grid interpolates):

```js
const size = (s) => parseFloat(getComputedStyle(document.querySelector(s)).fontSize);
const fullyVisible = [...document.querySelectorAll('.archive-entry')].filter((x) => x.getBoundingClientRect().bottom <= innerHeight).length;
console.table({ width: innerWidth, horizontalOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  fullyVisible, homeRatio: document.querySelector('.home-features') ? size('.home-features__primary h3') / size('.home-features__secondary h3') : null });
```

- [ ] **Step 3: Capture evidence.** Update the nine named screenshots at desktop 1440×1000, ultrawide 1920×1080, mobile 390×844. Save 01 at home top, 02 scrolled to `#writing`, 03 at archive top. Record results and changes in the Phase 2 QA note; do not modify locked references or publish any files.
- [ ] **Step 4: Verify and commit.** `pnpm install --frozen-lockfile && pnpm test && pnpm typecheck && pnpm build && pnpm check && git diff --check`. Expect foundation and browse contracts and all original gates green. Do not start Phase 3 until measurements are recorded.

```bash
git add scripts/check-build.mjs docs/superpowers/qa/2026-12-12-sitewide-layout-indexes.md qa/{desktop,ultrawide,mobile}/{01-hero,02-home-writing,03-archive}.png
git diff --cached --check && git commit -m "test(layout): gate browse pages and record responsive evidence"
```
