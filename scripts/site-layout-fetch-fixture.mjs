import { readFile } from "node:fs/promises";
import { builtPage } from "./site-layout-fixtures.mjs";

globalThis.fetch = async (input) => {
  const { origin, pathname } = new URL(input);
  if (origin !== "https://heyiweiben.com") throw new Error(`Unexpected origin: ${origin}`);
  if (/^\/news\/(?:\d{4}-\d{2}-\d{2}\/)?$/.test(pathname)) return new Response(await builtPage(pathname));
  if (["/build-meta.json", "/news/index.xml", "/sitemap.xml"].includes(pathname)) {
    return new Response(await readFile(`build/client${pathname}`, "utf8"));
  }
  throw new Error(`Unexpected path: ${pathname}`);
};
