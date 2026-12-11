import { Link } from "react-router";
import { formatDate, newsIssues } from "~/content";
import type { Route } from "./+types/news";

export const meta: Route.MetaFunction = () => [
  { title: "新闻｜何以为本" },
  { name: "description", content: "何以为本每日新闻：只发布已打开原文核验的科技、财经、政策与机会信号。" },
  { tagName: "link", rel: "canonical", href: "https://heyiweiben.com/news/" },
];

export default function News() {
  const issues = newsIssues();
  return (
    <main className="news-page">
      <header className="page-intro page-intro--news">
        <p className="news-page__eyebrow">每日核验 · 原文可追溯</p>
        <h1>新闻</h1>
        <p>科技、财经、政策与挣钱机会。只收录已经打开原文核验的当日信号。</p>
      </header>
      {issues.length ? (
        <div className="news-list">
          {issues.map((issue) => (
            <article className="news-list__item" key={issue.date}>
              <time dateTime={issue.date}>{formatDate(issue.date)}</time>
              <div>
                <h2><Link to={issue.permalink}>{issue.title}</Link></h2>
                <p>{issue.summary}</p>
              </div>
              <Link className="news-list__read" to={issue.permalink} aria-label={`阅读${issue.title}`}>阅读全文</Link>
            </article>
          ))}
        </div>
      ) : <p className="empty-state">今天没有达到公开标准的新闻。</p>}
    </main>
  );
}
