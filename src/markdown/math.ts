import type { Element, ElementContent, Root } from "hast";
import { fromHtml } from "hast-util-from-html";
import { toText } from "hast-util-to-text";
import temml from "temml";
import { visitParents } from "unist-util-visit-parents";

type RenderTarget = {
  parent: Element | Root;
  scope: Element;
  tex: string;
  display: boolean;
  inHeading: boolean;
};

const renderCache = new Map<string, string>();

function renderMath(tex: string, display: boolean, annotate: boolean) {
  const key = `${display ? "d" : "i"}:${annotate ? "a" : "n"}:${tex}`;
  const cached = renderCache.get(key);
  if (cached !== undefined) return cached;

  const html = temml.renderToString(tex, {
    displayMode: display,
    annotate,
    throwOnError: true,
    strict: false,
    trust: true,
    macros: {
      degree: "{^\\circ}",
    },
  });
  renderCache.set(key, html);
  return html;
}

function wrapMath(
  tex: string,
  display: boolean,
  html: string,
  inHeading: boolean,
): ElementContent[] {
  const rendered = fromHtml(html, { fragment: true }).children as ElementContent[];
  // Astro derives heading ids and TOC labels from the concatenated text nodes.
  // Inside headings, keep only the visible MathML text so the hidden TeX source
  // and annotation do not leak into the slug or outline.
  const source: Element | null = inHeading
    ? null
    : {
        type: "element",
        tagName: "span",
        properties: {
          className: ["math-source"],
          ariaHidden: "true",
        },
        children: [{ type: "text", value: display ? `$$${tex}$$` : `$${tex}$` }],
      };
  const wrapper: Element = {
    type: "element",
    tagName: display ? "div" : "span",
    properties: {
      className: [display ? "math-display" : "math-inline"],
    },
    children: source ? [source, ...rendered] : rendered,
  };
  return [wrapper];
}

/**
 * Render Markdown math to native MathML at build time. JBM Math is an
 * OpenType MATH font, so the browser can lay it out directly without
 * MathJax's font-specific glyph data.
 */
export function rehypeMath() {
  return (tree: Root) => {
    const targets: RenderTarget[] = [];

    visitParents(tree, "element", (element, parents) => {
      const classes = Array.isArray(element.properties.className)
        ? element.properties.className
        : [];
      const languageMath = classes.includes("language-math");
      const mathDisplay = classes.includes("math-display");
      const mathInline = classes.includes("math-inline");
      if (!languageMath && !mathDisplay && !mathInline) return;

      let parent = parents.at(-1) as Element | Root | undefined;
      let scope = element;
      let display = mathDisplay;

      if (
        element.tagName === "code" &&
        languageMath &&
        parent?.type === "element" &&
        parent.tagName === "pre"
      ) {
        scope = parent;
        parent = parents.at(-2) as Element | Root | undefined;
        display = true;
      }
      if (!parent) return;

      const inHeading = parents.some(
        (node) =>
          node.type === "element" &&
          node.tagName.length === 2 &&
          node.tagName[0] === "h" &&
          node.tagName[1] >= "1" &&
          node.tagName[1] <= "6",
      );

      targets.push({
        parent,
        scope,
        tex: toText(scope, { whitespace: "pre" }),
        display,
        inHeading,
      });
    });

    for (const target of targets) {
      const html = renderMath(target.tex, target.display, !target.inHeading);
      const replacement = wrapMath(
        target.tex,
        target.display,
        html,
        target.inHeading,
      );
      const children = target.parent.children as ElementContent[];
      const childIndex = children.indexOf(target.scope);
      if (childIndex < 0) continue;
      children.splice(childIndex, 1, ...replacement);
    }
  };
}
