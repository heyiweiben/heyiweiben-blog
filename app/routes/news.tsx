import { Link } from "react-router";
import { ListPage } from "~/components/ListPage";
import { formatDate, newsDisplayTitle, newsIssues } from "~/content";
import type { Route } from "./+types/news";

export const meta: Route.MetaFunction = () => [
  { title: "新闻｜何以为本" },
  { name: "description", content: "何以为本每日新闻：整理科技、财经、政策与产业变化，并提供清楚、可追溯的判断。" },
  { tagName: "link", rel: "canonical", href: "https://heyiweiben.com/news/" },
];

export default function News() {
  const issues = newsIssues();
  return (
    <ListPage title="新闻" eyebrow="每日更新 · 来源可追溯" description="每天选几条值得关注的消息，聊聊它们可能带来的变化。">
      {issues.length ? (
        <div className="news-list">
          {issues.map((issue) => (
            <article className="news-list__item" key={issue.date} data-issue-title={issue.title}>
              <div className="news-list__meta">
                <time className="meta-unit" dateTime={issue.date}>{formatDate(issue.date)}</time>
                <span className="meta-unit">{issue.sources.length} {issue.legacySections ? "个原始来源" : "个来源"}</span>
              </div>
              <div>
                <h2 className="title-balance"><Link to={issue.permalink}>{newsDisplayTitle(issue)}</Link></h2>
                <p>{issue.summary}</p>
              </div>
            </article>
          ))}
        </div>
      ) : <p className="empty-state">今天没有达到公开标准的新闻。</p>}
    </ListPage>
  );
}
