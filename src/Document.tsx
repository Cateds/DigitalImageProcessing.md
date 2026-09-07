import type { ParentProps } from "solid-js";
import { HydrationScript } from "@solidjs/web";

import type { DocumentContext } from "./document-context";

export default function Document(props: ParentProps & { context: DocumentContext }) {
  const context = props.context;
  return (
    <html lang={context.language} data-site-base={context.base}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {context.description && <meta name="description" content={context.description} />}
        <meta name="theme-color" content="#4a7a7c" />
        <meta data-pagefind-meta="title" content={context.title.replace(/ \| .*$/, "")} />
        <link rel="canonical" href={context.canonical} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Serif+SC:wght@400;600;700&display=swap"
        />
        <link rel="stylesheet" href={context.stylesheet} />
        <link rel="stylesheet" href={context.katexStylesheet} />
        {context.pagefindStylesheet && <link rel="stylesheet" href={context.pagefindStylesheet} />}
        <script innerHTML={context.themeScript}></script>
        <HydrationScript />
        <title>{context.title}</title>
      </head>
      <body>
        {props.children}
        <script
          id="site-bootstrap"
          type="application/json"
          data-pagefind-ignore
          innerHTML={context.bootstrapJson}
        ></script>
        {/* The plugin rewrites this literal to the resolved client entry
            (dev: base-prefixed source URL, build: hashed asset). */}
        <script type="module" src="/src/entry-client.tsx" async></script>
        <script type="module" innerHTML={context.searchScript}></script>
      </body>
    </html>
  );
}
