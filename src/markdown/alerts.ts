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
      if (first?.type !== "paragraph") return;
      const firstChild = first.children[0];
      if (firstChild?.type !== "text") return;

      const lines = firstChild.value.split(/\r?\n/);
      const marker = lines[0]?.trim().toUpperCase() ?? "";
      const type = ALERTS[marker];
      if (!type) return;

      const remainder = lines.slice(1).join("\n").replace(/^\s+/, "");
      if (remainder) {
        firstChild.value = remainder;
      } else if (first.children.length > 1) {
        first.children.shift();
        if (first.children[0]?.type === "break") {
          first.children.shift();
        }
      } else {
        node.children.shift();
      }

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
