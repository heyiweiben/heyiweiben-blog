# Sitewide Layout Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Establish the shared editorial scale, horizontal axes, accessible navigation, and responsive site frame without changing content or routes.

**Architecture:** Keep `root.tsx` responsible for the document and React Router outlets; put shared chrome in `SiteFrame.tsx`. Define the CSS contract in `global.css`, and prove the changes against prerendered HTML before checking viewport geometry and interaction in a browser. This phase ships independently; the list and reading plans replace their legacy page rules on top of it.

**Tech Stack:** TypeScript, React 19, React Router Framework Mode, Vite, CSS, Node `node:test`, pnpm 11.19.0.

## Global Constraints

- Source: `docs/superpowers/specs/2026-12-11-sitewide-layout-redesign-design.md` §§2–3, 8–12; follow `AGENTS.md`, `PRODUCT.md`, and `DESIGN.md` (the approved spec supersedes old layout values).
- 不修改现有 URL 和路由结构；不修改主导航名称；不改写文章、新闻和静态页正文；不改变 SEO 元数据和 canonical 规则。
- 不替换品牌名称、Logo、水墨图片和主色体系；不引入新的前端框架或设计系统依赖；不使用卡片堆叠、阴影盒子、AI 渐变或高强度动画。
- Node `>=20.9.0` and pnpm `>=11.19.0 <12` per `package.json`; use its pinned `pnpm@11.19.0` on a Node runtime supported by that pnpm release. Use Corepack shims if pnpm is not on PATH. No push, deployment, workflow, or publishing changes.
- Site frame `1280–1360px`, content grid `1216–1312px`, reading axis `42–44rem`; test 1440, 1180, 1024, 768, 390, 360, 320 and both sides of 900/760. Never mask overflow on `html` or `body`.

---

## File structure and setup

- `app/styles/global.css`: semantic tokens, frame utilities, bounded decoration, chrome and responsive rules. Phase 2 owns home/list rules; Phase 3 owns reading/static/error rules.
- `app/components/SiteFrame.tsx` (new): shared frame, header, index, footer. `app/root.tsx`: render frame around the outlet; Phase 3 puts the runtime boundary in the same frame.
- `app/routes/{home,archive,news,taxonomy-index,taxonomy,article,news-issue,about,not-found}.tsx`: annotate all route mains (including empty/not-found branches) for the actual skip target. `app/routes.ts` and route metadata stay unchanged.
- `scripts/site-layout-fixtures.mjs`, `scripts/test-site-foundation.mjs` (new): file-backed assertions against the real static output, not React source snapshots. `scripts/check-build.mjs`: register the suite after it is green; do not remove existing checks.
- `docs/superpowers/qa/2026-12-12-sitewide-layout-foundation.md` (new at execution): viewport measurements, screenshots reviewed and recorded outcomes, not generated HTML. Do not change `references/locked/v1/`.

Execution baseline: the approved spec is commit `cec69ad`. If executing in isolation, create the worktree with `superpowers:using-git-worktrees` first. Apply the plans in phase order: foundation → home/indexes → reading/integration.

## Spec coverage across the three plans

| Spec | Implementation and acceptance owner |
| --- | --- |
| §§2–3, 8–10: invariants, axes, type, chrome and interaction | Foundation Tasks 1–3 establish tokens, normal-flow header, index, focus and footer; later phases migrate page-local rules. |
| §§4–5: home and browse | Home/Indexes Tasks 1–4 implement Hero, explicit features, archive, news and taxonomy; Task 5 verifies folds, lists and viewport transitions. |
| §§6–7: reading, error and journey | Reading/Integration Tasks 1–6 cover co-axial reading and exits, news lead and sources, TOC, About, static/runtime recovery and existing journey links. |
| §§11–12: phase gates and release read-back | Each phase ends with static contracts and desktop/tablet/mobile/narrow evidence; Reading/Integration Task 7 guards invariants and records SHA/digest verification for an authorized release. |

