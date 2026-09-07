import { describe, expect, test } from "bun:test";

import { parseSiteConfig, normalizeBase } from "../site.config";

const VALID = {
  site: {
    title: "DIP",
    language: "zh-CN",
    origin: "https://example.com",
    base: "DIP/",
  },
  content: { root: "docs", exclude: ["superpowers/**"] },
  outputs: { llms: true },
  nav: [{ text: "Home", link: "/" }],
};

describe("site config", () => {
  test("parses and normalizes valid config", () => {
    const config = parseSiteConfig(VALID);
    expect(config.site.base).toBe("/DIP");
    expect(config.nav[0]?.link).toBe("/");
  });

  test("rejects parent content root", () => {
    const source = {
      ...VALID,
      content: { root: "../docs", exclude: ["superpowers/**"] },
    };
    expect(() => parseSiteConfig(source)).toThrow(/content\.root/);
  });

  test("permits homepage-only sites", () => {
    const config = parseSiteConfig({ ...VALID, sidebar: [] });
    expect(config.sidebar).toEqual([]);
  });

  test("rejects root base", () => {
    const source = { ...VALID, site: { ...VALID.site, base: "/" } };
    expect(() => parseSiteConfig(source)).toThrow(/site\.base/);
  });

  test("rejects base with query or fragment", () => {
    expect(() => normalizeBase("DIP?x")).toThrow(/query or fragment/);
    expect(() => normalizeBase("DIP#frag")).toThrow(/query or fragment/);
  });

  test("requires at least one nav item", () => {
    const source = { ...VALID, nav: [] };
    expect(() => parseSiteConfig(source)).toThrow(/nav item/);
  });

  test("requires https for external nav links", () => {
    const source = {
      ...VALID,
      nav: [{ text: "Bad", link: "http://example.com", external: true }],
    };
    expect(() => parseSiteConfig(source)).toThrow(/https/);
  });

  test("requires root-relative internal nav links", () => {
    const source = {
      ...VALID,
      nav: [{ text: "Bad", link: "example.com" }],
    };
    expect(() => parseSiteConfig(source)).toThrow(/root-relative/);
  });

  test("rejects non-markdown explicit sidebar items", () => {
    const source = {
      ...VALID,
      sidebar: [{ label: "L", directory: "lectures", items: ["a.txt"] }],
    };
    expect(() => parseSiteConfig(source)).toThrow(/Markdown/);
  });
});
