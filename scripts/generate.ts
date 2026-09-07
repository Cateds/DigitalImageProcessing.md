// Static site generation: prerender every route through the built SSR
// handler, copy content assets, emit sitemap/llms/404/pagefind.
// Run after `bun run build`. Mirror of the previous output.rs.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import type { RenderedPage } from "../site/registry";
import { buildRegistry } from "../site/registry";
import { loadConfig } from "../site/schema";
import { notFoundHtml } from "../src/not-found";

const root = path.resolve(import.meta.dir, "..");
const config = loadConfig();
const registry = buildRegistry(root, config);
const output = path.join(root, "dist", "client");
const base = config.site.base;
const serverBundle = path.join(root, "dist", "server", "server.js");

if (!fs.existsSync(serverBundle)) {
  console.error("dist/server/server.js missing — run `bun run build` first");
  process.exit(1);
}

// The handler is a built artifact: warn when sources are newer.
const newestSource = newestMtime(path.join(root, "site"), path.join(root, "src"));
if (newestSource > fs.statSync(serverBundle).mtimeMs) {
  console.warn("site/src changed after the built bundle — run `bun run build` and regenerate");
}

// The vite build asserts it in CI; the cast is fine at runtime.
const { handleRequest } = (await import("../dist/server/server.js" as string)) as {
  handleRequest: (request: Request) => Promise<Response>;
};

fs.mkdirSync(output, { recursive: true });

let pages = 0;
for (const page of registry.pages) {
  const requestUrl = `http://localhost${base}${page.route === "/" ? "/" : page.route}`;
  const response = await handleRequest(
    new Request(requestUrl, { headers: { accept: "text/html" } }),
  );
  if (!response.ok) {
    throw new Error(`failed to render ${page.route}: HTTP ${response.status}`);
  }
  const html = await response.text();
  const destination = routeOutputPath(output, page.route);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, html);
  pages++;
}

let assets = 0;
for (const asset of registry.assets) {
  const source = path.join(registry.contentRoot, asset);
  const destination = path.join(output, asset);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
  assets++;
}

fs.writeFileSync(path.join(output, "sitemap.xml"), sitemap(config, registry.pages));
writeLlmsOutputs(output, registry.pages);
fs.writeFileSync(
  path.join(output, "404.html"),
  notFoundHtml(base, config.site.language, config.site.title),
);
fs.writeFileSync(path.join(output, ".nojekyll"), "");

execFileSync(
  path.join(root, "node_modules", ".bin", "pagefind"),
  ["--site", output, "--output-subdir", "pagefind", "--force-language", "zh"],
  { cwd: root, stdio: "inherit" },
);

console.log(`generated ${pages} pages and ${assets} assets in ${output}`);

function routeOutputPath(dir: string, route: string): string {
  if (route === "/") {
    return path.join(dir, "index.html");
  }
  return path.join(dir, route.replace(/^\/+|\/+$/g, ""), "index.html");
}

function canonicalUrl(route: string): string {
  const origin = config.site.origin.replace(/\/+$/, "");
  return route === "/" ? `${origin}${base}/` : `${origin}${base}${route}`;
}

function sitemap(_config: ReturnType<typeof loadConfig>, pages: RenderedPage[]): string {
  const entries = pages
    .map((page) => {
      const lastModified = page.metadata.updated
        ? `<lastmod>${xmlEscape(page.metadata.updated)}</lastmod>`
        : "";
      return `  <url><loc>${xmlEscape(canonicalUrl(page.route))}</loc>${lastModified}</url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

function writeLlmsOutputs(dir: string, pages: RenderedPage[]): void {
  for (const [file, content] of [
    ["llms.txt", llmsIndex(pages)],
    ["llms-full.txt", llmsFull(pages)],
  ] as const) {
    const candidate = path.join(dir, file);
    if (!config.outputs.llms) {
      if (fs.existsSync(candidate)) {
        fs.rmSync(candidate);
      }
      continue;
    }
    fs.writeFileSync(candidate, content);
  }
}

function llmsIndex(pages: RenderedPage[]): string {
  const links = pages
    .map((page) => `- [${page.metadata.title}](${canonicalUrl(page.route)})`)
    .join("\n");
  const description = pages[0]?.metadata.description ?? "";
  return `# ${config.site.title}\n\n${description}\n\n## Documents\n\n${links}\n`;
}

function llmsFull(pages: RenderedPage[]): string {
  const documents = pages
    .map(
      (page) =>
        `# ${page.metadata.title}\n\nCanonical: ${canonicalUrl(page.route)}\n\n${page.llmsMarkdown.trim()}`,
    )
    .join("\n\n---\n\n");
  return `# ${config.site.title}: Full Text\n\n${documents}\n`;
}

function xmlEscape(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function newestMtime(...dirs: string[]): number {
  let newest = 0;
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) {
      continue;
    }
    for (const entry of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) {
        continue;
      }
      const mtime = fs.statSync(path.join(entry.parentPath, entry.name)).mtimeMs;
      if (mtime > newest) {
        newest = mtime;
      }
    }
  }
  return newest;
}
