// GitHub-style blockquote alerts: "> [!TIP]" -> div.markdown-alert.
// Matches the previous comrak alerts output (title = capitalized type).
import type { Blockquote, Paragraph, Root } from "mdast";
import { visit } from "unist-util-visit";

const ALERTS: Record<string, string> = {
  "[!NOTE]": "Note",
  "[!TIP]": "Tip",
  "[!IMPORTANT]": "Important",
  "[!WARNING]": "Warning",
  "[!CAUTION]": "Caution",
};

export function remarkAlerts() {
  return (tree: Root) => {
    visit(tree, "blockquote", (node: Blockquote) => {
      const first = node.children[0];
      if (first?.type !== "paragraph") {
        return;
      }
      const marker = first.children[0];
      if (marker?.type !== "text") {
        return;
      }
      const type = ALERTS[marker.value.trim().toUpperCase()];
      if (type === undefined) {
        return;
      }
      node.children.shift();
      node.data = {
        hName: "div",
        hProperties: {
          className: ["markdown-alert", `markdown-alert-${type.toLowerCase()}`],
        },
      };
      const title: Paragraph = {
        type: "paragraph",
        children: [{ type: "text", value: type }],
        data: { hProperties: { className: ["markdown-alert-title"] } },
      };
      node.children.unshift(title);
    });
  };
}
