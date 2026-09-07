// Site configuration: site.config.ts at the repository root, validated with
// zod.
import path from "node:path";
import z from "zod";

import raw from "../site.config";

const navItemSchema = z
  .object({
    text: z.string().min(1),
    link: z.string().min(1),
    external: z.boolean().default(false),
  })
  .strict();

const sidebarSectionSchema = z
  .object({
    label: z.string().min(1),
    directory: z.string().min(1),
    items: z.array(z.string().min(1)).optional(),
  })
  .strict();

const siteConfigSchema = z
  .object({
    site: z
      .object({
        title: z.string().min(1),
        language: z.string().min(1),
        origin: z.string().regex(/^https:\/\//, "site.origin must use https"),
        base: z.string().min(1),
      })
      .strict(),
    content: z
      .object({
        root: z.string().min(1),
        exclude: z.array(z.string()).default([]),
      })
      .strict(),
    outputs: z
      .object({
        llms: z.boolean(),
      })
      .strict(),
    nav: z.array(navItemSchema).min(1, "at least one nav item is required"),
    sidebar: z.array(sidebarSectionSchema).default([]),
  })
  .strict();

export type SiteConfig = z.infer<typeof siteConfigSchema>;

export function normalizeBase(base: string): string {
  if (base.includes("?") || base.includes("#")) {
    throw new Error("site.base must not contain a query or fragment");
  }
  const normalized = `/${base.trim().replace(/^\/+|\/+$/g, "")}`;
  if (normalized === "/") {
    throw new Error("site.base must name the repository path");
  }
  return normalized;
}

function assertRelativePath(value: string, label: string): void {
  const parts = value.replace(/\\/g, "/").split("/");
  if (path.isAbsolute(value) || parts.includes("..")) {
    throw new Error(`${label} must be a repository-relative path without '..'`);
  }
}

function validate(config: SiteConfig): SiteConfig {
  assertRelativePath(config.content.root, "content.root");
  for (const item of config.nav) {
    if (item.external && !item.link.startsWith("https://")) {
      throw new Error("external nav links must use https");
    }
    if (!item.external && !item.link.startsWith("/")) {
      throw new Error("internal nav links must be root-relative");
    }
  }
  for (const section of config.sidebar) {
    assertRelativePath(section.directory, "sidebar directories");
    if (section.items?.some((item) => !item.endsWith(".md"))) {
      throw new Error("explicit sidebar items must be Markdown files");
    }
  }
  return config;
}

export function parseSiteConfig(input: unknown): SiteConfig {
  const config = siteConfigSchema.parse(input);
  return validate({
    ...config,
    site: { ...config.site, base: normalizeBase(config.site.base) },
  });
}

export function loadConfig(): SiteConfig {
  return parseSiteConfig(raw);
}
