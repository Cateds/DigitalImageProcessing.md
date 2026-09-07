import type { ParentProps } from "solid-js";
import { HydrationScript } from "@solidjs/web";

export default function Document(props: ParentProps) {
  return (
    <html lang="zh-CN">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>DIP spike</title>
        <HydrationScript />
        {/* The plugin rewrites this literal to the resolved client entry
            (dev: base-prefixed source URL, build: hashed asset). */}
        <script type="module" src="/src/entry-client.tsx" async />
      </head>
      <body>{props.children}</body>
    </html>
  );
}
