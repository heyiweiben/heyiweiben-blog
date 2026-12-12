import { Link } from "react-router";
import { ArticleList } from "~/components/ArticleList";
import { HeroLandscape } from "~/components/HeroLandscape";
import { findPost, formatDate, newsDisplayTitle, newsIssues } from "~/content";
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

const features = {
  primary: "why-restart-personal-blog",
  secondary: ["after-ai-becomes-productive-force", "wealth-is-not-a-reward-for-skill"],
};

function selectedPost(slug: string) {
  const post = findPost(slug);
  if (!post) throw new Error(`Home editorial choice is not public: ${slug}`);
  return post;
}

export default function Home() {
  const issue = newsIssues()[0];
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
          <h2 id="writing-title">精选</h2>
          <ArticleList primary={selectedPost(features.primary)} secondary={features.secondary.map(selectedPost)} />
          <Link className="text-link" to="/posts/">查看全部文章<span aria-hidden="true" /></Link>
        </div>
      </section>
    </main>
  );
}
