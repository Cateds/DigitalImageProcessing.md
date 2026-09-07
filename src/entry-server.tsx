// Server entry: load site config + content registry per request, render the
// full document with the page data embedded (bootstrap JSON + article HTML).
import { renderToString } from "@solidjs/web";

import type { SiteBootstrap } from "../site/model";
import { buildRegistry } from "../site/registry";
import { loadConfig } from "../site/schema";
import App from "./App";
import Document from "./Document";
import { documentContext } from "./document-context";

export function render(request: Request): string | Response {
  const config = loadConfig();
  const registry = buildRegistry(process.cwd(), config);
  const route = routeForPath(config.site.base, new URL(request.url).pathname);
  const page = route === undefined ? undefined : registry.pages.find((p) => p.route === route);
  if (page === undefined) {
    return notFound(config.site.base, config.site.language, config.site.title);
  }

  const bootstrap: SiteBootstrap = {
    base: config.site.base,
    site: { title: config.site.title, language: config.site.language, origin: config.site.origin },
    nav: config.nav.map((item) => ({
      text: item.text,
      link: item.link,
      external: item.external,
    })),
    sidebar: registry.sidebar,
    page: {
      route: page.route,
      metadata: page.metadata,
      headings: page.headings,
      previous: page.previous,
      next: page.next,
    },
  };
  const context = documentContext(bootstrap, { dev: import.meta.env.DEV });
  const html = renderToString(() => (
    <Document context={context}>
      <App bootstrap={bootstrap} articleHtml={page.html} />
    </Document>
  ));
  return html;
}

function routeForPath(base: string, pathname: string): string | undefined {
  if (pathname === base) {
    return "/";
  }
  const prefix = `${base}/`;
  if (!pathname.startsWith(prefix)) {
    return undefined;
  }
  const rest = pathname.slice(prefix.length);
  if (rest === "") {
    return "/";
  }
  return `/${rest.replace(/\/+$/, "")}/`;
}

function notFound(base: string, language: string, title: string): Response {
  const html = `<!doctype html><html lang="${language}" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | ${title}</title><link rel="stylesheet" href="${base}/assets/main.css"></head><body><main class="not-found"><p class="hero-eyebrow">404</p><h1>Page not found</h1><p>The requested note does not exist.</p><a class="button button-primary" href="${base}/">Return home</a></main></body></html>`;
  return new Response(html, {
    status: 404,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
