import { Link } from "react-router";
import { ArchiveView } from "~/components/ArchiveView";
import { ListPage } from "~/components/ListPage";
import { chronologicalPosts, termHref, uniqueTerms } from "~/content";
import type { Route } from "./+types/archive";

export const meta: Route.MetaFunction = () => [
  { title: "文章｜何以为本" },
  { name: "description", content: "按时间浏览何以为本的全部公开文章。" },
  { tagName: "link", rel: "canonical", href: "https://heyiweiben.com/posts/" },
];

export default function Archive() {
  const posts = chronologicalPosts();
  const categories = uniqueTerms("categories");
  const filters = <nav className="term-filter" aria-label="按分类查看">
    <Link to="/posts/" aria-current="page">全部</Link>
    {categories.map((category) => <Link key={category} to={termHref("categories", category)}>{category}</Link>)}
  </nav>;
  return <ListPage title="文章" description="按时间，回到问题发生的地方。" landscape>
    <div className="archive-filter-wide">{filters}</div>
    <details className="archive-filter"><summary>按分类查看</summary>{filters}</details>
    <ArchiveView posts={posts} />
  </ListPage>;
}
