import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import solid from "@solidjs/vite-plugin";

/**
 * Dev-only sync:
 * - docs/** changes broadcast "dip:content-updated"; the client re-fetches
 *   the current page and swaps the article in place (no full reload).
 * - style/main.css is served to the client through the module graph (instant
 *   HMR); this watcher only refreshes the production static copy.
 */
function devAssetsSync(): Plugin {
  return {
    name: "dev-assets-sync",
    configureServer(server) {
      const root = process.cwd();
      const styleDir = path.join(root, "style");
      const docsDir = path.join(root, "docs");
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
      fs.watch(docsDir, { recursive: true }, () => {
        server.ws.send({ type: "custom", event: "dip:content-updated" });
      });
    },
  };
}

export default defineConfig({
  base: "/DigitalImageProcessing.md/",
  plugins: [devAssetsSync(), solid({ start: true, ssr: true })],
});
