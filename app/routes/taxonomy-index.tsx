import { Link, useLocation } from "react-router";
import { ListPage } from "~/components/ListPage";
import { chronologicalPosts, formatDate, taxonomyLabels, termHref, uniqueTerms, type TaxonomyKind } from "~/content";
import type { Route } from "./+types/taxonomy-index";

export const meta: Route.MetaFunction = () => [{ title: "内容索引｜何以为本" }];

export default function TaxonomyIndex() {
  const kind = useLocation().pathname.split("/")[1] as TaxonomyKind;
  const terms = uniqueTerms(kind);
  const posts = chronologicalPosts();
  return (
    <ListPage title={taxonomyLabels[kind]} description="轻量索引，不打断按时间阅读。">
      {terms.length ? (
        <ul className={`term-index-list term-index-list--${kind}`}>
          {terms.map((term) => {
            const matching = posts.filter((post) => post[kind].includes(term));
            const latest = matching[0];
            const earliest = matching[matching.length - 1];
            return <li key={term}>
              <h2 className="title-balance"><Link to={termHref(kind, term)}>{term}</Link></h2>
              <p className="term-index-list__count">{`${matching.length} 篇文章`}</p>
              {kind === "categories" && <p>浏览「{term}」分类下的公开文章。</p>}
              {kind === "series" && <>
                <p>按发表顺序阅读「{term}」。</p>
                <p className="term-index-list__count">最近更新：<time className="meta-unit" dateTime={latest.date}>{formatDate(latest.date)}</time></p>
                <a className="term-index-list__start" href={earliest.permalink}>开始阅读</a>
              </>}
            </li>;
          })}
        </ul>
      ) : <p className="empty-state">这里暂时没有公开内容。</p>}
    </ListPage>
  );
}
