import type { Html, Root } from "mdast";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified, type Plugin } from "unified";
import { visit } from "unist-util-visit";
import type { SiteConfig } from "../config";
import { withBase } from "../config";
import { remarkAlerts } from "../markdown/alerts";
import type { DocumentGraph } from "./documents";
import { rewriteLlmsBodyLinks, type LlmsImageMap, productionBase } from "./llms";
import { mathImageSrc } from "./math-images";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function cdata(value: string) {
  let clean = "";
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    if (code === 0x09 || code === 0x0a || code === 0x0d || code >= 0x20) clean += char;
  }
  return `<![CDATA[${clean.replaceAll("]]>", "]]]]><![CDATA[>")}]]>`;
}

type MathNode = { type: "math" | "inlineMath"; value: string; data?: unknown };

const remarkFeedMath: Plugin<[string], Root> = (mathBase) => (tree) => {
  const targets: MathNode[] = [];
  visit(tree, (node) => {
    const math = node as unknown as MathNode;
    if (math.type === "math" || math.type === "inlineMath") targets.push(math);
  });
  for (const math of targets) {
    const display = math.type === "math";
    const src = mathImageSrc(mathBase, math.value, display);
    const alt = `TeX: ${math.value}`;
    const img = `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" />`;
    // remark-math attaches `data.hName = "code"`; drop it so remark-rehype
    // passes our raw <img> through instead of turning it back into <code>.
    delete math.data;
    Object.assign(math, {
      type: "html",
      value: display ? `<figure class="math-display">${img}</figure>` : img,
    } satisfies Html);
  }
};

export interface RenderFeedHtmlOptions {
  source: string;
  origin: string;
  base: string;
  images: LlmsImageMap;
}

/**
 * Render one article body for `content:encoded`.
 *
 * Feed readers usually strip `<math>`, MathJax `<mjx-container>` and inline
 * `<svg>`, so formulas are emitted as hosted `<img>` files instead. Links and
 * pictures are rewritten to absolute production URLs by `rewriteLlmsBodyLinks`.
 */
export async function renderFeedHtml(
  body: string,
  { source, origin, base, images }: RenderFeedHtmlOptions,
) {
  const mathBase = `${origin}${base}`;
  const markdown = rewriteLlmsBodyLinks(body, { sourceId: source, origin, base, images });
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkAlerts)
    .use(remarkFeedMath, mathBase)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeStringify, { allowDangerousHtml: true });
  return String(await processor.process(markdown));
}

/**
 * Build the full RSS 2.0 feed for every non-home document, in sidebar order.
 * Every item shares the latest content date: some readers (Readest) sort by
 * pubDate ascending, which would otherwise scramble the reading order.
 */
export async function createRssXml(
  graph: DocumentGraph,
  config: SiteConfig,
  images: LlmsImageMap = {},
) {
  const origin = config.origin.replace(/\/+$/, "");
  const base = productionBase(config);
  const absolute = (pathname: string) => `${origin}${withBase(pathname, base)}`;
  const items = graph.orderedPages.filter((page) => page.route !== "");

  const contents = await Promise.all(
    items.map((page) =>
      renderFeedHtml(page.entry.body?.trim() ?? "", {
        source: page.id,
        origin,
        base,
        images,
      }),
    ),
  );

  const latest = items
    .map((item) => (item.lastUpdated ? item.lastUpdated.getTime() : Number.NaN))
    .filter((time) => !Number.isNaN(time))
    .sort((a, b) => a - b)
    .at(-1);
  const feedDate = new Date(latest ?? Date.now()).toUTCString();

  const feedUrl = absolute("/rss.xml");
  const entries = items.flatMap((item, index) => {
    const link = absolute(item.pathname);
    const description = item.entry.data.description ?? `阅读《${item.title}》`;
    return [
      "    <item>",
      `      <title>${escapeXml(item.title)}</title>`,
      `      <link>${escapeXml(link)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
      `      <description>${escapeXml(description)}</description>`,
      `      <content:encoded>${cdata(contents[index] ?? "")}</content:encoded>`,
      `      <pubDate>${feedDate}</pubDate>`,
      "    </item>",
    ];
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">',
    "  <channel>",
    `    <title>${escapeXml(config.title)}</title>`,
    `    <link>${escapeXml(absolute("/"))}</link>`,
    `    <description>${escapeXml(config.description)}</description>`,
    `    <language>${escapeXml(config.lang)}</language>`,
    `    <lastBuildDate>${feedDate}</lastBuildDate>`,
    `    <generator>${escapeXml(config.repository?.name ?? config.title)}</generator>`,
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    ...entries,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}
