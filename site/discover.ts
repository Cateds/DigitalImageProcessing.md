// Content discovery: markdown files under content.root -> ordered documents,
// sidebar sections, routes. Mirror of the previous discover.rs.
import fs from "node:fs";
import path from "node:path";
import z from "zod";
import * as yaml from "js-yaml";
import micromatch from "micromatch";

import type { SiteConfig } from "../site.config";

const heroActionSchema = z
  .object({
    text: z.string().min(1),
    link: z.string().min(1),
    icon: z.string().optional(),
    variant: z.string().optional(),
  })
  .strict();

const heroSchema = z
  .object({
    title: z.string().min(1),
    tagline: z.string().optional(),
    actions: z.array(heroActionSchema).default([]),
  })
  .strict();

const frontmatterSchema = z
  .object({
    title: z.string().optional(),
    description: z.string().optional(),
    template: z.string().optional(),
    hero: heroSchema.optional(),
  })
  .strict();

export type Frontmatter = z.infer<typeof frontmatterSchema>;

export interface SourceDocument {
  sourcePath: string;
  /** Path relative to content root, posix separators. */
  relativePath: string;
  route: string;
  original: string;
  body: string;
  frontmatter: Frontmatter;
}

export interface DiscoveredSection {
  label: string;
  documents: string[];
}

export interface Discovery {
  contentRoot: string;
  documents: SourceDocument[];
  sections: DiscoveredSection[];
}

