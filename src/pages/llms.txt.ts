import { getCollection } from "astro:content";
import siteConfig from "../../site.config";
import { createDocumentGraph } from "../lib/documents";
import { createLlmsIndex } from "../lib/llms";

export const prerender = true;

export async function GET() {
  const entries = await getCollection("docs");
  const graph = createDocumentGraph(entries, siteConfig);
  const content = createLlmsIndex(graph, siteConfig, import.meta.env.BASE_URL);
  return new Response(content, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
