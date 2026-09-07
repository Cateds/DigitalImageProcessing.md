// Dev-only: complete content hot updates. The dev server broadcasts
// "dip:content-updated" when docs/** change; we re-fetch the current page
// and repaint the whole shell (sidebar/nav from the fresh bootstrap) plus the
// article in place — scroll, theme, and drawer state survive. If the current
// page was renamed/removed we fall back to a full reload.
// Tree-shaken from production builds (import.meta.hot is replaced).
import { flush } from "solid-js";

import type { PageBootstrap, SiteBootstrap } from "../../site/model";
import { refreshScrollspy } from "./scrollspy";

type Shell = {
  site: SiteBootstrap["site"];
  nav: SiteBootstrap["nav"];
  sidebar: SiteBootstrap["sidebar"];
};

export interface ContentUpdateOptions {
  initialRoute: string;
  setPage: (page: PageBootstrap) => void;
  setArticleHtml: (html: string) => void;
  setShell: (shell: Shell) => void;
}

let currentRoute = "/";

export function installContentUpdates(options: ContentUpdateOptions): void {
  currentRoute = options.initialRoute;
  if (import.meta.hot) {
    import.meta.hot.on("dip:content-updated", () => {
      void refreshCurrentPage(options);
    });
  }
}

async function refreshCurrentPage(options: ContentUpdateOptions): Promise<void> {
  try {
    const response = await fetch(location.href, {
      headers: { accept: "text/html" },
    });
    if (!response.ok) {
      window.location.reload();
      return;
    }
    const html = await response.text();
    const parsed = new DOMParser().parseFromString(html, "text/html");
    const bootstrapScript = parsed.getElementById("site-bootstrap");
    if (bootstrapScript?.textContent == null) {
      window.location.reload();
      return;
    }
    const bootstrap = JSON.parse(bootstrapScript.textContent) as SiteBootstrap;
    if (bootstrap.page.route !== currentRoute) {
      // The open page was renamed or removed; a full reload is needed.
      window.location.reload();
      return;
    }
    const article = parsed.getElementById("doc-article-body")?.innerHTML;
    if (article === undefined) {
      window.location.reload();
      return;
    }
    currentRoute = bootstrap.page.route;
    options.setShell({
      site: bootstrap.site,
      nav: bootstrap.nav,
      sidebar: bootstrap.sidebar,
    });
    options.setPage(bootstrap.page);
    options.setArticleHtml(article);
    flush();
    document.title = `${bootstrap.page.metadata.title} | ${bootstrap.site.title}`;
    refreshScrollspy();
  } catch (error) {
    console.warn("content refresh failed", error);
  }
}
