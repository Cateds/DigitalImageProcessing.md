// Markdown link/image destination rewriting. Mirror of rewrite_url in the
// previous markdown.rs: relative targets become {base}-prefixed public URLs,
// .md targets become page routes, fragments are validated, assets collected.
import fs from "node:fs";
import path from "node:path";

export interface LinkCatalog {
  contentRoot: string;
  base: string;
  routeBySource: Map<string, string>;
  headingsByRoute: Map<string, Set<string>>;
}

export interface RewrittenUrl {
  url: string;
  asset?: string;
}

export function rewriteUrl(
  original: string,
  relativePath: string,
  catalog: LinkCatalog,
  image: boolean,
): RewrittenUrl {
  if (original.length === 0) {
    throw new Error("URL must not be empty");
  }
  if (original.startsWith("//") || hasScheme(original)) {
    if (original.toLowerCase().startsWith("javascript:")) {
      throw new Error("javascript URLs are not allowed");
    }
    return { url: original };
  }

  const [withoutFragment, fragment] = splitOnce(original, "#");
  const [rawPath, query] = splitOnce(withoutFragment, "?");
  // remark percent-encodes non-ASCII destinations; decode for catalog
  // lookups while keeping the query string verbatim.
  const pathPart = decodePercent(rawPath);

  const currentRoute = catalog.routeBySource.get(relativePath);
  if (currentRoute === undefined) {
    throw new Error("current page is missing from link catalog");
  }
  let targetRoute: string | undefined;
  let asset: string | undefined;
  let publicPath: string;

  if (pathPart === "") {
    targetRoute = currentRoute;
    publicPath = `${catalog.base}${currentRoute}`;
  } else {
    const pathWithoutBase = pathPart.startsWith(catalog.base)
      ? pathPart.slice(catalog.base.length)
      : pathPart;
    const rootRelative = pathWithoutBase.startsWith("/");
    const cleanPath = rootRelative
      ? normalizeRelative(pathWithoutBase.replace(/^\/+/, ""))
      : normalizeRelative(joinPosix(parentOf(relativePath), pathWithoutBase));

    if (cleanPath.endsWith(".md")) {
      const route = catalog.routeBySource.get(cleanPath);
      if (route === undefined) {
        throw new Error(`missing Markdown target ${cleanPath}`);
      }
      publicPath = `${catalog.base}${route}`;
      targetRoute = route;
    } else {
      const routeCandidate = cleanPath === "" ? "/" : `/${cleanPath.replace(/^\/+|\/+$/g, "")}/`;
      if (catalog.headingsByRoute.has(routeCandidate)) {
        publicPath = `${catalog.base}${routeCandidate}`;
        targetRoute = routeCandidate;
      } else if (cleanPath === "llms.txt" || cleanPath === "llms-full.txt") {
        publicPath = `${catalog.base}/${cleanPath}`;
      } else {
        if (!fs.existsSync(path.join(catalog.contentRoot, cleanPath))) {
          throw new Error(`missing local asset ${cleanPath}`);
        }
        publicPath = `${catalog.base}/${cleanPath}`;
        asset = cleanPath;
      }
    }
  }

  if (image && targetRoute !== undefined) {
    throw new Error("images must reference an asset, not a page");
  }

  let rewritten = publicPath;
  if (query !== undefined) {
    rewritten += `?${query}`;
  }
  if (fragment !== undefined) {
    if (fragment === "") {
      throw new Error("empty fragments are not allowed");
    }
    if (targetRoute !== undefined) {
      const normalized = decodePercent(fragment).normalize("NFKC");
      const headings = catalog.headingsByRoute.get(targetRoute);
      if (headings === undefined) {
        throw new Error("target route has no heading catalog");
      }
      if (!headings.has(normalized)) {
        throw new Error(`missing fragment '#${fragment}' on ${targetRoute}`);
      }
      rewritten += `#${normalized}`;
    } else {
      rewritten += `#${fragment}`;
    }
  }

  return { url: rewritten, asset };
}

export function hasScheme(url: string): boolean {
  const separator = url.indexOf(":");
  if (separator === -1) {
    return false;
  }
  const scheme = url.slice(0, separator);
  return (
    scheme.length > 0 &&
    [...scheme].every((character, index) =>
      index === 0 ? /[a-zA-Z]/.test(character) : /[a-zA-Z0-9+.-]/.test(character),
    )
  );
}

export function normalizeRelative(value: string): string {
  const out: string[] = [];
  for (const part of value.split("/")) {
    if (part === "" || part === ".") {
      continue;
    }
    if (part === "..") {
      if (out.length === 0) {
        throw new Error("path escapes the content root");
      }
      out.pop();
      continue;
    }
    out.push(part);
  }
  return out.join("/");
}

function joinPosix(...parts: string[]): string {
  return parts
    .filter((part) => part.length > 0)
    .join("/")
    .replace(/\/+/g, "/");
}

function parentOf(relativePath: string): string {
  const index = relativePath.lastIndexOf("/");
  return index === -1 ? "" : relativePath.slice(0, index);
}

function splitOnce(value: string, separator: string): [string, string | undefined] {
  const index = value.indexOf(separator);
  if (index === -1) {
    return [value, undefined];
  }
  return [value.slice(0, index), value.slice(index + separator.length)];
}

function decodePercent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
