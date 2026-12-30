export type Post = {
  title: string;
  date: string;
  draft: false;
  summary: string;
  slug: string;
  permalink: string;
  layout: "article" | "journey";
  aliases: string[];
  pinned: boolean;
  categories: string[];
  tags: string[];
  series: string[];
  html: string;
  bodyHtml: string;
  headings: Array<{
    depth: 2 | 3;
    id: string;
    text: string;
  }>;
  plainText: string;
  lead: string;
  wordCount: number;
};

export type Page = {
  title: string;
  html: string;
  plainText: string;
};

export type NewsSource = {
  title: string;
  publisher: string;
  url: string;
};

export type NewsIssue = {
  legacySections: boolean;
  title: string;
  date: string;
  summary: string;
  permalink: string;
  html: string;
  bodyHtml: string;
  headings: Post["headings"];
  plainText: string;
  wordCount: number;
  sources: NewsSource[];
};

export type ContentManifest = {
  generatedAt: string;
  posts: Post[];
  news: NewsIssue[];
  about: Page;
};
