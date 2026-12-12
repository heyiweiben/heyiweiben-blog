import { Link } from "react-router";
import { formatDate } from "~/content";
import type { Post } from "~/types";

function Feature({ post, primary = false }: { post: Post; primary?: boolean }) {
  return <article className={primary ? "home-features__primary" : "home-features__secondary"}>
    <p className="home-features__meta">
      <time className="meta-unit" dateTime={post.date}>{formatDate(post.date)}</time>
      {primary && <span className="meta-unit">编辑精选</span>}
    </p>
    <h3 className="title-balance">{post.layout === "journey"
      ? <a href={post.permalink}>{post.title}</a> : <Link to={post.permalink}>{post.title}</Link>}</h3>
    <p className="home-features__summary">{post.summary}</p>
  </article>;
}

export function ArticleList({ primary, secondary }: { primary: Post; secondary: readonly Post[] }) {
  return <div className="home-features">
    <Feature post={primary} primary />
    <div className="home-features__support">{secondary.map((post) => <Feature key={post.slug} post={post} />)}</div>
  </div>;
}
