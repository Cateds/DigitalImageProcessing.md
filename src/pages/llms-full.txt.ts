import { getCollection } from "astro:content";
import siteConfig from "../../site.config";
import { createDocImageMap } from "../lib/doc-images";
import { createDocumentGraph } from "../lib/documents";
import { createLlmsFull } from "../lib/llms";

export const prerender = true;

export async function GET() {
  const entries = await getCollection("docs");
  const graph = createDocumentGraph(entries, siteConfig);
  const content = createLlmsFull(graph, siteConfig, await createDocImageMap());
  return new Response(content, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