Typography interpretation for QA: the four-level limit applies to competing editorial sizes in a composition; navigation and small supporting metadata do not count as additional headline levels. Homepage featured type has a responsive derivative of `--text-feature` because the suggested global size bands cannot also meet the mobile lead-to-list ratio. The implementation review should confirm hierarchy visually, not rely only on the computed ratio.

- [ ] Confirm baseline with `git status --short --branch && git remote -v && git fetch origin --prune && git status --short --branch`; preserve the approved spec commit. With pnpm available, run `pnpm install --frozen-lockfile && pnpm test && pnpm typecheck && pnpm build && pnpm check`. If using Corepack without shims, use `corepack pnpm` in place of `pnpm` throughout. Resolve baseline failures before adding a red test.

### Task 1: Define the editorial scale and frame primitives

**Files:**
- Modify: `app/styles/global.css:1-47`
- Create: `scripts/site-layout-fixtures.mjs`
- Test: `scripts/test-site-foundation.mjs` (new)

**Interfaces:**
- Consumes: existing color/font variables.
- Produces: `--frame-site`, `--frame-content`, `--frame-reading`, `--gutter`, `--header-height`, `--text-*`, `.site-frame`, `.content-frame`, `.reading-axis`, `.title-balance`, `.meta-unit`, `builtPage(url?: string): Promise<string>`, `mainHtml(html: string): string`, and `escapeHtml(value: unknown): string`. Use canonical, encoded, slash-terminated paths; the default is `/`, and `/404.html` also works.

- [ ] **Step 1: Write the static failing contract.** Create the fixture and suite below. Limit markup assertions to body/main markup to avoid passing on inline styles or hydration payloads.

```js
// scripts/site-layout-fixtures.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export function builtPage(url = '/') {
  const relative = url.slice(1);
  return readFile(path.join('build/client', relative.endsWith('.html') ? relative : `${relative}index.html`), 'utf8');
}
export function mainHtml(html) {
  const matches = [...html.matchAll(/<main\b[^>]*>[\s\S]*?<\/main>/g)];
  assert.equal(matches.length, 1, 'one static main landmark');
  return matches[0][0];
}
export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;',
})[char]);
```

