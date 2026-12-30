import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { termHref, uniqueTerms } from "~/content";

const primary = [
  ["/posts/", "文章", "全部写作"], ["/news/", "新闻", "每日观察"],
  ["/journeys/xibei-73-days/", "旅程", "西北行 · 73天"], ["/about/", "关于", "为什么写"],
  ["mailto:heyiweiben@gmail.com", "联系", "来一封信"],
] as const;
const secondary = [["/categories/", "分类"], ["/tags/", "标签"], ["/series/", "系列"]] as const;
const journeySeries = uniqueTerms("series").includes("西北行") ? termHref("series", "西北行") : undefined;

function IndexPanel() {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const here = pathname.replace(/\/$/, "") + "/";
  const current = (href: string) => here === href ? "page" : here.startsWith(href) ? "location" : undefined;
  useEffect(() => { dialog.current?.close(); }, [pathname]);

  return <>
    <button ref={trigger} className="index-trigger" type="button" aria-controls="site-index" aria-expanded={open}
      onClick={() => { dialog.current?.showModal(); setOpen(true); close.current?.focus(); }}>
      索引<span className="index-trigger__mark" aria-hidden="true" />
    </button>
    <dialog ref={dialog} className="index-panel" id="site-index" aria-label="站点索引"
      onClose={() => { setOpen(false); trigger.current?.focus({ preventScroll: true }); }}
      onClick={(event) => {
        if (event.target === event.currentTarget || (event.target instanceof Element && event.target.closest("a[href]"))) {
          event.currentTarget.close();
        }
      }}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const links = event.currentTarget.querySelectorAll<HTMLAnchorElement>("a[href]");
        const last = links[links.length - 1];
        if (event.shiftKey && document.activeElement === close.current) { event.preventDefault(); last?.focus(); }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); close.current?.focus(); }
      }}>
      <div className="index-panel__body">
        <button ref={close} className="index-trigger" type="button" onClick={() => dialog.current?.close()}>收起</button>
        <p className="index-panel__caption">何以为本 · 索引</p>
        <nav aria-label="站点索引">
          {primary.map(([href, label, note]) => href.startsWith("/journeys/") || href.startsWith("mailto:")
            ? <a key={href} href={href} aria-current={current(href)} className="index-panel__link"><span>{label}</span><span>{note}</span></a>
            : <Link key={href} to={href} aria-current={current(href)} className="index-panel__link"><span>{label}</span><span>{note}</span></Link>)}
        </nav>
        {journeySeries && <p className="index-panel__journey-context">
          <Link to={journeySeries} aria-current={current(journeySeries)}>旅程 · 西北行系列</Link>
        </p>}
        <nav className="index-panel__secondary" aria-label="文章索引">
          {secondary.map(([href, label]) => <Link key={href} to={href} aria-current={current(href)}>{label}</Link>)}
        </nav>
      </div>
    </dialog>
  </>;
}

export function SiteFrame({ children }: { children: ReactNode }) {
  const isHome = useLocation().pathname === "/";
  return <div className="site-shell">
    <header className="site-header site-frame">
      <a className="skip-link" href="#main-content">跳至正文</a>
      <Link to="/" className="wordmark" aria-label="何以为本首页">何以为本</Link>
      <IndexPanel />
    </header>
    {children}
    <footer className="site-footer"><div className="site-footer__inner content-frame">
      <div className="site-footer__identity">
        <p className="site-footer__brand">何以为本 Lab</p>
        <p className="site-footer__copyright">© {new Date().getFullYear()} 何以为本</p>
      </div>
      <div className="site-footer__links">
        <nav aria-label="页脚导航"><Link to="/posts/">文章</Link><Link to="/news/">每日新闻</Link>
          {!isHome && <a href="/journeys/xibei-73-days/">向西北去，万里共秋光 · 73天路书</a>}</nav>
        <p className="site-footer__contact">
          <a href="https://github.com/heyiweiben/" target="_blank" rel="me noopener">GitHub</a>
          <a href="mailto:heyiweiben@gmail.com">heyiweiben@gmail.com</a>
        </p>
      </div>
    </div></footer>
  </div>;
}