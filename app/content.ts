import manifest from "./generated/content.json";
import type { ContentManifest, NewsIssue, Post } from "./types";

export const content = manifest as ContentManifest;

export function chronologicalPosts(): Post[] {
  return [...content.posts].sort((a, b) => b.date.localeCompare(a.date));
}

export function findPost(slug: string): Post | undefined {
  return content.posts.find((post) => post.slug === slug);
}

export function newsIssues(): NewsIssue[] {
  return [...content.news].sort((a, b) => b.date.localeCompare(a.date));
}

export function findNewsIssue(date: string): NewsIssue | undefined {
  return content.news.find((issue) => issue.date === date);
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Shanghai",
  }).format(new Date(`${date}T00:00:00+08:00`));
}

export function newsDisplayTitle(issue: Pick<NewsIssue, "title" | "date" | "headings" | "legacySections">): string {
  if (!issue.legacySections) return issue.title;
  const leadSection = issue.headings.findIndex(({ depth, text }) => depth === 2 && text === "今日重点");
  const lead = leadSection >= 0 ? issue.headings[leadSection + 1] : undefined;
  if (lead?.depth === 3 && Array.from(lead.text).length <= 32) return lead.text;
  for (const date of [formatDate(issue.date), issue.date]) {
    const suffix = `｜${date}`;
    if (issue.title.endsWith(suffix) && issue.title.length > suffix.length) return issue.title.slice(0, -suffix.length);
  }
  return issue.title;
}

export type TaxonomyKind = "categories" | "tags" | "series";
export const taxonomyLabels = { categories: "分类", tags: "标签", series: "系列" } satisfies Record<TaxonomyKind, string>;

export function termHref(kind: TaxonomyKind, term: string): string {
  return `/${kind}/${encodeURIComponent(term)}/`;
}

export function uniqueTerms(key: TaxonomyKind): string[] {
  return [...new Set(content.posts.flatMap((post) => post[key]))].sort((a, b) =>
    a.localeCompare(b, "zh-CN"),
  );
}
