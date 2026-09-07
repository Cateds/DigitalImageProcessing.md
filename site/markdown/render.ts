// Markdown -> HTML pipeline. Mirror of the previous markdown.rs:
// analysis (headings/hero validation), rendering (GFM + KaTeX + raw HTML +
// link rewriting + stable heading anchors), and llms.txt canonicalization
// (text-preserving destination rewriting).
import type { Definition, Link, Image, Root } from "mdast";
import type { Element, Root as HastRoot } from "hast";
import { toString as mdastToString } from "mdast-util-to-string";
import { toString as hastToString } from "hast-util-to-string";
import { visit } from "unist-util-visit";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

import type { Frontmatter, SourceDocument } from "../discover";
import type { Heading, PageMetadata } from "../model";
import { remarkAlerts } from "./alerts";
import { createSlugger } from "./slug";
import { type LinkCatalog, hasScheme, rewriteUrl } from "./rewrite";

export interface PageAnalysis {
  metadata: PageMetadata;
  headings: Heading[];
  hasH1: boolean;
}

export interface RenderedMarkdown {
  html: string;
  assets: Set<string>;
  outgoingLinks: string[];
}

export function analyze(document: SourceDocument, updated: string | undefined): PageAnalysis {
  const headings = extractHeadings(document.body);
  const firstH1 = headings.find((heading) => heading.level === 1);
  const fallback = document.relativePath.split("/").pop()?.replace(/\.md$/, "") ?? "Untitled";
  const title = document.frontmatter.title ?? firstH1?.text ?? (fallback || "Untitled");

  if (
    document.frontmatter.title !== undefined &&
    firstH1 !== undefined &&
    document.frontmatter.title !== firstH1.text
  ) {
    console.warn(
      `warning: ${document.sourcePath} frontmatter title '${document.frontmatter.title}' differs from H1 '${firstH1.text}'`,
    );
  }

  if (document.route === "/") {
    if (document.frontmatter.template !== "splash") {
      throw new Error("homepage frontmatter must set template: splash");
    }
    const hero = document.frontmatter.hero;
    if (hero === undefined) {
      throw new Error("homepage frontmatter must define hero");
    }
    if (hero.title.trim() === "") {
      throw new Error("hero.title must not be empty");
    }
    for (const action of hero.actions) {
      if (action.text.trim() === "") {
        throw new Error("hero action text must not be empty");
      }
      if (action.link.trim() === "") {
        throw new Error("hero action link must not be empty");
      }
      if (action.variant !== undefined && action.variant !== "minimal") {
        throw new Error("hero action variant must be 'minimal' when set");
      }
      if (action.icon !== undefined && action.icon !== "right-arrow") {
        throw new Error("hero action icon must be 'right-arrow' when set");
      }
    }
  }

  return {
    metadata: {
      title,
      description: document.frontmatter.description,
      updated,
      template: document.frontmatter.template,
      hero: document.frontmatter.hero,
    },
    headings,
    hasH1: firstH1 !== undefined,
  };
}

export function extractHeadings(body: string): Heading[] {
  const tree = createMarkdownProcessor().parse(body) as Root;
  const slug = createSlugger();
  const headings: Heading[] = [];
  visit(tree, "heading", (node) => {
    headings.push({
      level: node.depth,
      id: slug(mdastToString(node)),
      text: mdastToString(node),
    });
  });
  return headings;
}

export function render(
  document: SourceDocument,
  analysis: PageAnalysis,
  catalog: LinkCatalog,
): RenderedMarkdown {
  const assets = new Set<string>();
  const outgoingLinks: string[] = [];

  const processor = createMarkdownProcessor()
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeKatex, {
      // Content mixes CJK text into math; KaTeX renders it fine (system font
      // fallback), the warning is noise.
      strict: (errorCode: string) => (errorCode === "unicodeTextInMathMode" ? "ignore" : "warn"),
    })
    .use(rehypeHeadings)
    .use(rehypeRewriteLinks, { document, catalog, assets, outgoingLinks })
    .use(renderHtml);
  const html = String(processor.processSync(document.body));

  let output = html;
  if (!analysis.hasH1 && document.route !== "/") {
    output = `<h1>${escapeHtml(analysis.metadata.title)}</h1>\n${output}`;
  }
  return { html: output, assets, outgoingLinks };
}

