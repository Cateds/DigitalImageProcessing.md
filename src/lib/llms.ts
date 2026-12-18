import path from "node:path";
import type { Image, Link, Root } from "mdast";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import type { SiteConfig } from "../config";
import { normalizeBase, withBase } from "../config";
import type { DocumentGraph } from "./documents";
import { documentIdToPathname } from "./routes";

export type LlmsImageMap = Record<string, { src: string }>;

const EXTERNAL_URL = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;
const DOCUMENT_EXTENSION = /\.(?:md|mdx)$/i;

export function createLlmsIndex(
  graph: DocumentGraph,
  config: SiteConfig,
): string {
  const origin = config.origin.replace(/\/+$/, "");
  const base = productionBase(config);
  const absolute = (pathname: string) => `${origin}${withBase(pathname, base)}`;
  const lines = [
    `# ${config.title}`,
    "",
    `> ${config.description}`,
    "",
    "## Course documents",
    "",
    ...graph.orderedPages.map((page) => {
      const description = page.entry.data.description
        ? `: ${page.entry.data.description}`
        : "";
      return `- [${page.title}](${absolute(page.pathname)})${description}`;
    }),
    "",
    `- [Full course content](${absolute("/llms-full.txt")})`,
  ];

  return `${lines.join("\n")}\n`;
}

export function createLlmsFull(
  graph: DocumentGraph,
  config: SiteConfig,
  images: LlmsImageMap = {},
): string {
  const origin = config.origin.replace(/\/+$/, "");
  const base = productionBase(config);
  const root = `${origin}${base}`;

  const sections = graph.orderedPages.map((page) => {
    const source = page.entry.body?.trim() ?? "";
    const rewritten = rewriteLlmsBodyLinks(source, {
      sourceId: page.id,
      origin,
      base,
      images,
    });
    const canonical = `${root}${page.pathname.slice(1)}`;
    return [`# ${page.title}`, `Source: ${canonical}`, "", rewritten].join("\n");
  });

  return `${[`# ${config.title}`, "", config.description, "", ...sections].join("\n\n")}\n`;
}

export function productionBase(config: SiteConfig): string {
  if (!config.repository) return "/";
  if (config.repository.name.endsWith(".github.io")) return "/";
  return normalizeBase(config.repository.name);
}

interface RewriteOptions {
  sourceId: string;
  origin: string;
  base: string;
  images: LlmsImageMap;
}

/**
 * Rewrite content-relative links and images in a page body to absolute
 * production URLs, since llms-full.txt concatenates every page into one file
 * at the site root and relative destinations no longer point anywhere.
 */
export function rewriteLlmsBodyLinks(body: string, options: RewriteOptions): string {
  const tree = unified().use(remarkParse).parse(body) as Root;
  const edits: { start: number; end: number; url: string }[] = [];

  const rewrite = (node: Link | Image) => {
    if (!node.url || EXTERNAL_URL.test(node.url)) return;
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start === undefined || end === undefined) return;

    const range = destinationRange(body.slice(start, end));
    if (!range) return;

    const url = resolveAbsoluteUrl(node, options);
    edits.push({ start: start + range.start, end: start + range.end, url });
  };

  visit(tree, "link", rewrite);
  visit(tree, "image", rewrite);

  let output = body;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    output = output.slice(0, edit.start) + edit.url + output.slice(edit.end);
  }
  return output;
}

function resolveAbsoluteUrl(node: Link | Image, options: RewriteOptions): string {
  const { sourceId, origin, base, images } = options;
  const { pathname, suffix } = splitSuffix(node.url);
  const sourcePathname = documentIdToPathname(sourceId);

  if (!pathname) {
    return `${origin}${withBase(sourcePathname, base)}${suffix}`;
  }

  if (pathname.startsWith("/")) {
    return resolveRootRelative(pathname, suffix, node.type === "image" ? images : undefined, origin, base);
  }

  const resolved = path.posix.normalize(
    path.posix.join(path.posix.dirname(sourceId), safeDecode(pathname)),
  );
  if (resolved.startsWith("../") || resolved === "..") {
    return `${origin}${withBase(`/${resolved}`, base)}${suffix}`;
  }

  if (DOCUMENT_EXTENSION.test(resolved)) {
    const route = documentIdToPathname(resolved.replace(DOCUMENT_EXTENSION, ""));
    return `${origin}${withBase(route, base)}${suffix}`;
  }

  if (node.type === "image") {
    const asset = images[`/docs/${resolved}`];
    if (asset) return `${absoluteAssetUrl(asset.src, origin, base)}${suffix}`;
  }

  return `${origin}${withBase(`/${resolved}`, base)}${suffix}`;
}

function resolveRootRelative(
  pathname: string,
  suffix: string,
  images: LlmsImageMap | undefined,
  origin: string,
  base: string,
): string {
  if (images) {
    const asset = images[`/docs/${pathname.replace(/^\/+/, "")}`];
    if (asset) return `${absoluteAssetUrl(asset.src, origin, base)}${suffix}`;
  }
  return `${origin}${withBase(pathname, base)}${suffix}`;
}

function absoluteAssetUrl(src: string, origin: string, base: string): string {
  if (EXTERNAL_URL.test(src)) return src.startsWith("//") ? `https:${src}` : src;
  const pathname = src.startsWith("/") ? src : `/${src}`;
  if (base !== "/" && (pathname === base.slice(0, -1) || pathname.startsWith(base))) {
    return `${origin}${pathname}`;
  }
  return `${origin}${withBase(pathname, base)}`;
}

function splitSuffix(url: string): { pathname: string; suffix: string } {
  const index = url.search(/[?#]/);
  return index < 0
    ? { pathname: url, suffix: "" }
    : { pathname: url.slice(0, index), suffix: url.slice(index) };
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Span of a destination inside a single `[text](destination)` node, keeping all other bytes intact. */
function destinationRange(text: string): { start: number; end: number } | undefined {
  const open = text.lastIndexOf("](");
  if (open < 0) return undefined;
  let start = open + 2;
  while (start < text.length && /\s/.test(text[start] ?? "")) start += 1;
  if (text[start] === "<") {
    const end = text.indexOf(">", start + 1);
    return end < 0 ? undefined : { start: start + 1, end };
  }
  let depth = 0;
  for (let index = start; index < text.length; index += 1) {
    const character = text[index];
    if (character === "\\") {
      index += 1;
    } else if (/\s/.test(character ?? "") && depth === 0) {
      return { start, end: index };
    } else if (character === "(") {
      depth += 1;
    } else if (character === ")") {
      if (depth === 0) return { start, end: index };
      depth -= 1;
    }
  }
  return undefined;
}
