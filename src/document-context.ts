// Shared page-document context, computed identically on server (entry-server)
// and client (entry-client) so hydration matches.
import themeInline from "./client/theme-inline.js?raw";

import type { SiteBootstrap } from "../site/model";

export interface DocumentContext {
  base: string;
  language: string;
  /** Full <title>: "page | site". */
  title: string;
  description?: string;
  canonical: string;
  bootstrapJson: string;
  /** Production static stylesheets (dev injects them via the client bundle). */
  stylesheet?: string;
  katexStylesheet?: string;
  pagefindStylesheet?: string;
  themeScript: string;
}

export function documentContext(
  bootstrap: SiteBootstrap,
  options: { dev: boolean },
): DocumentContext {
  const { base, site, page } = bootstrap;
  const route = page.route;
  const canonical = `${site.origin.replace(/\/+$/, "")}${
    route === "/" ? `${base}/` : `${base}${route}`
  }`;
  const bootstrapJson = JSON.stringify(bootstrap).replaceAll("<", "\\u003c");
  return {
    base,
    language: site.language,
    title: `${page.metadata.title} | ${site.title}`,
    description: page.metadata.description,
    canonical,
    bootstrapJson,
    stylesheet: options.dev ? undefined : `${base}/assets/main.css`,
    katexStylesheet: options.dev ? undefined : `${base}/assets/katex/katex.min.css`,
    pagefindStylesheet: options.dev ? undefined : `${base}/pagefind/pagefind-ui.css`,
    themeScript: themeInline,
  };
}
