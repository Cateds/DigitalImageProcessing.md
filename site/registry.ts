// Content registry: link catalog, rendered pages, sidebar, adjacent-page
// navigation. Mirror of the previous registry.rs.
import { execFileSync } from "node:child_process";
import path from "node:path";

import type { SiteConfig } from "./schema";
import { discover } from "./discover";
import { analyze, canonicalizeMarkdownLinks, render } from "./markdown/render";
import type { LinkCatalog } from "./markdown/rewrite";
import type { Heading, PageMetadata, PageRef, SidebarSection } from "./model";

export interface RenderedPage {
  route: string;
  sourcePath: string;
  relativePath: string;
  sourceMarkdown: string;
  llmsMarkdown: string;
  metadata: PageMetadata;
  html: string;
  headings: Heading[];
  outgoingLinks: string[];
  previous?: PageRef;
  next?: PageRef;
}

export interface ContentRegistry {
  pages: RenderedPage[];
  sidebar: SidebarSection[];
  assets: Set<string>;
  contentRoot: string;
}

export function pageRef(page: RenderedPage): PageRef {
  return { title: page.metadata.title, route: page.route };
}

export function buildRegistry(repoRoot: string, config: SiteConfig): ContentRegistry {
  const discovery = discover(repoRoot, config);
  const analyses = discovery.documents.map((document) =>
    analyze(document, latestUpdate(repoRoot, document.sourcePath)),
  );

  const routeBySource = new Map<string, string>();
  const headingsByRoute = new Map<string, Set<string>>();
  for (const [index, document] of discovery.documents.entries()) {
    if (routeBySource.has(document.relativePath)) {
      throw new Error(`duplicate content source: ${document.relativePath}`);
    }
    routeBySource.set(document.relativePath, document.route);
    const analysis = analyses[index]!;
    if (headingsByRoute.has(document.route)) {
      throw new Error(`duplicate route: ${document.route}`);
    }
    headingsByRoute.set(document.route, new Set(analysis.headings.map((heading) => heading.id)));
  }

  const catalog: LinkCatalog = {
    contentRoot: discovery.contentRoot,
    base: config.site.base,
    routeBySource,
    headingsByRoute,
  };

  const assets = new Set<string>();
  const pages: RenderedPage[] = discovery.documents.map((document, index) => {
    const analysis = analyses[index]!;
    const rendered = render(document, analysis, catalog);
    const llmsMarkdown = canonicalizeMarkdownLinks(document, catalog, config.site.origin);
    for (const asset of rendered.assets) {
      assets.add(asset);
    }
    return {
      route: document.route,
      sourcePath: document.sourcePath,
      relativePath: document.relativePath,
      sourceMarkdown: document.body,
      llmsMarkdown,
      metadata: analysis.metadata,
      html: rendered.html,
      headings: analysis.headings,
      outgoingLinks: rendered.outgoingLinks,
    };
  });

  const documentRefs = pages.slice(1).map(pageRef);
  for (const [index, page] of pages.slice(1).entries()) {
    page.previous = documentRefs[index - 1];
    page.next = documentRefs[index + 1];
  }

  const pageRefs = new Map(pages.map((page) => [page.relativePath, pageRef(page)]));
  const sidebar = discovery.sections.map((section) => {
    const items = section.documents.map((relative) => {
      const ref = pageRefs.get(relative);
      if (ref === undefined) {
        throw new Error(`missing page metadata for ${relative}`);
      }
      return ref;
    });
    return { label: section.label, items };
  });

  return { pages, sidebar, assets, contentRoot: discovery.contentRoot };
}

/** Last commit date (%cI) for a file, or undefined outside git or pre-commit. */
export function latestUpdate(repoRoot: string, sourcePath: string): string | undefined {
  const relative = path.relative(repoRoot, sourcePath);
  try {
    const stdout = execFileSync("git", ["log", "-1", "--format=%cI", "--", relative], {
      cwd: repoRoot,
      encoding: "utf8",
    });
    const timestamp = stdout.trim();
    return timestamp === "" ? undefined : timestamp;
  } catch {
    return undefined;
  }
}
