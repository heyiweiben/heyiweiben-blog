import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

export function builtPage(url = "/") {
  return readFile(`build/client${url}${url.endsWith(".html") ? "" : "index.html"}`, "utf8");
}

export function mainHtml(html) {
  const matches = [...html.matchAll(/<main\b[^>]*>[\s\S]*?<\/main>/g)];
  assert.equal(matches.length, 1, "one static main landmark");
  return matches[0][0];
}

export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;",
})[char]);
