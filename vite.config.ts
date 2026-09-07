import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import solid from "@solidjs/vite-plugin";

/**
 * Dev-only: style/ is a static copy inside public/assets, so edits to the
 * source CSS must be re-copied and the page reloaded. docs/** changes also
 * trigger a full reload (content is re-read per SSR request).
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
        if (filename?.toString().endsWith(".css")) {
          copyCss();
          server.ws.send({ type: "full-reload" });
        }
      });
      fs.watch(docsDir, { recursive: true }, () => {
        server.ws.send({ type: "full-reload" });
      });
    },
  };
}

export default defineConfig({
  base: "/DigitalImageProcessing.md/",
  plugins: [devAssetsSync(), solid({ start: true, ssr: true })],
});
