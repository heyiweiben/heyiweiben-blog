import { useEffect, useMemo, useState, type MouseEvent } from "react";
import type { Post } from "~/types";

const noHeadings: Post["headings"] = [];

export function ArticleToc({ headings = noHeadings, sectionsOnly = false }: {
  headings?: Post["headings"]; sectionsOnly?: boolean;
}) {
  const entries = useMemo(() => sectionsOnly ? headings.filter(({ depth }) => depth === 2) : headings, [headings, sectionsOnly]);
  const [activeId, setActiveId] = useState("");
  useEffect(() => {
    if (!entries.length) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = window.innerHeight * .28;
      let current = "";
      for (const { id } of entries) {
        const element = document.getElementById(id);
        if (!element) continue;
        if (element.getBoundingClientRect().top > line) break;
        current = element.id;
      }
      setActiveId(current);
    };
    const queue = () => { if (!frame) frame = window.requestAnimationFrame(measure); };
    const events = ["scroll", "resize", "hashchange", "pageshow"];
    queue();
    for (const event of events) window.addEventListener(event, queue, { passive: true });
    return () => {
      for (const event of events) window.removeEventListener(event, queue);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [entries]);

  if (!entries.length) return null;

  function closeAfterJump(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const details = event.currentTarget.closest("details");
    if (!details) return;
    window.requestAnimationFrame(() => {
      details.open = false;
      const destination = document.getElementById(id);
      if (!destination) return;
      destination.tabIndex = -1;
      destination.focus({ preventScroll: true });
      // Native hash navigation preserves history; realign after collapsing the list.
      destination.scrollIntoView({ behavior: "instant", block: "start" });
    });
  }

  const links = () => entries.map(({ id, text, depth }) => (
    <li className={`article-toc__item article-toc__item--level-${depth}`} key={id}>
      <a href={`#${encodeURIComponent(id)}`} aria-current={activeId === id ? "location" : undefined}
        onClick={(event) => closeAfterJump(event, id)}>{text}</a>
    </li>
  ));
  return <>
    <nav className="article-toc" aria-label="本文目录"><p className="article-toc__label">目录</p><ol>{links()}</ol></nav>
    <details className="article-toc-mobile"><summary>本文目录</summary><nav aria-label="本文目录"><ol>{links()}</ol></nav></details>
  </>;
}
