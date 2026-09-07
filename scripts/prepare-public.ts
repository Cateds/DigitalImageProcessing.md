// Copies static CSS into public/assets (served as-is by Vite, both dev and
// build): the site stylesheet and KaTeX styles + fonts.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dir, "..");
const assetDir = path.join(root, "public", "assets");
const katexDir = path.join(assetDir, "katex");
const katexDist = path.join(root, "node_modules", "katex", "dist");

fs.mkdirSync(katexDir, { recursive: true });
fs.copyFileSync(path.join(root, "style", "main.css"), path.join(assetDir, "main.css"));
fs.copyFileSync(path.join(katexDist, "katex.min.css"), path.join(katexDir, "katex.min.css"));
fs.cpSync(path.join(katexDist, "fonts"), path.join(katexDir, "fonts"), { recursive: true });
console.log("public assets ready");
