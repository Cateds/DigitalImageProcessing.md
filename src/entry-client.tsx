// Client entry: read the embedded bootstrap + article from the DOM, then
// hydrate the exact tree the server rendered.
import { hydrate } from "@solidjs/web";

import type { SiteBootstrap } from "../site/model";
import App from "./App";
import Document from "./Document";
import { documentContext } from "./document-context";

const bootstrap = JSON.parse(
  document.getElementById("site-bootstrap")?.textContent ?? "{}",
) as SiteBootstrap;
const articleHtml = document.getElementById("doc-article-body")?.innerHTML ?? "";
const context = documentContext(bootstrap, { dev: import.meta.env.DEV });

hydrate(
  () => (
    <Document context={context}>
      <App bootstrap={bootstrap} articleHtml={articleHtml} />
    </Document>
  ),
  document,
);