function createMarkdownProcessor() {
  return unified().use(remarkParse).use(remarkGfm).use(remarkAlerts).use(remarkMath);
}

const renderHtml = rehypeStringify;

/** Adds stable heading ids (NFKC + GitHub slug) and section anchors. */
function rehypeHeadings() {
  const slug = createSlugger();
  return (tree: HastRoot) => {
    visit(tree, "element", (node) => {
      const level = Number(node.tagName.slice(1));
      if (!/^h[1-6]$/.test(node.tagName) || !Number.isInteger(level)) {
        return;
      }
      const id = slug(hastToString(node));
      node.properties.id = id;
      node.children.unshift({
        type: "element",
        tagName: "a",
        properties: {
          className: ["heading-anchor"],
          href: `#${id}`,
          ariaLabel: "Link to this section",
        },
        children: [{ type: "text", value: "#" }],
      });
    });
  };
}

/** Rewrites link/image destinations using the link catalog. */
function rehypeRewriteLinks(options: {
  document: SourceDocument;
  catalog: LinkCatalog;
  assets: Set<string>;
  outgoingLinks: string[];
}) {
  return (tree: HastRoot) => {
    visit(tree, "element", (node) => {
      if (node.tagName === "a") {
        if (node.properties.className?.includes("heading-anchor")) {
          return;
        }
        const href = node.properties.href;
        if (typeof href !== "string") {
          return;
        }
        const rewritten = rewriteUrl(href, options.document.relativePath, options.catalog, false);
        node.properties.href = rewritten.url;
        options.outgoingLinks.push(rewritten.url);
        if (rewritten.asset !== undefined) {
          options.assets.add(rewritten.asset);
        }
      } else if (node.tagName === "img") {
        const src = node.properties.src;
        if (typeof src !== "string") {
          return;
        }
        const rewritten = rewriteUrl(src, options.document.relativePath, options.catalog, true);
        node.properties.src = rewritten.url;
        if (rewritten.asset !== undefined) {
          options.assets.add(rewritten.asset);
        }
      }
    });
  };
}

/**
 * Canonicalizes local link destinations to absolute URLs while preserving
 * the source formatting (used for llms-full.txt).
 */
export function canonicalizeMarkdownLinks(
  document: SourceDocument,
  catalog: LinkCatalog,
  canonicalOrigin: string,
): string {
  const tree = createMarkdownProcessor().parse(document.body) as Root;
  const replacements: Array<{ start: number; end: number; text: string }> = [];

  visit(tree, (node) => {
    if (node.type === "link" || node.type === "image") {
      canonicalizeNodeDestination(node, document, catalog, canonicalOrigin, replacements);
    } else if (node.type === "definition") {
      canonicalizeDefinition(node, document, catalog, canonicalOrigin, replacements);
    }
  });

  replacements.sort((left, right) => left.start - right.start);
  for (let index = 1; index < replacements.length; index++) {
    const previous = replacements[index - 1]!;
    const current = replacements[index]!;
    if (previous.end > current.start) {
      throw new Error(`overlapping Markdown link destinations in ${document.sourcePath}`);
    }
  }

  let canonical = document.body;
  for (const replacement of replacements.reverse()) {
    canonical =
      canonical.slice(0, replacement.start) + replacement.text + canonical.slice(replacement.end);
  }
  return canonical;
}

