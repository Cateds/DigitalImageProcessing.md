// Client entry: read the embedded bootstrap + article from the DOM, then
// hydrate the exact tree the server rendered.
import { hydrate } from "@solidjs/web";

import type { SiteBootstrap } from "../site/model";
import App from "./App";
import "./client/dev-content";
import { installSearch } from "./client/search";
import Document from "./Document";
import { documentContext } from "./document-context";

// Dev: CSS comes through the module graph (instant HMR, state preserved).
// Production links the static copies in the head instead.
if (import.meta.env.DEV) {
  void import("../style/main.css");
  void import("katex/dist/katex.min.css");
}

const bootstrap = JSON.parse(
  document.getElementById("site-bootstrap")?.textContent ?? "{}",
) as SiteBootstrap;
const articleHtml = document.getElementById("doc-article-body")?.innerHTML ?? "";
const context = documentContext(bootstrap, { dev: import.meta.env.DEV });

installSearch(bootstrap.base, !import.meta.env.DEV);

hydrate(
  () => (
    <Document context={context}>
      <App bootstrap={bootstrap} articleHtml={articleHtml} />
    </Document>
  ),
  document,
);
