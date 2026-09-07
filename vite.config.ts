import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import solid from "@solidjs/vite-plugin";

/**
 * Dev-only sync + content asset serving:
 * - docs/** changes broadcast "dip:content-updated"; the client re-fetches
 *   the current page and swaps the article in place (no full reload).
 * - style/main.css is served to the client through the module graph (instant
 *   HMR); this watcher only refreshes the production static copy.
 * - blog assets live under docs/ (e.g. lectures/lec1.assets/image.png) and
 *   are rewritten to {base}/<relative>; serve them from the content root.
 */
function devAssetsSync(): Plugin {
  return {
    name: "dev-assets-sync",
    configureServer(server) {
      const root = process.cwd();
      const styleDir = path.join(root, "style");
      const docsDir = path.join(root, "docs");
      const base = server.config.base;

      const copyCss = () => {
        fs.copyFileSync(
          path.join(styleDir, "main.css"),
          path.join(root, "public", "assets", "main.css"),
        );
      };
      fs.watch(styleDir, { recursive: true }, (_event, filename) => {
        if (!filename?.toString().endsWith(".css")) {
          return;
        }
        copyCss();
      });
      fs.watch(docsDir, { recursive: true }, (_event, filename) => {
        console.log("[dev] content change:", filename?.toString() ?? "?");
        server.ws.send({ type: "custom", event: "dip:content-updated" });
      });

      server.middlewares.use((req, res, next) => {
        if (req.url === undefined) {
          return next();
        }
        const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
        if (!pathname.startsWith(base) || pathname.endsWith("/")) {
          return next();
        }
        const relative = pathname.slice(base.length);
        if (relative === "" || relative.split("/").includes("..")) {
          return next();
        }
        const file = path.join(docsDir, relative);
        if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
          return next();
        }
        const type = mimeOf(file);
        res.setHeader("content-type", type);
        fs.createReadStream(file).pipe(res);
        return undefined;
      });
    },
  };
}

function mimeOf(file: string): string {
  switch (path.extname(file).toLowerCase()) {
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".gif":
      return "image/gif";
    case ".svg":
      return "image/svg+xml";
    case ".webp":
      return "image/webp";
    default:
      return "application/octet-stream";
  }
}

export default defineConfig({
  base: "/DigitalImageProcessing.md/",
  plugins: [devAssetsSync(), solid({ start: true, ssr: true })],
});