export function discover(repoRoot: string, config: SiteConfig): Discovery {
  const contentRoot = path.join(repoRoot, config.content.root);
  if (!isDirectory(contentRoot)) {
    throw new Error(`content root does not exist: ${contentRoot}`);
  }
  const homePath = path.join(contentRoot, "index.md");
  if (!fs.existsSync(homePath)) {
    throw new Error(`missing homepage: ${homePath}`);
  }

  const exclusions = config.content.exclude.map((pattern) => micromatch.matcher(pattern));
  const orderedPaths: string[] = ["index.md"];
  const membership = new Map<string, string>();
  const sections: DiscoveredSection[] = [];

  for (const section of config.sidebar) {
    const directory = cleanRelative(section.directory);
    const sectionDirectory = path.join(contentRoot, directory);
    let sectionPaths: string[];
    if (section.items) {
      if (!isDirectory(sectionDirectory)) {
        throw new Error(`sidebar directory does not exist: ${sectionDirectory}`);
      }
      sectionPaths = section.items.map((item) => cleanRelative(path.join(directory, item)));
    } else {
      if (!isDirectory(sectionDirectory)) {
        continue;
      }
      sectionPaths = fs
        .readdirSync(sectionDirectory, { withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
        .map((entry) => pathSlash(path.join(directory, entry.name)));
      sectionPaths.sort(naturalCompare);
    }

    if (sectionPaths.length === 0) {
      throw new Error(`sidebar section '${section.label}' contains no pages`);
    }
    for (const relative of sectionPaths) {
      const fullPath = path.join(contentRoot, relative);
      if (!fs.existsSync(fullPath)) {
        throw new Error(`sidebar item does not exist: ${fullPath}`);
      }
      if (!relative.endsWith(".md")) {
        throw new Error(`sidebar item is not Markdown: ${relative}`);
      }
      const previous = membership.get(relative);
      if (previous !== undefined) {
        throw new Error(`${relative} belongs to both '${previous}' and '${section.label}'`);
      }
      membership.set(relative, section.label);
    }
    orderedPaths.push(...sectionPaths);
    sections.push({ label: section.label, documents: sectionPaths });
  }

  for (const file of walkMarkdown(contentRoot)) {
    const relative = pathSlash(path.relative(contentRoot, file));
    if (relative === "index.md" || exclusions.some((match) => match(relative))) {
      continue;
    }
    if (!membership.has(relative)) {
      throw new Error(`orphan content page is not in the sidebar: ${relative}`);
    }
  }

  const documents = orderedPaths.map((relativePath) => readDocument(contentRoot, relativePath));
  return { contentRoot, documents, sections };
}

function readDocument(contentRoot: string, relativePath: string): SourceDocument {
  const sourcePath = path.join(contentRoot, relativePath);
  const original = fs.readFileSync(sourcePath, "utf8");
  const { frontmatter, body } = parseFrontmatter(original);
  return {
    sourcePath,
    relativePath,
    route: routeForSource(relativePath),
    original,
    body,
    frontmatter,
  };
}

export function parseFrontmatter(source: string): {
  frontmatter: Frontmatter;
  body: string;
} {
  const normalized = source.startsWith("\uFEFF") ? source.slice(1) : source;
  const lines = normalized.split(/\r?\n/);
  if (lines[0] !== "---") {
    return { frontmatter: {}, body: normalized };
  }

  const yamlLines: string[] = [];
  let bodyStart = -1;
  for (let index = 1; index < lines.length; index++) {
    const line = lines[index]!;
    if (line === "---") {
      bodyStart = index + 1;
      break;
    }
    yamlLines.push(line);
  }
  if (bodyStart === -1) {
    throw new Error("frontmatter has no closing delimiter");
  }

  let data: unknown;
  try {
    data = yaml.load(yamlLines.join("\n")) ?? {};
  } catch (error) {
    throw new Error(`invalid YAML: ${(error as Error).message}`);
  }
  let frontmatter: Frontmatter;
  try {
    frontmatter = frontmatterSchema.parse(data);
  } catch (error) {
    throw new Error(`invalid frontmatter: ${(error as Error).message}`);
  }
  return {
    frontmatter,
    body: lines.slice(bodyStart).join("\n"),
  };
}

export function routeForSource(relative: string): string {
  const cleaned = cleanRelative(relative);
  if (cleaned === "index.md") {
    return "/";
  }
  if (!cleaned.endsWith(".md")) {
    throw new Error(`content source must have an .md extension: ${cleaned}`);
  }
  return `/${cleaned.slice(0, -3)}/`;
}

export function pathSlash(value: string): string {
  return value.split(path.sep).join("/");
}

/** Natural sort: numeric runs compare as numbers, otherwise case-insensitive. */
export function naturalCompare(left: string, right: string): number {
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    const a = asciiLower(left.charCodeAt(i));
    const b = asciiLower(right.charCodeAt(j));
    if (isAsciiDigit(a) && isAsciiDigit(b)) {
      let leftNumber = 0;
      let rightNumber = 0;
      while (i < left.length && isAsciiDigit(left.charCodeAt(i))) {
        leftNumber = leftNumber * 10 + (left.charCodeAt(i) - 48);
        i++;
      }
      while (j < right.length && isAsciiDigit(right.charCodeAt(j))) {
        rightNumber = rightNumber * 10 + (right.charCodeAt(j) - 48);
        j++;
      }
      if (leftNumber !== rightNumber) {
        return leftNumber - rightNumber;
      }
      continue;
    }
    i++;
    j++;
    if (a !== b) {
      return a - b;
    }
  }
  return left.length - i - (right.length - j);
}

function asciiLower(code: number): number {
  return code >= 65 && code <= 90 ? code + 32 : code;
}

function isAsciiDigit(code: number): boolean {
  return code >= 48 && code <= 57;
}

function cleanRelative(value: string): string {
  const parts = value.replace(/\\/g, "/").split("/");
  if (path.isAbsolute(value) || parts.includes("..")) {
    throw new Error(`path escapes the content root: ${value}`);
  }
  const clean = parts.filter((part) => part !== "" && part !== ".");
  if (clean.length === 0) {
    throw new Error("path must not be empty");
  }
  return clean.join("/");
}

function isDirectory(value: string): boolean {
  return fs.statSync(value, { throwIfNoEntry: false })?.isDirectory() ?? false;
}

function walkMarkdown(directory: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkMarkdown(full));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(full);
    }
  }
  return files;
}