```js
// scripts/test-site-foundation.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { builtPage, mainHtml } from './site-layout-fixtures.mjs';

test('semantic scale and axes are emitted', async () => {
  const css = (await builtPage()).match(/<style>([\s\S]*?)<\/style>/)[1];
  for (const role of ['meta','ui','body','lead','list','section','feature','page','display']) {
    assert.match(css, new RegExp(`--text-${role}:\\s*clamp\\(`));
  }
  for (const token of ['--frame-site: 84rem', '--frame-content: 80rem', '--frame-reading: 43rem']) {
    assert.ok(css.includes(token), token);
  }
  assert.match(css, /\.reading-axis\s*\{/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});
```

- [ ] **Step 2: Observe red.** `node --test scripts/test-site-foundation.mjs` against setup's build must fail on `--text-meta`, not on a missing artifact.
- [ ] **Step 3: Add primitives.** Insert these declarations in the existing `:root`, retaining the brand colors and local font stacks. Add the utilities after the base rules. `.site-frame` and `.content-frame` are sibling sizing options, not nested gutter utilities. Keep `--page-gutter` temporarily for components not yet migrated.

```css
/* In :root */
--frame-site: 84rem;
--frame-content: 80rem;
--frame-reading: 43rem;
--gutter: clamp(1.25rem, .98rem + 1.35vw, 2.5rem);
--header-height: clamp(3.5rem, 3.1rem + 1.3vw, 4.5rem);
--space-1: .5rem;
--space-2: 1rem;
--space-3: 1.5rem;
--space-4: clamp(2rem, 1.65rem + 1.6vw, 3rem);
--space-5: clamp(3rem, 2.25rem + 3vw, 5rem);
--text-meta: clamp(.8rem, .79rem + .04vw, .84rem);
--text-ui: clamp(.92rem, .89rem + .12vw, 1rem);
--text-body: clamp(1.08rem, 1.052rem + .14vw, 1.15rem);
--text-lead: clamp(1.19rem, 1.15rem + .2vw, 1.32rem);
--text-list: clamp(1.39rem, 1.28rem + .31vw, 1.60rem);
--text-section: clamp(1.78rem, 1.62rem + .57vw, 2.14rem);
--text-feature: clamp(2.3rem, 2.13rem + .41vw, 2.5rem);
--text-page: clamp(3rem, 2.32rem + 1.9vw, 4rem);
--text-display: clamp(4rem, 2.6rem + 4vw, 6rem);
--line-meta: 1.5;
--line-ui: 1.5;
--line-body: 1.95;
--line-lead: 1.8;
--line-list: 1.38;
--line-section: 1.3;
--line-feature: 1.18;
--line-page: 1.12;
--line-display: 1.02;
--coral-interactive: var(--focus);
```

```css
.site-frame, .content-frame, .reading-axis { margin-inline: auto; }
.site-frame { width: min(var(--frame-site), calc(100% - 2 * var(--gutter))); }
.content-frame { width: min(var(--frame-content), calc(100% - 2 * var(--gutter))); }
.reading-axis { width: min(var(--frame-reading), calc(100% - 2 * var(--gutter))); }
.title-balance { text-wrap: balance; overflow-wrap: anywhere; line-break: strict; }
.meta-unit { white-space: nowrap; }
@media (width < 768px) {
  :root { --gutter: clamp(1.25rem, 5.6vw, 1.5rem); }
}
```

- [ ] **Step 4: Observe green and commit.** `pnpm build && node --test scripts/test-site-foundation.mjs && git diff --check`. Expect the scale test to pass; the static build/link check must also pass.

```bash
git add app/styles/global.css scripts/site-layout-fixtures.mjs scripts/test-site-foundation.mjs
git commit -m "feat(layout): define editorial scales and frame axes"
```

### Task 2: Put the header in flow and replace the index overlay

**Files:**
- Create: `app/components/SiteFrame.tsx`
- Modify: `app/root.tsx:46-166`, `app/styles/global.css`
- Modify: `app/routes/home.tsx`, `app/routes/archive.tsx`, `app/routes/news.tsx`, `app/routes/taxonomy-index.tsx`, `app/routes/taxonomy.tsx`, `app/routes/article.tsx`, `app/routes/news-issue.tsx`, `app/routes/about.tsx`, `app/routes/not-found.tsx`
- Test: `scripts/test-site-foundation.mjs`

**Interfaces:**
- Consumes: `.site-frame`, `--header-height`, `--text-ui`, `--text-meta`, `builtPage(url?: string): Promise<string>`.
- Produces: `SiteFrame({ children }: { children: ReactNode }): JSX.Element`, private `SiteHeader`/`IndexPanel`, `#site-index`, and `<main id="main-content" tabIndex={-1}>`. The existing footer moves into `SiteFrame` here; Task 3 groups it.

- [ ] **Step 1: Append the failing test.**

```js
test('index and skip targets are rendered and drawer starts closed', async () => {
  for (const url of ['/', '/posts/', '/news/', '/categories/', '/tags/', '/series/', '/about/', '/404.html', '/posts/second-poem/', '/news/2026-12-11/']) {
    const html = await builtPage(url);
    assert.match(html, /<a[^>]*class="skip-link"[^>]*href="#main-content"/);
    assert.match(mainHtml(html), /^<main\b[^>]*\bid="main-content"/);
    assert.match(html, /aria-controls="site-index"/);
    const drawer = html.match(/<dialog\b[^>]*\bid="site-index"[^>]*>[\s\S]*?<\/dialog>/)?.[0];
    assert.ok(drawer, `native drawer missing from ${url}`);
    assert.doesNotMatch(drawer.split('>')[0], /\sopen(?:[\s=]|$)/);
    for (const href of ['/posts/', '/news/', '/journeys/xibei-73-days/', '/about/', '/categories/', '/tags/', '/series/']) {
      assert.ok(drawer.includes(`href="${href}"`), href);
    }
  }
  const archive = await builtPage('/posts/');
  assert.match(archive.match(/<dialog[\s\S]*?<\/dialog>/)[0], /aria-current="page"[^>]*href="\/posts\/"|href="\/posts\/"[^>]*aria-current="page"/);
});
```

- [ ] **Step 2: Observe red.** `node --test --test-name-pattern='index and skip' scripts/test-site-foundation.mjs`; expect missing skip link.
- [ ] **Step 3: Move chrome into a new file and implement the dialog.** Move the current `SiteFooter` verbatim into the same file for this task. Replace the old index effects and `SiteHeader` with the following; remove their old definitions and unused React/Router imports from `root.tsx`. In `App` return `<SiteFrame><Outlet /></SiteFrame>`; leave `Layout`, `links`, `handle`, metadata and the root error path unchanged until Phase 3. Apply the two main attributes shown below to every `<main>` branch in the nine route files, not to a wrapper `div`.

```tsx
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router";

const primary = [
  ["/posts/", "文章", "全部写作"], ["/news/", "新闻", "每日观察"],
  ["/journeys/xibei-73-days/", "旅程", "西北行 · 73天"], ["/about/", "关于", "为什么写"],
  ["mailto:heyiweiben@gmail.com", "联系", "来一封信"],
] as const;
const secondary = [["/categories/", "分类"], ["/tags/", "标签"], ["/series/", "系列"]] as const;

function IndexPanel() {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const overflow = useRef<string | null>(null);
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const restoreScroll = () => {
    if (overflow.current === null) return;
    document.body.style.overflow = overflow.current;
    overflow.current = null;
  };
  useEffect(() => { dialog.current?.close(); }, [pathname]);
  useEffect(() => () => {
    if (overflow.current !== null) document.body.style.overflow = overflow.current;
    overflow.current = null;
  }, []);
  const current = (href: string) => {
    if (!href.startsWith("/")) return undefined;
    const here = pathname.replace(/\/$/, "") + "/";
    return here === href ? "page" : here.startsWith(href) ? "location" : undefined;
  };
  return <>
    <button ref={trigger} className="index-trigger" type="button" aria-controls="site-index" aria-expanded={open}
      onClick={() => {
        if (!dialog.current || dialog.current.open) return;
        const previousOverflow = document.body.style.overflow;
        dialog.current.showModal();
        overflow.current = previousOverflow;
        document.body.style.overflow = "hidden";
        setOpen(true);
        closeButton.current?.focus();
      }}>索引<span className="index-trigger__mark" aria-hidden="true" /></button>
    <dialog ref={dialog} id="site-index" className="index-panel" aria-label="站点索引"
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      onClose={() => { restoreScroll(); setOpen(false); trigger.current?.focus(); }}>
      <div className="index-panel__body" onClick={(event) => { if (event.target instanceof Element && event.target.closest("a[href]")) dialog.current?.close(); }}>
        <button ref={closeButton} className="index-trigger" type="button" onClick={() => dialog.current?.close()}>收起</button>
        <nav aria-label="站点索引">
          <p className="index-panel__caption">何以为本 · 索引</p>
          {primary.map(([href, label, note]) => href.startsWith("/journeys/") || href.startsWith("mailto:")
            ? <a key={href} href={href} aria-current={current(href)} className="index-panel__link"><span>{label}</span><span>{note}</span></a>
            : <Link key={href} to={href} aria-current={current(href)} className="index-panel__link"><span>{label}</span><span>{note}</span></Link>)}
          <nav className="index-panel__secondary" aria-label="文章索引">
            {secondary.map(([href, label]) => <Link key={href} to={href} aria-current={current(href)}>{label}</Link>)}
          </nav>
        </nav>
      </div>
    </dialog>
  </>;
}

function SiteHeader() {
  return <header className="site-header site-frame">
    <a className="skip-link" href="#main-content">跳至正文</a>
    <Link to="/" className="wordmark" aria-label="何以为本首页">何以为本</Link>
    <IndexPanel />
  </header>;
}

export function SiteFrame({ children }: { children: ReactNode }) {
  return <div className="site-shell"><SiteHeader /><div className="site-content">{children}<SiteFooter /></div></div>;
}
```

```tsx
// Example in archive.tsx; retain each route's own class and children.
<main className="archive-page" id="main-content" tabIndex={-1}>
```

- [ ] **Step 4: Style the frame and move legacy offsets into the transition.** Replace old `.site-header`, `.index-panel*`, mobile overrides for that chrome, and `.site-shell` overflow behavior with the rules below. Retain the index's two-line mark pseudo-elements; delete the expanded transform rules because the close control is now inside the dialog. Keep the existing focus ring and paper body treatment. Remove `body`'s `min-width: 320px`; clip only oversized decorative wrappers/pages where the decoration is anchored, not the document. Give `.archive-page`, `.article-page`, `.about-page` `overflow-x: clip` (no vertical scroll container); the Hero already clips itself. Append the exact transition overrides after the old layout rules; Phase 2 and 3 delete their respective overrides as each route adopts the frame.

```css
.site-shell { min-height: 100svh; position: relative; }
.site-header { height: var(--header-height); position: relative; z-index: 2; display: flex;
  align-items: center; justify-content: space-between; gap: .75rem; }
.wordmark { font-size: var(--text-ui); font-weight: 620; text-decoration: none; white-space: nowrap; }
.index-trigger { position: relative; display: inline-flex; align-items: center; gap: .6rem; font-size: var(--text-ui);
  line-height: var(--line-ui); font-weight: 580; min-height: 44px; padding: .25rem; border: 0; background: transparent; cursor: pointer; }
.skip-link { position: absolute; z-index: 3; inset-block-start: .4rem; inset-inline-start: .4rem;
  padding: .65rem; color: var(--ink); background: var(--paper); font-size: var(--text-ui); }
.skip-link:not(:focus) { clip-path: inset(50%); width: 1px; height: 1px; padding: 0; overflow: hidden; }
.index-panel:not([open]) { display: none; }
.index-panel { position: fixed; inset: 0 0 0 auto; margin: 0; border: 0; padding: 0;
  width: min(36rem, 100%); max-width: 100%; height: 100%; max-height: 100%; overflow: auto;
  overscroll-behavior: contain; color: var(--ink); background: var(--paper); }
.index-panel::backdrop { background: rgb(23 61 58 / .22); }
.index-panel__body { padding: var(--space-2) var(--gutter) var(--space-4); overflow-wrap: anywhere; }
.index-panel__caption { font-size: var(--text-meta); letter-spacing: .07em; color: var(--ink-soft); }
.index-panel__link { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, auto);
  gap: .75rem; align-items: center; min-height: 44px; padding: .55rem 0;
  border-block-start: 1px solid var(--line); text-decoration: none; font-size: var(--text-ui); }
.index-panel__link span:last-child { font-size: var(--text-meta); color: var(--ink-soft); }
.index-panel__secondary { display: flex; flex-wrap: wrap; gap: 1rem; border-block-start: 1px solid var(--line); }
.index-panel__secondary a { display: inline-flex; align-items: center; min-height: 44px; font-size: var(--text-ui); }
.index-panel a:is(:hover,[aria-current]) { color: var(--coral-interactive); }
.index-panel a[aria-current] { text-decoration: underline; text-decoration-thickness: 2px; }
.archive-page, .news-page { padding-top: max(0px, calc(clamp(9rem, 12vw, 11rem) - var(--header-height))); }
.term-index-page { padding-top: max(0px, calc(clamp(12rem, 20vw, 16rem) - var(--header-height))); }
.article-hero { padding-top: max(0px, calc(clamp(8.75rem, 10vw, 10rem) - var(--header-height))); }
.about-page { padding-top: max(0px, calc(clamp(10rem, 13vw, 12rem) - var(--header-height))); }
.error-page { padding-top: max(0px, calc(clamp(13rem, 24vw, 18rem) - var(--header-height))); }
.hero { min-height: calc(max(45rem, 100svh) - var(--header-height)); }
@media (width <= 760px) {
  .archive-page, .news-page { padding-top: calc(10rem - var(--header-height)); }
  .term-index-page { padding-top: calc(11rem - var(--header-height)); }
  .article-hero { padding-top: calc(7rem - var(--header-height)); }
  .about-page { padding-top: calc(9.5rem - var(--header-height)); }
  .hero { min-height: calc(max(50rem, 100svh) - var(--header-height)); }
  .hero__copy { padding-top: calc(12.5rem - var(--header-height)); }
}
```

- [ ] **Step 5: Observe green.** `pnpm build && node --test scripts/test-site-foundation.mjs`. In `pnpm dev` at `http://127.0.0.1:1313/posts/`, Tab to the skip link first, press Enter and assert `document.activeElement.id === 'main-content'`; Tab after reopening focus traversal. Open via keyboard, verify focus enters and stays inside the modal while tabbing in both directions, Escape closes, and focus and body scrolling return. Reopen and test backdrop on desktop, close button on mobile, current state in a taxonomy detail, and route navigation while open. At 320px verify closed and open `document.documentElement.scrollWidth === document.documentElement.clientWidth`.
- [ ] **Step 6: Commit chrome.**

```bash
git add app/root.tsx app/components/SiteFrame.tsx app/styles/global.css app/routes/{home,archive,news,taxonomy-index,taxonomy,article,news-issue,about,not-found}.tsx scripts/test-site-foundation.mjs
git diff --cached --check && git commit -m "feat(layout): share an accessible header and site index"
```

### Task 3: Group the footer and gate the phase

**Files:**
- Modify: `app/components/SiteFrame.tsx`, `app/styles/global.css`, `scripts/check-build.mjs`
- Test: `scripts/test-site-foundation.mjs`
- Create: `docs/superpowers/qa/2026-12-12-sitewide-layout-foundation.md`

**Interfaces:**
- Consumes: `SiteFrame({ children }: { children: ReactNode }): JSX.Element` and `.content-frame`.
- Produces: `.site-footer > .site-footer__inner.content-frame` with `.site-footer__identity` and `.site-footer__links`; Phase 2 aligns list headers and dividers with these inner edges.

- [ ] **Step 1: Append the failing test.**

```js
test('shared footer groups identity and recovery navigation after main', async () => {
  const html = await builtPage('/posts/');
  const footer = html.match(/<footer\b[^>]*class="site-footer"[^>]*>[\s\S]*?<\/footer>/)?.[0];
  assert.ok(footer && html.indexOf(footer) > html.indexOf(mainHtml(html)), 'footer must follow main');
  for (const part of ['site-footer__inner content-frame', 'site-footer__identity', 'site-footer__links', '何以为本 Lab', 'mailto:heyiweiben@gmail.com', '/posts/', '/news/', '/journeys/xibei-73-days/']) {
    assert.ok(footer.includes(part), part);
  }
});
```

- [ ] **Step 2: Observe red.** `node --test --test-name-pattern='shared footer' scripts/test-site-foundation.mjs`; expect missing footer inner frame.
- [ ] **Step 3: Replace the moved `SiteFooter` and its CSS.** Preserve full email, year and journey label, with soft wrapping. Use two columns only above 1100px, split the two groups into rows through tablet widths, and space the brand, links, email and copyright distinctly on mobile. Remove the old footer rule from the `760px` block.

```tsx
function SiteFooter() {
  return <footer className="site-footer"><div className="site-footer__inner content-frame">
    <div className="site-footer__identity">
      <p className="site-footer__brand">何以为本 Lab</p>
      <p className="site-footer__copyright">© {new Date().getFullYear()} 何以为本</p>
    </div>
    <div className="site-footer__links">
      <nav aria-label="页脚导航"><Link to="/posts/">文章</Link><Link to="/news/">每日新闻</Link>
        <a href="/journeys/xibei-73-days/">向西北去，万里共秋光 · 73天路书</a></nav>
      <a href="mailto:heyiweiben@gmail.com">heyiweiben@gmail.com</a>
    </div>
  </div></footer>;
}
```

```css
.site-footer { border-block-start: 1px solid var(--line); background: var(--paper); }
.site-footer__inner { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: var(--space-2);
  padding-block: var(--space-3); font-size: var(--text-meta); line-height: var(--line-meta); color: var(--ink-soft); }
.site-footer__identity, .site-footer__links { display: flex; flex-wrap: wrap; align-items: baseline; gap: .35rem var(--space-2); }
.site-footer__links { justify-content: flex-end; }
.site-footer__links nav { display: flex; flex-wrap: wrap; gap: .35rem var(--space-2); }
.site-footer p { margin: 0; }
.site-footer a { overflow-wrap: anywhere; }
.site-footer a:hover { color: var(--coral-interactive); }
@media (width <= 1100px) {
  .site-footer__inner { grid-template-columns: minmax(0, 1fr); }
  .site-footer__links { justify-content: flex-start; }
}
@media (width <= 760px) {
  .site-footer__identity, .site-footer__links { display: contents; }
  .site-footer__brand { grid-row: 1; }
  .site-footer__links nav { grid-row: 2; }
  .site-footer__links > a { grid-row: 3; }
  .site-footer__copyright { grid-row: 4; }
}
```

- [ ] **Step 4: Observe green and wire the build gate.** Run `pnpm build && node --test scripts/test-site-foundation.mjs`. On success, add `import { execFileSync } from 'node:child_process';` to `scripts/check-build.mjs` and insert this before its final success message:

```js
execFileSync(process.execPath, ['--test', 'scripts/test-site-foundation.mjs'], { stdio: 'inherit' });
```

- [ ] **Step 5: Review desktop, tablet, mobile and narrow.** Run `pnpm dev`; inspect `/`, `/posts/`, `/news/`, `/about/`, `/posts/second-poem/` at 1440×1000, 1180×900, 1100×900, 1024×900, 901×900, 900×900, 768×900, 761×900, 760×900, 390×844, 360×800, 320×700. Record viewport, drawer/keyboard/reduced-motion results and any legacy page typography differences carried into Phase 2/3 in the foundation QA note. Desktop header stays one line; 760–1100px footer uses two groups without collisions; mobile email wraps within gutter. With reduced motion enabled verify the static Hero compositing and absence of scroll-driven motion. Use the console probe on each route and size; inspect clipped art separately from actual text clipping:

```js
console.table({ viewport: innerWidth, document: document.documentElement.scrollWidth,
  client: document.documentElement.clientWidth, header: document.querySelector('.site-header').getBoundingClientRect().height });
console.assert(document.documentElement.scrollWidth === document.documentElement.clientWidth);
```

- [ ] **Step 6: Verify and commit the phase.** `pnpm install --frozen-lockfile && pnpm test && pnpm typecheck && pnpm build && pnpm check && git diff --check`. Expect all green including the new static contracts and existing content/link checks. Commit only after all phase evidence is captured. No deploy.

```bash
git add app/components/SiteFrame.tsx app/styles/global.css scripts/test-site-foundation.mjs scripts/check-build.mjs docs/superpowers/qa/2026-12-12-sitewide-layout-foundation.md
git diff --cached --check && git commit -m "feat(layout): group footer and enforce foundation contracts"
```
