/**
 * 把整个 DIP.md Astro 站点打印成一份 PDF。
 *
 * 流程：
 *   构建站点 (dist/) → 按 docs/ 侧边栏顺序收集页面 → 启动本地静态服务器
 *   → 用无头 Chromium 抓取每页 .dip-prose 正文 → 合成带封面和目录的单页 HTML
 *   → 按 A4 双栏打印导出到 pdf-output/DIP.pdf。
 *
 * 用法：
 *   bun run export-pdf              # 先构建再导出
 *   bun run export-pdf --skip-build # 复用已有 dist/
 */
import { execFileSync } from "node:child_process";
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "playwright";
import { buildHtml, type ArticleData } from "./pdf/build-html";
import {
  AUTHOR_NAME,
  AUTHOR_URL,
  BUILD_DIR,
  GITHUB_URL,
  LICENSE_URL,
  OUTPUT_DIR,
  OUTPUT_FILE,
  PDF_PARTS,
  SITE_KICKER,
  SITE_SUBTITLE,
  SITE_TITLE,
  SITE_URL,
  SKIP_PAGES,
  partIndexOf,
  partLabelOf,
} from "./pdf/config";
import { rewriteInternalLinks } from "./pdf/rewrite-links";

const CONCURRENCY = 4;

const ROOT = path.resolve(BUILD_DIR);
const DOCS_DIR = path.resolve("docs");
const OUTPUT_PATH = path.resolve(OUTPUT_DIR, OUTPUT_FILE);

// A4 去掉左右各 2cm 页边距后的打印区宽度（CSS px，1in = 96px）
const PRINTABLE_WIDTH = Math.round(((21 - 2 - 2) / 2.54) * 96);

const SKIP_BUILD = process.argv.includes("--skip-build");
const CI = process.env.CI === "true";
const TAG = process.env.RELEASE_TAG?.trim() || latestTag();

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".pdf": "application/pdf",
};

function latestTag(): string {
  try {
    return (
      execFileSync("git", ["tag", "--sort=-version:refname"], {
        cwd: process.cwd(),
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      })
        .split(/\r?\n/)
        .map((tag) => tag.trim())
        .find(Boolean) ?? ""
    );
  } catch {
    return "";
  }
}

interface Task {
  requestPath: string;
  pagePath: string;
  order: number;
}

/** 读取 docs/ 下所有 Markdown 的 sidebar.order，生成有序路由列表 */
function discoverDocTasks(): Task[] {
  const dirs = ["lectures", "papers"];
  const rawItems: Array<{ pagePath: string; dirIndex: number; order: number; slug: string }> = [];

  dirs.forEach((dir, dirIndex) => {
    const fullDir = path.join(DOCS_DIR, dir);
    if (!existsSync(fullDir)) return;

    for (const entry of readdirSync(fullDir)) {
      if (!/\.mdx?$/i.test(entry)) continue;
      const slug = entry.replace(/\.mdx?$/i, "");
      const pagePath = `/${dir}/${slug}`;
      if (SKIP_PAGES.has(pagePath)) continue;

      const htmlPath = path.join(ROOT, dir, slug, "index.html");
      if (!existsSync(htmlPath)) {
        console.log(`   ⚠ 跳过（dist 中找不到页面）: ${pagePath}`);
        continue;
      }

      const md = readFileSync(path.join(fullDir, entry), "utf8");
      const orderMatch = md.match(/order:\s*(\d+)/);
      const order = orderMatch ? Number(orderMatch[1]) : 999;

      rawItems.push({ pagePath, dirIndex, order, slug });
    }
  });

  rawItems.sort((a, b) => a.dirIndex - b.dirIndex || a.order - b.order || a.slug.localeCompare(b.slug));

  return rawItems.map((item, idx) => ({
    requestPath: `${item.pagePath}/`,
    pagePath: item.pagePath,
    order: idx,
  }));
}

