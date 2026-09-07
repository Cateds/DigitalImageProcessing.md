import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { discover, naturalCompare, parseFrontmatter, routeForSource } from "./discover";
import { parseSiteConfig } from "../site.config";

const CONFIG = parseSiteConfig({
  site: {
    title: "DIP",
    language: "zh-CN",
    origin: "https://example.com",
    base: "/DIP",
  },
  content: { root: "docs", exclude: [] },
  outputs: { llms: false },
  nav: [{ text: "Home", link: "/" }],
  sidebar: [{ label: "Lectures", directory: "lectures" }],
});

const HOME = `---
title: 首页
description: Notes
template: splash
hero:
  title: DIP
---
Home
`;

function tempRepo(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "dip-site-"));
}

describe("discover", () => {
  test("missing automatic sidebar directory produces a homepage-only site", () => {
    const root = tempRepo();
    fs.mkdirSync(path.join(root, "docs"));
    fs.writeFileSync(path.join(root, "docs/index.md"), HOME);

    const discovery = discover(root, CONFIG);

    expect(discovery.documents).toHaveLength(1);
    expect(discovery.sections).toEqual([]);
  });

  test("automatic sidebar naturally orders markdown files", () => {
    const root = tempRepo();
    const lectures = path.join(root, "docs/lectures");
    fs.mkdirSync(lectures, { recursive: true });
    fs.writeFileSync(path.join(root, "docs/index.md"), HOME);
    fs.writeFileSync(path.join(lectures, "lec10.md"), "---\ntitle: Ten\n---\n");
    fs.writeFileSync(path.join(lectures, "lec2.md"), "---\ntitle: Two\n---\n");

    const discovery = discover(root, CONFIG);

    expect(discovery.documents).toHaveLength(3);
    expect(discovery.sections[0]?.documents).toEqual(["lectures/lec2.md", "lectures/lec10.md"]);
    expect(discovery.documents[1]?.route).toBe("/lectures/lec2/");
  });

  test("rejects orphan content pages", () => {
    const root = tempRepo();
    const lectures = path.join(root, "docs/lectures");
    fs.mkdirSync(lectures, { recursive: true });
    fs.writeFileSync(path.join(root, "docs/index.md"), HOME);
    fs.writeFileSync(path.join(lectures, "lec1.md"), "---\ntitle: One\n---\n");
    fs.writeFileSync(path.join(root, "docs/extra.md"), "---\ntitle: Extra\n---\n");

    expect(() => discover(root, CONFIG)).toThrow(/orphan content page/);
  });

  test("rejects duplicate sidebar membership", () => {
    const root = tempRepo();
    fs.mkdirSync(path.join(root, "docs/lectures"), { recursive: true });
    fs.writeFileSync(path.join(root, "docs/index.md"), HOME);
    fs.writeFileSync(path.join(root, "docs/lectures/lec1.md"), "---\ntitle: One\n---\n");
    const config = parseSiteConfig({
      ...CONFIG,
      sidebar: [
        { label: "A", directory: "lectures", items: ["lec1.md"] },
        { label: "B", directory: "lectures", items: ["lec1.md"] },
      ],
    });

    expect(() => discover(root, config)).toThrow(/belongs to both/);
  });
});

describe("routes and frontmatter", () => {
  test("derives clean directory routes", () => {
    expect(routeForSource("index.md")).toBe("/");
    expect(routeForSource("lectures/lec10.md")).toBe("/lectures/lec10/");
    expect(() => routeForSource("../lectures/lec1.md")).toThrow(/escapes/);
  });

  test("natural order places lecture two before ten", () => {
    expect(naturalCompare("lec2.md", "lec10.md")).toBeLessThan(0);
    expect(naturalCompare("Lec2.md", "lec10.md")).toBeLessThan(0);
  });

  test("parses typed frontmatter", () => {
    const { frontmatter, body } = parseFrontmatter(
      "---\ntitle: Test\ntemplate: splash\nhero:\n  title: Hero\n  actions:\n    - text: Start\n      link: /start\n---\n# Body\n",
    );
    expect(frontmatter.title).toBe("Test");
    expect(frontmatter.template).toBe("splash");
    expect(frontmatter.hero?.actions[0]?.text).toBe("Start");
    expect(body).toBe("# Body\n");
  });

  test("rejects frontmatter with no closing delimiter", () => {
    expect(() => parseFrontmatter("---\ntitle: Test\n")).toThrow(/closing delimiter/);
  });

  test("strips BOM before parsing", () => {
    const { frontmatter } = parseFrontmatter("\uFEFF---\ntitle: BOM\n---\n# Body");
    expect(frontmatter.title).toBe("BOM");
  });
});
