import path from "node:path";
import { getCollection } from "astro:content";
import siteConfig from "../../site.config";
import { createDocImageMap } from "../lib/doc-images";
import { createDocumentGraph } from "../lib/documents";
import { syncMathImages } from "../lib/math-images";
import { createRssXml } from "../lib/rss";

export const prerender = true;

export async function GET() {
  if (import.meta.env.DEV) {
    await syncMathImages({
      contentDir: path.resolve(process.cwd(), "docs"),
      outDir: path.resolve(process.cwd(), "public", "math"),
    });
  }

  const entries = await getCollection("docs");
  const graph = createDocumentGraph(entries, siteConfig);
  const xml = await createRssXml(graph, siteConfig, await createDocImageMap());

  return new Response(xml, {
    headers: {
      // `application/xml` lets Firefox/Zen render the feed with its XML viewer
      // instead of handing `application/rss+xml` to a (possibly missing) feed
      // handler or downloading it. The <link rel="alternate"> type is unchanged.
      "content-type": "application/xml; charset=utf-8",
      "content-disposition": 'inline; filename="rss.xml"',
    },
  });
}