function canonicalizeNodeDestination(
  node: Link | Image,
  document: SourceDocument,
  catalog: LinkCatalog,
  canonicalOrigin: string,
  replacements: Array<{ start: number; end: number; text: string }>,
): void {
  if (node.position == null) {
    return;
  }
  if (node.url.startsWith("//") || hasScheme(node.url)) {
    return;
  }
  const start = node.position.start.offset;
  const end = node.position.end.offset;
  if (start == null || end == null) {
    return;
  }
  const rewritten = rewriteUrl(node.url, document.relativePath, catalog, node.type === "image");
  const canonical = `${canonicalOrigin.replace(/\/+$/, "")}${rewritten.url}`;
  const source = document.body.slice(start, end);
  const destination = inlineDestinationRange(source);
  if (destination !== null) {
    replacements.push({
      start: start + destination.start,
      end: start + destination.end,
      text: canonical,
    });
  }
}

function canonicalizeDefinition(
  node: Definition,
  document: SourceDocument,
  catalog: LinkCatalog,
  canonicalOrigin: string,
  replacements: Array<{ start: number; end: number; text: string }>,
): void {
  if (node.position == null) {
    return;
  }
  if (node.url.startsWith("//") || hasScheme(node.url)) {
    return;
  }
  const start = node.position.start.offset;
  const end = node.position.end.offset;
  if (start == null || end == null) {
    return;
  }
  const rewritten = rewriteUrl(node.url, document.relativePath, catalog, false);
  const canonical = `${canonicalOrigin.replace(/\/+$/, "")}${rewritten.url}`;
  const line = document.body.slice(start, end);
  const destination = referenceDestinationRange(line);
  if (destination !== null) {
    replacements.push({
      start: start + destination.start,
      end: start + destination.end,
      text: canonical,
    });
  }
}

/** Finds the "(url)" destination range inside an inline link/image source. */
function inlineDestinationRange(source: string): { start: number; end: number } | null {
  let index = source.startsWith("!") ? 1 : 0;
  if (source[index] !== "[") {
    return null;
  }
  let depth = 0;
  while (index < source.length) {
    const character = source[index]!;
    if (character === "\\") {
      index += 2;
      continue;
    }
    if (character === "[") {
      depth += 1;
      index += 1;
      continue;
    }
    if (character === "]") {
      depth -= 1;
      index += 1;
      if (depth === 0) {
        if (source[index] === "(") {
          return destinationAfterOpenParen(source, index + 1);
        }
        return null;
      }
      continue;
    }
    index += 1;
  }
  return null;
}

function destinationAfterOpenParen(
  source: string,
  initialIndex: number,
): { start: number; end: number } | null {
  let index = initialIndex;
  if (source[index] === "<") {
    index += 1;
    const start = index;
    while (index < source.length) {
      const character = source[index]!;
      if (character === "\\") {
        index += 2;
        continue;
      }
      if (character === ">") {
        return { start, end: index };
      }
      index += 1;
    }
    return null;
  }

  const start = index;
  let depth = 0;
  while (index < source.length) {
    const character = source[index]!;
    if (character === "\\") {
      index += 2;
      continue;
    }
    if (character === "(") {
      depth += 1;
      index += 1;
      continue;
    }
    if (character === ")" && depth === 0) {
      return { start, end: index };
    }
    if (character === ")") {
      depth -= 1;
      index += 1;
      continue;
    }
    if (/\s/.test(character) && depth === 0) {
      return { start, end: index };
    }
    index += 1;
  }
  return null;
}

/** Finds the destination range in a reference definition line ("[ref]: url"). */
function referenceDestinationRange(line: string): { start: number; end: number } | null {
  const labelEnd = line.indexOf("]:");
  if (!line.startsWith("[") || labelEnd === -1) {
    return null;
  }
  let index = labelEnd + 2;
  while (index < line.length && /\s/.test(line[index]!)) {
    index += 1;
  }
  if (line[index] === "<") {
    index += 1;
    const start = index;
    while (index < line.length) {
      const character = line[index]!;
      if (character === "\\") {
        index += 2;
        continue;
      }
      if (character === ">") {
        return { start, end: index };
      }
      index += 1;
    }
    return null;
  }
  const start = index;
  while (index < line.length && !/\s/.test(line[index]!)) {
    index += 1;
  }
  return start < index ? { start, end: index } : null;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export type { Element };
