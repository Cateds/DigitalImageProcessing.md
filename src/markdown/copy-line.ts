import type { Html, Root } from "mdast";
import { toString } from "mdast-util-to-string";
import { SKIP, visit } from "unist-util-visit";

type DirectiveNode = {
  type: string;
  name?: string;
  children?: unknown[];
  data?: unknown;
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Render a `:::copy` container directive as a single-line value with a copy
 * button:
 *
 *     :::copy
 *     https://example.com/feed.xml
 *     :::
 */
export function remarkCopyLine() {
  return (tree: Root) => {
    visit(tree, (node, index, parent) => {
      const directive = node as unknown as DirectiveNode;
      if (
        directive.type !== "containerDirective" ||
        directive.name !== "copy" ||
        index === undefined ||
        !parent
      ) {
        return;
      }

      const value = toString(node as never).trim();
      const html: Html = {
        type: "html",
        value: `<div class="copy-line"><code class="copy-line-value">${escapeHtml(value)}</code><button type="button" class="copy-line-button" data-copy-line aria-label="复制"><span class="copy-line-icon" aria-hidden="true"></span><span class="copy-line-label">复制</span></button></div>`,
      };
      (parent.children as unknown[])[index] = html;
      return SKIP;
    });
  };
}
