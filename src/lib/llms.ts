import type { DocumentGraph } from "./documents";
import type { SiteConfig } from "../config";
import { withBase } from "../config";

export function createLlmsIndex(
  graph: DocumentGraph,
  config: SiteConfig,
  base: string,
): string {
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
      return `- [${page.title}](${withBase(page.pathname, base)})${description}`;
    }),
    "",
    `- [Full course content](${withBase("/llms-full.txt", base)})`,
  ];

  return `${lines.join("\n")}\n`;
}

export function createLlmsFull(graph: DocumentGraph, config: SiteConfig): string {
  const sections = graph.orderedPages.map((page) => {
    const source = page.entry.body?.trim() ?? "";
    return [`# ${page.title}`, `Source: ${page.pathname}`, "", source].join("\n");
  });

  return `${[`# ${config.title}`, "", config.description, "", ...sections].join("\n\n")}\n`;
}
