import { Link, useParams } from "react-router";
import { ArticleToc } from "~/components/ArticleToc";
import { RecoveryPage } from "~/components/RecoveryPage";
import { findNewsIssue, formatDate, newsDisplayTitle } from "~/content";
import type { Route } from "./+types/news-issue";

export const meta: Route.MetaFunction = ({ params }) => {
  const issue = findNewsIssue(params.date ?? "");
  if (!issue) return [{ title: "新闻未找到｜何以为本" }];
  const url = `https://heyiweiben.com${issue.permalink}`;
  return [
    { title: `${issue.title}｜何以为本` },
    { name: "description", content: issue.summary },
    { property: "og:title", content: issue.title },
    { property: "og:description", content: issue.summary },
    { property: "og:type", content: "article" },
    { property: "og:url", content: url },
    { property: "og:image", content: "https://heyiweiben.com/images/share/heyiweiben-default.png" },
    { property: "article:published_time", content: issue.date },
    { tagName: "link", rel: "canonical", href: url },
  ];
};

export default function NewsIssue() {
  const issue = findNewsIssue(useParams().date ?? "");
  if (!issue) {
    return <RecoveryPage title="这期新闻没有公开。" news />;
  }
  return (
    <main className={issue.legacySections ? "article-page news-issue" : "article-page news-issue news-direct"} id="main-content" tabIndex={-1}>
      <header className="news-masthead" data-issue-title={issue.title}>
        <div className="reading-axis">
          <p className="article-hero__meta">
            <time className="meta-unit" dateTime={issue.date}>{formatDate(issue.date)}</time>
            <span className="meta-unit">{issue.sources.length} {issue.legacySections ? "个原始来源" : "个来源"}</span>
          </p>
          <h1 className="title-balance">{newsDisplayTitle(issue)}</h1>
          {issue.legacySections && <p className="news-masthead__summary">{issue.summary}</p>}
        </div>
      </header>
      <div className="reading-grid reading-axis">
        {issue.legacySections && <ArticleToc key={issue.date} headings={issue.headings} sectionsOnly />}
        <article className="prose news-prose reading-content" dangerouslySetInnerHTML={{ __html: issue.bodyHtml }} />
      </div>
      <aside className="news-sources reading-axis" aria-labelledby="news-sources-title">
        <h2 id="news-sources-title">本期来源</h2>
        <ol>
          {issue.sources.map((source) => (
            <li key={source.url}><a href={source.url} rel="noreferrer">{source.title}</a><span>{source.publisher}</span></li>
          ))}
        </ol>
      </aside>
      <nav className="article-close reading-axis" aria-label="新闻结束">
        <Link to="/news/">返回新闻列表</Link>
      </nav>
    </main>
  );
}
