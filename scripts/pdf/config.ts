import siteConfig from "../../site.config";

/** Astro 静态构建输出目录 */
export const BUILD_DIR = "dist";
export const OUTPUT_DIR = "pdf-output";
export const OUTPUT_FILE = "DIP.pdf";

export const SITE_TITLE = siteConfig.subtitle || siteConfig.title;
export const SITE_SUBTITLE = siteConfig.title;
export const SITE_KICKER = "UESTC4035 · Digital Image Processing";
const repository = siteConfig.repository;
if (!repository) {
  throw new Error("site.config.ts must define repository to export the PDF.");
}

export const SITE_URL = `${siteConfig.origin.replace(/\/+$/, "")}/${repository.name}/`;
export const SITE_BASE = SITE_URL.replace(/\/+$/, "");
export const GITHUB_URL = `https://github.com/${repository.owner}/${repository.name}`;
export const AUTHOR_URL = "https://cateds.github.io/";
export const AUTHOR_NAME = "Cateds";
export const LICENSE_URL = "https://creativecommons.org/licenses/by-sa/4.0/";

export interface PDFPart {
  label: string;
  match: (pagePath: string) => boolean;
}

/** 分部：课程讲义、往年卷与公式 */
export const PDF_PARTS: PDFPart[] = [
  { label: "课程讲义", match: (pagePath) => pagePath.startsWith("/lectures/") },
  { label: "往年卷与汇总", match: (pagePath) => pagePath.startsWith("/papers/") },
];

/** 不纳入 PDF 导出的页面 */
export const SKIP_PAGES = new Set<string>(["/"]);

export function partIndexOf(pagePath: string): number {
  return PDF_PARTS.findIndex((part) => part.match(pagePath));
}

export function partLabelOf(pagePath: string): string {
  const index = partIndexOf(pagePath);
  return index === -1 ? "其他" : PDF_PARTS[index].label;
}
