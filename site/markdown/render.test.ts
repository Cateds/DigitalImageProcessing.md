import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import type { SourceDocument } from "../discover";
import type { Frontmatter } from "../discover";
import type { LinkCatalog } from "./rewrite";
import { analyze, canonicalizeMarkdownLinks, extractHeadings, render } from "./render";

function document(body: string, options?: Partial<SourceDocument>): SourceDocument {
  return {
    sourcePath: "/repo/docs/guide/current.md",
    relativePath: "guide/current.md",
    route: "/guide/current/",
    original: body,
    body,
    frontmatter: {} as Frontmatter,
    ...options,
  };
}

describe("heading slugs", () => {
  test("normalize compatibility characters and deduplicate", () => {
    const headings = extractHeadings("## ⾦属\n## 金属\n");
    expect(headings.map((heading) => heading.id)).toEqual(["金属", "金属-1"]);
  });

  test("renders stable heading anchors", () => {
    const doc = document("# 标题\n## ⾦属\n");
    const analysis = analyze(doc, undefined);
    const catalog = catalogFor(doc);
    const html = render(doc, analysis, catalog).html;
    expect(html).toContain('<h2 id="金属"><a');
    expect(html).toContain('class="heading-anchor"');
  });
});

describe("math", () => {
  test("renders inline and display math with KaTeX", () => {
    const doc = document("公式 $x^2 + y^2$ 与 $$\n\\frac{a}{b}\n$$\n");
    const analysis = analyze(doc, undefined);
    const html = render(doc, analysis, catalogFor(doc)).html;
    expect(html).toContain('class="katex"');
    expect(html).toContain("katex-display");
  });
});

describe("alerts", () => {
  test("renders blockquote alerts like the previous comrak output", () => {
    const doc = document("> [!TIP]\n>\n> 提示内容\n");
    const analysis = analyze(doc, undefined);
    const html = render(doc, analysis, catalogFor(doc)).html;
    expect(html).toContain('<div class="markdown-alert markdown-alert-tip">');
    expect(html).toContain('<p class="markdown-alert-title">Tip</p>');
    expect(html).not.toContain("[!TIP]");
  });
});

describe("render", () => {
  test("adds an h1 when the page has none", () => {
    const doc = document("正文内容\n");
    const analysis = analyze(doc, undefined);
    const html = render(doc, analysis, catalogFor(doc)).html;
    expect(html).toMatch(/^<h1>current<\/h1>\n/);
  });

  test("rewrites local links and images with the base prefix", () => {
    const makeDoc = () =>
      document("![图](assets/plot.png)\n", {
        relativePath: "guide/current.md",
        route: "/guide/current/",
      });
    const doc = makeDoc();
    const root = tempDir();
    fs.mkdirSync(path.join(root, "guide/assets"), { recursive: true });
    fs.writeFileSync(path.join(root, "guide/assets/plot.png"), "png");
    const analysis = analyze(doc, undefined);
    const rendered = render(doc, analysis, catalogFor(doc, root)).html;
    expect(rendered).toContain('src="/repo/guide/assets/plot.png"');
  });
});

describe("canonicalize", () => {
  test("canonicalizes local markdown destinations without reformatting source", () => {
    const root = tempDir();
    const contentRoot = path.join(root, "docs");
    fs.mkdirSync(path.join(contentRoot, "guide/assets"), { recursive: true });
    fs.writeFileSync(path.join(contentRoot, "guide/assets/plot.png"), "png");

    const body = [
      '前言 [目标](../target.md#目标) 与 [带标题](<../target.md> "标题")。',
      "",
      '![图](assets/plot.png "plot")',
      "",
      "[本页](#本节) [索引](../llms.txt) [外链](https://example.org/a)",
      "",
      "[引用链接][目标引用]",
      "",
      '[目标引用]: ../target.md#目标 "标题"',
      "",
      "`![代码](assets/plot.png)`",
      "",
      "$x=[not-a-link](assets/plot.png)$",
      "",
    ].join("\n");

    const source = document(body, {
      sourcePath: path.join(contentRoot, "guide/current.md"),
      relativePath: "guide/current.md",
      route: "/guide/current/",
    });
    const catalog: LinkCatalog = {
      contentRoot,
      base: "/repo",
      routeBySource: new Map([
        ["guide/current.md", "/guide/current/"],
        ["target.md", "/target/"],
      ]),
      headingsByRoute: new Map([
        ["/guide/current/", new Set(["本节"])],
        ["/target/", new Set(["目标"])],
      ]),
    };

    const canonical = canonicalizeMarkdownLinks(source, catalog, "https://docs.example/");

    expect(canonical).toBe(
      [
        '前言 [目标](https://docs.example/repo/target/#目标) 与 [带标题](<https://docs.example/repo/target/> "标题")。',
        "",
        '![图](https://docs.example/repo/guide/assets/plot.png "plot")',
        "",
        "[本页](https://docs.example/repo/guide/current/#本节) [索引](https://docs.example/repo/llms.txt) [外链](https://example.org/a)",
        "",
        "[引用链接][目标引用]",
        "",
        '[目标引用]: https://docs.example/repo/target/#目标 "标题"',
        "",
        "`![代码](assets/plot.png)`",
        "",
        "$x=[not-a-link](assets/plot.png)$",
        "",
      ].join("\n"),
    );
  });
});

function catalogFor(doc: SourceDocument, contentRoot?: string): LinkCatalog {
  return {
    contentRoot: contentRoot ?? tempDir(),
    base: "/repo",
    routeBySource: new Map([[doc.relativePath, doc.route]]),
    headingsByRoute: new Map([[doc.route, new Set()]]),
  };
}

function tempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "dip-md-"));
}
