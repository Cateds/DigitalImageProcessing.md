import path from "node:path";

export const DOCUMENT_EXTENSIONS = [".md", ".mdx"] as const;

export function entryPathToId(entry: string): string {
  return normalizeSlashes(entry).replace(/\.(?:md|mdx)$/i, "");
}

export function documentIdToRoute(id: string): string {
  const normalized = normalizeSlashes(id).replace(/^\/+|\/+$/g, "");
  if (!normalized || normalized === "index") return "";
  return normalized.endsWith("/index") ? normalized.slice(0, -6) : normalized;
}

export function documentIdToPathname(id: string): string {
  const route = documentIdToRoute(id);
  if (!route) return "/";
  return `/${route.split("/").map(encodeURIComponent).join("/")}/`;
}

export function filePathToDocumentId(filePath: string, docsRoot: string): string {
  return entryPathToId(path.relative(docsRoot, filePath));
}

export function normalizeDocumentId(value: string): string {
  return entryPathToId(value).replace(/^\/+|\/+$/g, "");
}

export function normalizeSlashes(value: string): string {
  return value.replace(/\\/g, "/");
}
