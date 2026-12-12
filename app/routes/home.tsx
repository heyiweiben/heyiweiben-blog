import { Link } from "react-router";
import { HeroLandscape } from "~/components/HeroLandscape";
import { chronologicalPosts, findPost, formatDate, newsDisplayTitle, newsIssues } from "~/content";
import type { Route } from "./+types/home";

export const meta: Route.MetaFunction = () => [
  { title: "何以为本｜问题之下" },
  { name: "description", content: "在技术、商业与生活之间。何以为本的个人写作与长期思考。" },
  { property: "og:title", content: "何以为本｜问题之下" },
  { property: "og:description", content: "在技术、商业与生活之间。" },
  { property: "og:image", content: "https://heyiweiben.com/images/share/heyiweiben-default.png" },
  { property: "og:type", content: "website" },
  { tagName: "link", rel: "canonical", href: "https://heyiweiben.com/" },
];

const recommendedSlug = "why-restart-personal-blog";

export default function Home() {
  const issue = newsIssues()[0];
  const recommended = findPost(recommendedSlug);
  const latest = chronologicalPosts().filter((post) => post.layout !== "journey" && post.slug !== recommendedSlug).slice(0, 3);
  return (
    <main className="home-main" id="main-content" tabIndex={-1}>
      <HeroLandscape />
      <section className="home-news site-frame" aria-labelledby="home-news-title">
        <div className="home-news__inner">
          <div className="home-news__meta">
            <h2 id="home-news-title">每日新闻</h2>
            {issue && <time dateTime={issue.date}>{formatDate(issue.date)}</time>}
          </div>
          {issue
            ? <h3 className="title-balance"><Link to={issue.permalink}>{newsDisplayTitle(issue)}</Link></h3>
            : <p>暂无公开新闻。</p>}
          <Link className="home-news__archive" to="/news/">往期新闻</Link>
        </div>
      </section>
      <section id="writing" className="home-writing" aria-labelledby="writing-title">
        <div className="site-frame">
          <h2 id="writing-title">最新更新</h2>
          {latest.length ? <ul className="home-updates">
            {latest.map((post) => <li key={post.slug}>
              <time dateTime={post.date}>{formatDate(post.date)}</time>
              <Link className="title-balance" to={post.permalink}>{post.title}</Link>
            </li>)}
          </ul> : <p className="empty-state">暂无其他文章。</p>}
          <Link className="text-link" to="/posts/">查看全部文章<span aria-hidden="true" /></Link>
        </div>
      </section>
      {recommended && <section id="recommended" className="home-writing home-reading" aria-labelledby="reading-title">
        <div className="site-frame">
          <h2 id="reading-title">推荐阅读</h2>
          <article>
            <h3 className="title-balance"><Link to={recommended.permalink}>{recommended.title}</Link></h3>
            <p>{recommended.summary}</p>
          </article>
        </div>
      </section>}
    </main>
  );
}
