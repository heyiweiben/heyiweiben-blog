import cssText from "./styles/global.css?inline";

import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";
import { SiteFrame } from "~/components/SiteFrame";
import { RecoveryPage } from "~/components/RecoveryPage";
import type { Route } from "./+types/root";

const SITE_URL = "https://heyiweiben.com";

export const links: Route.LinksFunction = () => [
  { rel: "icon", href: "/images/brand/heyiweiben-icon-32.png", type: "image/png", sizes: "32x32" },
  { rel: "icon", href: "/images/brand/heyiweiben-icon-16.png", type: "image/png", sizes: "16x16" },
  { rel: "apple-touch-icon", href: "/images/brand/heyiweiben-icon-180-v2.png", sizes: "180x180" },
  { rel: "manifest", href: "/site.webmanifest" },
  { rel: "alternate", href: "/index.xml", type: "application/rss+xml", title: "何以为本" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#F3F0E8" />
        <style dangerouslySetInnerHTML={{ __html: cssText }} />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <SiteFrame><Outlet /></SiteFrame>;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const code = isRouteErrorResponse(error) ? error.status : "错误";
  const title = code === 404 ? "这页不在山中。" : "页面暂时无法打开。";
  return <SiteFrame><RecoveryPage code={code} title={title} /></SiteFrame>;
}

export const handle = { siteUrl: SITE_URL };
