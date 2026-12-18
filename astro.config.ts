import path from "node:path";
import { fileURLToPath } from "node:url";
import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import type { AstroIntegration } from "astro";
import { defineConfig } from "astro/config";
import rehypeKatex from "rehype-katex";
import remarkDirective from "remark-directive";
import remarkMath from "remark-math";
import siteConfig from "./site.config";
import { resolveBase } from "./src/config";
import { remarkAlerts } from "./src/markdown/alerts";
import { remarkCopyLine } from "./src/markdown/copy-line";
import { remarkRelativeLinks } from "./src/markdown/relative-links";
import { syncMathImages } from "./src/lib/math-images";

const rootDirectory = fileURLToPath(new URL(".", import.meta.url));
const docsRoot = path.join(rootDirectory, "docs");
const base = resolveBase(siteConfig);

function mathImages(): AstroIntegration {
  return {
    name: "dip:math-images",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const count = await syncMathImages({
          contentDir: docsRoot,
          outDir: path.join(fileURLToPath(dir), "math"),
        });
        logger.info(`generated ${count} math SVG assets`);
      },
    },
  };
}

export default defineConfig({
  site: siteConfig.origin,
  base,
  output: "static",
  trailingSlash: "always",
  prefetch: {
    prefetchAll: true,
    defaultStrategy: "viewport",
  },
  integrations: [react(), mdx(), mathImages()],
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
        remarkDirective,
        remarkCopyLine,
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