/** 极简静态服务器：支持 Astro clean URL */
function createStaticServer() {
  return http.createServer((request, response) => {
    try {
      const url = new URL(request.url ?? "/", "http://localhost");
      const pathname = decodeURIComponent(url.pathname);
      let filePath = path.resolve(ROOT, `.${pathname}`);

      if (filePath !== ROOT && !filePath.startsWith(`${ROOT}${path.sep}`)) {
        response.statusCode = 403;
        response.end("Forbidden");
        return;
      }

      if (existsSync(filePath) && statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, "index.html");
      }
      if (!existsSync(filePath) && existsSync(`${filePath}.html`)) {
        filePath = `${filePath}.html`;
      }
      if (!existsSync(filePath) || !statSync(filePath).isFile()) {
        response.statusCode = 404;
        response.end("Not found");
        return;
      }

      response.setHeader(
        "Content-Type",
        MIME_TYPES[path.extname(filePath).toLowerCase()] ?? "application/octet-stream",
      );
      response.setHeader("Cache-Control", "no-store");
      createReadStream(filePath).pipe(response);
    } catch {
      response.statusCode = 500;
      response.end("Internal error");
    }
  });
}

async function main() {
  if (!SKIP_BUILD) {
    console.log("[1/5] Building Astro site...");
    execFileSync(process.execPath, ["run", "build:astro"], {
      stdio: "inherit",
      cwd: process.cwd(),
      env: { ...process.env, ASTRO_DEPLOY_TARGET: "" },
    });
  } else {
    console.log("[1/5] Build skipped (reusing dist/)");
  }
  console.log(`   Release tag: ${TAG || "(none)"}`);

  if (!existsSync(ROOT)) {
    console.error("❌ 找不到 dist/ 目录，请先运行 bun run build。");
    process.exit(1);
  }

  console.log("[2/5] Discovering pages...");
  const tasks = discoverDocTasks();
  if (tasks.length === 0) {
    console.error("❌ dist/ 中没有找到可导出的文档页面。");
    process.exit(1);
  }
  console.log(`   Found ${tasks.length} content pages.`);

  const server = createStaticServer();
  const port = await new Promise<number>((resolve, reject) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (address && typeof address === "object") resolve(address.port);
      else reject(new Error("Failed to get server port"));
    });
    server.on("error", reject);
  });
  const origin = `http://127.0.0.1:${port}`;
  console.log(`[3/5] Local server started on ${origin}`);

  console.log(`[4/5] Extracting page content (${CONCURRENCY} workers)...`);
  const browser = await chromium.launch({
    args: CI ? ["--no-sandbox", "--disable-setuid-sandbox"] : [],
  });

  interface ScrapedArticle {
    path: string;
    title: string;
    content: string;
    order: number;
  }

  const scraped: ScrapedArticle[] = [];

  try {
    const queue = tasks.slice();
    let done = 0;

    async function scrapeWorker(workerId: number) {
      let task: Task | undefined;
      while ((task = queue.shift())) {
        done += 1;
        const label = `[${String(done).padStart(2, "0")}/${tasks.length}] W${workerId}`;
        const page = await browser.newPage();

        try {
          await page.goto(`${origin}${task.requestPath}`, {
            waitUntil: "networkidle",
            timeout: 30_000,
          });
          await page.evaluate(() => document.fonts.ready.then(() => undefined));

          const data = await page.evaluate(() => {
            const article = document.querySelector<HTMLElement>(".dip-prose");
            if (!article) return null;

            const clone = article.cloneNode(true) as HTMLElement;
            clone.querySelectorAll("script, style, button").forEach((el) => el.remove());

            // 嵌套折叠块在 PDF 里全部展开
            clone.querySelectorAll("details").forEach((el) => {
              el.setAttribute("open", "");
            });

            // 规范化图片路径
            clone.querySelectorAll("img").forEach((image) => {
              const src = image.getAttribute("src");
              if (src && !/^(?:https?:|data:)/i.test(src)) {
                try {
                  const srcPath = new URL(src, document.baseURI).pathname;
                  image.setAttribute("src", srcPath);
                } catch {
                  // 保留原值
                }
              }
              image.removeAttribute("loading");
              image.removeAttribute("decoding");
            });

            const h1 = clone.querySelector("h1");
            const title = h1?.textContent ?? document.title.split(" · ")[0] ?? "";
            h1?.remove();

            // 独立图片包装为 figure 防止跨栏裁切
            clone.querySelectorAll("p").forEach((paragraph) => {
              const images = paragraph.querySelectorAll("img");
              if (images.length !== 1 || paragraph.children.length !== 1) return;
              if (paragraph.textContent?.trim()) return;
              const figure = document.createElement("figure");
              figure.className = "pdf-image";
              figure.append(images[0]);
              paragraph.replaceWith(figure);
            });

            return {
              title: title.replace(/[\u200B-\u200D\uFEFF]/g, "").trim(),
              content: clone.innerHTML,
            };
          });

          if (data?.content) {
            scraped.push({
              path: task.pagePath,
              title: data.title,
              content: data.content,
              order: task.order,
            });
            console.log(`${label} ${task.pagePath} ✓`);
          } else {
            console.log(`${label} ${task.pagePath} (empty)`);
          }
        } catch (error) {
          console.log(`${label} ${task.pagePath} ✗ ${(error as Error).message}`);
        } finally {
          await page.close();
        }
      }
    }

    await Promise.all(Array.from({ length: CONCURRENCY }, (_, index) => scrapeWorker(index + 1)));
    console.log(`\n   Extracted ${scraped.length}/${tasks.length} articles.`);

    scraped.sort((a, b) => {
      const partA = partIndexOf(a.path);
      const partB = partIndexOf(b.path);
      const normA = partA === -1 ? PDF_PARTS.length : partA;
      const normB = partB === -1 ? PDF_PARTS.length : partB;
      return normA - normB || a.order - b.order;
    });

    const articles: ArticleData[] = scraped.map((article) => ({
      path: article.path,
      title: article.title,
      content: article.content,
      part: partLabelOf(article.path),
    }));

    rewriteInternalLinks(articles);

    console.log("[5/5] Generating PDF...");
    const astroAssetsDir = path.join(ROOT, "_astro");
    const cssHrefs = existsSync(astroAssetsDir)
      ? readdirSync(astroAssetsDir)
          .filter((file) => file.endsWith(".css"))
          .sort()
          .map((file) => `/_astro/${file}`)
      : [];

    const html = buildHtml(articles, {
      siteTitle: SITE_TITLE,
      siteSubtitle: SITE_SUBTITLE,
      kicker: SITE_KICKER,
      tag: TAG,
      siteUrl: SITE_URL,
      githubUrl: GITHUB_URL,
      authorUrl: AUTHOR_URL,
      authorName: AUTHOR_NAME,
      licenseUrl: LICENSE_URL,
      parts: PDF_PARTS,
      cssHrefs,
    });

    mkdirSync(OUTPUT_DIR, { recursive: true });

    const tempHtmlPath = path.join(ROOT, "__pdf_render.html");
    writeFileSync(tempHtmlPath, html);

    const pdfPage = await browser.newPage();
    await pdfPage.setViewportSize({
      width: PRINTABLE_WIDTH,
      height: Math.round(((29.7 - 2 - 2) / 2.54) * 96),
    });

    try {
      await pdfPage.goto(`${origin}/__pdf_render.html`, {
        waitUntil: "networkidle",
        timeout: 120_000,
      });
      await pdfPage.evaluate(() => document.fonts.ready.then(() => undefined));
      await pdfPage.waitForTimeout(600);

      await pdfPage.evaluate(async () => {
        await Promise.all(
          Array.from(document.images).map((image) => {
            if (image.complete) return Promise.resolve();
            return new Promise<void>((resolve) => {
              image.addEventListener("load", () => resolve(), { once: true });
              image.addEventListener("error", () => resolve(), { once: true });
              setTimeout(resolve, 5_000);
            });
          }),
        );
      });

      await pdfPage.pdf({
        path: OUTPUT_PATH,
        format: "A4",
        printBackground: true,
        displayHeaderFooter: true,
        headerTemplate: "<div></div>",
        footerTemplate: `<div style="width:100%;text-align:center;color:#767d80;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:8pt;">
          - <span class="pageNumber"></span> -
        </div>`,
        margin: { top: "2cm", bottom: "2cm", left: "2cm", right: "2cm" },
      });
    } finally {
      await pdfPage.close();
      try {
        unlinkSync(tempHtmlPath);
      } catch {
        // 临时文件可能已经被清理
      }
    }

    const size = (statSync(OUTPUT_PATH).size / 1024 / 1024).toFixed(1);
    console.log(`\n✅ PDF saved: ${OUTPUT_PATH} (${size} MB)`);
  } finally {
    await browser.close();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

main().catch((error) => {
  console.error("\n❌ Fatal:", error);
  process.exit(1);
});
