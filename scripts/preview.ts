// Production preview: serve dist/client with the base-path redirects the
// old axum server did (root and bare base -> {base}/).
import { createServer } from "node:http";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dir, "..");
const output = path.join(root, "dist", "client");
const port = Number(process.env.PORT ?? 3000);

type SiteConfig = { site: { base: string } };
const config = (await import("../site.config")) as { default: SiteConfig };
const base = config.default.site.base;

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
};

createServer((req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${port}`);
  const pathname = url.pathname;

  if (pathname === "/" || pathname === base) {
    res.writeHead(302, { location: `${base}/` });
    res.end();
    return;
  }
  if (!pathname.startsWith(`${base}/`)) {
    writeNotFound(res, pathname);
    return;
  }

  const relative = decodeURIComponent(pathname.slice(base.length));
  let file = path.join(output, relative);
  if (relative.endsWith("/")) {
    file = path.join(file, "index.html");
  } else if (!fs.existsSync(file)) {
    // GitHub Pages style: directory routes without trailing slash -> 404
    if (fs.existsSync(path.join(file, "index.html"))) {
      res.writeHead(302, { location: `${pathname}/` });
      res.end();
      return;
    }
  }
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    writeNotFound(res, pathname);
    return;
  }
  res.writeHead(200, {
    "content-type": MIME[path.extname(file)] ?? "application/octet-stream",
  });
  fs.createReadStream(file).pipe(res);
}).listen(port, "127.0.0.1", () => {
  console.log(`preview on http://127.0.0.1:${port}${base}/`);
});

function writeNotFound(res: import("node:http").ServerResponse, pathname: string): void {
  const custom = path.join(output, "404.html");
  const fallback = fs.existsSync(custom) ? fs.readFileSync(custom) : Buffer.from("Page not found");
  res.writeHead(fs.existsSync(custom) ? 404 : 404, { "content-type": "text/html; charset=utf-8" });
  res.end(fallback);
  console.error(`404 ${pathname}`);
}
