import fs from "node:fs";
import path from "node:path";
import type { Definition, Link, Root } from "mdast";
import { visit } from "unist-util-visit";
import { withBase } from "../config";
import {
  DOCUMENT_EXTENSIONS,
  documentIdToPathname,
  filePathToDocumentId,
} from "../lib/routes";

interface RelativeLinksOptions {
  docsRoot: string;
  base: string;
}

export function remarkRelativeLinks(options: RelativeLinksOptions) {
  const docsRoot = path.resolve(options.docsRoot);

  return (tree: Root, file: { path?: string }) => {
    const sourceFile = file.path ? path.resolve(file.path) : undefined;
    if (!sourceFile || !isInside(sourceFile, docsRoot)) return;

    visit(tree, ["link", "definition"], (node) => {
      const linkNode = node as Link | Definition;
      if (!linkNode.url || !isRelativeUrl(linkNode.url)) return;

      const { pathname, suffix } = splitUrl(linkNode.url);
      if (!pathname) return;

      const decodedPath = safeDecode(pathname);
      const unresolvedTarget = path.resolve(path.dirname(sourceFile), decodedPath);
      const target = resolveDocument(unresolvedTarget);
      if (!target || !isInside(target, docsRoot)) return;

      const id = filePathToDocumentId(target, docsRoot);
      const route = documentIdToPathname(id);
      linkNode.url = `${withBase(route, options.base)}${suffix}`;
    });
  };
}

function resolveDocument(target: string): string | undefined {
  const extension = path.extname(target).toLowerCase();
  if (DOCUMENT_EXTENSIONS.includes(extension as (typeof DOCUMENT_EXTENSIONS)[number])) {
    return isFile(target) ? target : undefined;
  }
  if (extension) return undefined;

  for (const candidate of [
    ...DOCUMENT_EXTENSIONS.map((ext) => `${target}${ext}`),
    ...DOCUMENT_EXTENSIONS.map((ext) => path.join(target, `index${ext}`)),
  ]) {
    if (isFile(candidate)) return candidate;
  }
  return undefined;
}

function splitUrl(url: string): { pathname: string; suffix: string } {
  const hashIndex = url.indexOf("#");
  const beforeHash = hashIndex === -1 ? url : url.slice(0, hashIndex);
  const hash = hashIndex === -1 ? "" : url.slice(hashIndex);
  const queryIndex = beforeHash.indexOf("?");
  const pathname = queryIndex === -1 ? beforeHash : beforeHash.slice(0, queryIndex);
  const query = queryIndex === -1 ? "" : beforeHash.slice(queryIndex);
  return { pathname, suffix: `${query}${hash}` };
}

function isRelativeUrl(url: string): boolean {
  if (!url || url.startsWith("/") || url.startsWith("//")) return false;
  return !/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(url);
}

function isInside(filePath: string, directory: string): boolean {
  const relative = path.relative(directory, filePath);
  return relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

function isFile(filePath: string): boolean {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
