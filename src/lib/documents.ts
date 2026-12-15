import path from "node:path";
import { execFileSync } from "node:child_process";
import type { CollectionEntry } from "astro:content";
import type { SidebarEntry, SidebarGroup, SiteConfig } from "../config";
import { documentIdToPathname, documentIdToRoute, normalizeDocumentId } from "./routes";

export type DocsEntry = CollectionEntry<"docs">;

export interface DocumentPage {
  id: string;
  route: string;
  pathname: string;
  title: string;
  entry: DocsEntry;
  wordCount: number;
  readingMinutes: number;
  lastUpdated?: Date;
}

export interface ResolvedSidebarPage {
  type: "page";
  page: DocumentPage;
  label: string;
}

export interface ResolvedSidebarGroup {
  type: "group";
  label: string;
  description?: string;
  collapsed: boolean;
  items: ResolvedSidebarNode[];
}

export type ResolvedSidebarNode = ResolvedSidebarPage | ResolvedSidebarGroup;

export interface DocumentGraph {
  pages: DocumentPage[];
  pagesById: Map<string, DocumentPage>;
  sidebar: ResolvedSidebarNode[];
  orderedPages: DocumentPage[];
}

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
const gitDateCache = new Map<string, Date | undefined>();

export function createDocumentGraph(entries: DocsEntry[], config: SiteConfig): DocumentGraph {
  const pages = entries.map(toDocumentPage);
  const pagesById = new Map(pages.map((page) => [page.id, page]));
  const sidebar = resolveSidebar(config.sidebar, pagesById);
  const orderedPages = flattenSidebar(sidebar);

  return { pages, pagesById, sidebar, orderedPages };
}

export function findAdjacentPages(
  orderedPages: DocumentPage[],
  currentId: string,
): { previous?: DocumentPage; next?: DocumentPage } {
  const index = orderedPages.findIndex((page) => page.id === currentId);
  if (index === -1) return {};

  return {
    ...(index > 0 && orderedPages[index - 1]
      ? { previous: orderedPages[index - 1] }
      : {}),
    ...(index < orderedPages.length - 1 && orderedPages[index + 1]
      ? { next: orderedPages[index + 1] }
      : {}),
  };
}

function toDocumentPage(entry: DocsEntry): DocumentPage {
  const firstHeading = extractFirstH1(entry.body ?? "");
  const fallback = entry.id.split("/").pop() ?? "Untitled";
  const title = entry.data.title ?? firstHeading ?? fallback;

  const id = normalizeDocumentId(entry.id);
  const lastUpdated = entry.filePath ? gitLastUpdated(entry.filePath) : undefined;
  const { wordCount, readingMinutes } = getReadingStats(entry.body ?? "");

  return {
    id,
    route: documentIdToRoute(id),
    pathname: documentIdToPathname(id),
    title,
    entry,
    wordCount,
    readingMinutes,
    ...(lastUpdated ? { lastUpdated } : {}),
  };
}

function getReadingStats(source: string): { wordCount: number; readingMinutes: number } {
  const text = source
    .replace(/^---[\s\S]*?---/, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/<[^>]+>/g, " ");
  const words = text.match(/[\u3400-\u9fff]|[a-zA-Z0-9_-]+/g) ?? [];
  const wordCount = words.length;
  return { wordCount, readingMinutes: Math.max(1, Math.ceil(wordCount / 280)) };
}

function resolveSidebar(
  entries: SidebarEntry[],
  pagesById: Map<string, DocumentPage>,
): ResolvedSidebarNode[] {
  const claimed = new Set<string>();
  return entries.flatMap((entry) => resolveSidebarEntry(entry, pagesById, claimed));
}

function resolveSidebarEntry(
  entry: SidebarEntry,
  pagesById: Map<string, DocumentPage>,
  claimed: Set<string>,
): ResolvedSidebarNode[] {
  if (typeof entry === "string") {
    const page = requirePage(entry, pagesById);
    if (page.entry.data.sidebar?.hidden) return [];
    claimPage(page, claimed);
    return [{ type: "page", page, label: page.entry.data.sidebar?.label ?? page.title }];
  }

  const items: ResolvedSidebarNode[] = [];
  for (const child of entry.items ?? []) {
    items.push(...resolveSidebarEntry(child, pagesById, claimed));
  }
  if (entry.autogenerate) {
    items.push(...autogenerate(entry, pagesById, claimed));
  }

  return [
    {
      type: "group",
      label: entry.label,
      ...(entry.description ? { description: entry.description } : {}),
      collapsed: entry.collapsed ?? false,
      items,
    },
  ];
}

function autogenerate(
  group: SidebarGroup,
  pagesById: Map<string, DocumentPage>,
  claimed: Set<string>,
): ResolvedSidebarPage[] {
  const directory = normalizeDocumentId(group.autogenerate?.directory ?? "").replace(/\/$/, "");
  const prefix = directory ? `${directory}/` : "";

  return [...pagesById.values()]
    .filter((page) => page.id.startsWith(prefix) && !page.entry.data.sidebar?.hidden)
    .sort((left, right) => {
      const leftOrder = left.entry.data.sidebar?.order;
      const rightOrder = right.entry.data.sidebar?.order;
      if (leftOrder !== undefined || rightOrder !== undefined) {
        return (leftOrder ?? Number.MAX_SAFE_INTEGER) - (rightOrder ?? Number.MAX_SAFE_INTEGER);
      }
      return collator.compare(left.id, right.id);
    })
    .map((page) => {
      claimPage(page, claimed);
      return {
        type: "page" as const,
        page,
        label: page.entry.data.sidebar?.label ?? page.title,
      };
    });
}

function requirePage(value: string, pagesById: Map<string, DocumentPage>): DocumentPage {
  const id = normalizeDocumentId(value);
  for (const candidate of [id, `${id}/index`]) {
    const page = pagesById.get(candidate);
    if (page) return page;
  }
  throw new Error(`Sidebar references a document that does not exist: ${value}`);
}

function claimPage(page: DocumentPage, claimed: Set<string>): void {
  if (claimed.has(page.id)) throw new Error(`Sidebar includes "${page.id}" more than once.`);
  claimed.add(page.id);
}

function flattenSidebar(nodes: ResolvedSidebarNode[]): DocumentPage[] {
  return nodes.flatMap((node) =>
    node.type === "page" ? [node.page] : flattenSidebar(node.items),
  );
}

function extractFirstH1(source: string): string | undefined {
  let inFence = false;
  for (const line of source.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = /^#\s+(.+?)\s*$/.exec(line);
    if (!match?.[1]) continue;
    return match[1]
      .replace(/\s+\{#[^}]+\}\s*$/, "")
      .replace(/[*_`~]/g, "")
      .trim();
  }
  return undefined;
}

function gitLastUpdated(filePath: string): Date | undefined {
  const absolutePath = path.resolve(filePath);
  if (gitDateCache.has(absolutePath)) return gitDateCache.get(absolutePath);

  try {
    const repositoryPath = path.relative(process.cwd(), absolutePath);
    const value = execFileSync("git", ["log", "-1", "--format=%cI", "--", repositoryPath], {
      cwd: process.cwd(),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    const date = value ? new Date(value) : undefined;
    const result = date && !Number.isNaN(date.valueOf()) ? date : undefined;
    gitDateCache.set(absolutePath, result);
    return result;
  } catch {
    gitDateCache.set(absolutePath, undefined);
    return undefined;
  }
}
