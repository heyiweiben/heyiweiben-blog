import { Link, useLocation, useParams } from "react-router";
import { ArchiveView } from "~/components/ArchiveView";
import { ListPage } from "~/components/ListPage";
import { chronologicalPosts, taxonomyLabels, termHref, uniqueTerms, type TaxonomyKind } from "~/content";
import type { Route } from "./+types/taxonomy";

function kindFromPath(pathname: string): TaxonomyKind {
  if (pathname.startsWith("/tags")) return "tags";
  if (pathname.startsWith("/series")) return "series";
  return "categories";
}

export const meta: Route.MetaFunction = ({ params }) => {
  // React Router 在路由匹配时已对 params 解码，这里直接使用，不再二次 decode
  // （二次解码遇到含字面 % 的 term 会抛 URIError 导致页面 500）。
  const term = params.term ?? "";
  return [
    { title: term ? `${term}｜何以为本` : "索引｜何以为本" },
    { name: "description", content: term ? `何以为本中与“${term}”有关的公开文章。` : "何以为本内容索引。" },
  ];
};

export default function Taxonomy() {
  const kind = kindFromPath(useLocation().pathname);
  const term = useParams().term ?? "";
  const posts = chronologicalPosts().filter((post) => post[kind].includes(term));
  const terms = uniqueTerms(kind);
  const index = terms.indexOf(term);
  const neighbors = index < 0 ? [] : [terms[index - 1], terms[index + 1]].filter(Boolean);
  return (
    <ListPage title={term || taxonomyLabels[kind]} description="与这个词有关的公开文章。" landscape>
      <nav className="term-context" aria-label="索引上下文">
        <Link to="/posts/">全部文章</Link>
        <Link to={`/${kind}/`}>返回{taxonomyLabels[kind]}索引</Link>
        {term && <span aria-current="page">{term}</span>}
        {neighbors.map((item) => <Link key={item} to={termHref(kind, item)}>{item}</Link>)}
      </nav>
      {posts.length ? <ArchiveView posts={posts} /> : <p className="empty-state">这个索引暂时没有公开文章。</p>}
    </ListPage>
  );
}
