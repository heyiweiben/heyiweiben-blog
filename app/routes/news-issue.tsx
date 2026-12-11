import { Link, useParams } from "react-router";
import { ArticleToc } from "~/components/ArticleToc";
import { findNewsIssue, formatDate } from "~/content";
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
    return <main className="error-page"><h1>这期新闻没有公开。</h1><Link to="/news/">返回新闻列表</Link></main>;
  }
  return (
    <main className="article-page news-issue">
      <header className="article-hero news-issue__hero">
        <div className="article-hero__haze" aria-hidden="true" />
        <div className="article-hero__inner">
          <p className="article-hero__meta">
            <time dateTime={issue.date}>{formatDate(issue.date)}</time>
            <span>{issue.sources.length} 个原始来源</span>
          </p>
          <h1>{issue.title}</h1>
          <p className="article-hero__summary">{issue.summary}</p>
        </div>
      </header>
      <div className="article-reading">
        <ArticleToc headings={issue.headings} />
        <article className="prose news-prose" dangerouslySetInnerHTML={{ __html: issue.bodyHtml }} />
      </div>
      <aside className="news-sources" aria-labelledby="news-sources-title">
        <h2 id="news-sources-title">本期来源</h2>
        <ol>
          {issue.sources.map((source) => (
            <li key={source.url}><a href={source.url} rel="noreferrer">{source.title}</a><span>{source.publisher}</span></li>
          ))}
        </ol>
      </aside>
      <nav className="article-close" aria-label="新闻结束">
        <p>本期信息均附有原始来源。</p>
        <Link to="/news/">返回新闻列表</Link>
      </nav>
    </main>
  );
}
