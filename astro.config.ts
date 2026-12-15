import path from "node:path";
import { fileURLToPath } from "node:url";
import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";
import siteConfig from "./site.config";
import { resolveBase } from "./src/config";
import { remarkAlerts } from "./src/markdown/alerts";
import { remarkRelativeLinks } from "./src/markdown/relative-links";

const rootDirectory = fileURLToPath(new URL(".", import.meta.url));
const docsRoot = path.join(rootDirectory, "docs");
const base = resolveBase(siteConfig);

export default defineConfig({
  site: siteConfig.origin,
  base,
  output: "static",
  trailingSlash: "always",
  prefetch: {
    prefetchAll: true,
    defaultStrategy: "viewport",
  },
  integrations: [react(), mdx()],
  markdown: {
    shikiConfig: {
      themes: {
        light: "github-light",
        dark: "github-dark",
      },
      defaultColor: false,
      wrap: true,
    },
    processor: unified({
      remarkPlugins: [
        remarkMath,
        remarkAlerts,
        [remarkRelativeLinks, { docsRoot, base }],
      ],
      rehypePlugins: [
        [
          rehypeKatex,
          {
            strict: false,
            trust: true,
          },
        ],
      ],
    }),
  },
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      dedupe: ["react", "react-dom"],
      alias: {
        "@": path.join(rootDirectory, "src"),
        "@components": path.join(rootDirectory, "src/components"),
        "@layouts": path.join(rootDirectory, "src/layouts"),
        "@lib": path.join(rootDirectory, "src/lib"),
        "@styles": path.join(rootDirectory, "src/styles"),
      },
    },
    ssr: {
      noExternal: ["@ui-sdk/react", "@ui-sdk/core"],
    },
  },
});
