import { Link } from "react-router";
import { formatDate, newsIssues } from "~/content";
import type { Route } from "./+types/news";

export const meta: Route.MetaFunction = () => [
  { title: "新闻｜何以为本" },
  { name: "description", content: "何以为本每日新闻：整理科技、财经、政策与产业变化，并提供清楚、可追溯的判断。" },
  { tagName: "link", rel: "canonical", href: "https://heyiweiben.com/news/" },
];

export default function News() {
  const issues = newsIssues();
  return (
    <main className="news-page">
      <header className="page-intro page-intro--news">
        <p className="news-page__eyebrow">每日更新 · 来源可追溯</p>
        <h1>新闻</h1>
        <p>每天选几条值得关注的消息，聊聊它们可能带来的变化。</p>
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
