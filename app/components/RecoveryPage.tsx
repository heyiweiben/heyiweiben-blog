import { Link } from "react-router";

export function RecoveryPage({ code, title, detail, news = false }: {
  code?: number | string; title: string; detail?: string; news?: boolean;
}) {
  return <main className="error-page reading-axis" id="main-content" tabIndex={-1}>
    {code !== undefined && <p className="error-page__code">{code}</p>}
    <h1 className="title-balance">{title}</h1>
    {detail && <p className="error-page__detail">{detail}</p>}
    <nav aria-label="恢复导航">
      <Link to="/">回到首页</Link>
      <Link to="/posts/">进入文章索引</Link>
      {news && <Link to="/news/">返回新闻列表</Link>}
    </nav>
  </main>;
}
