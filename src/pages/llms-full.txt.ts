import { getCollection } from "astro:content";
import { getImage } from "astro:assets";
import type { ImageMetadata } from "astro";
import siteConfig from "../../site.config";
import { createDocumentGraph } from "../lib/documents";
import { createLlmsFull, type LlmsImageMap } from "../lib/llms";

export const prerender = true;

const docImages = import.meta.glob<ImageMetadata>("/docs/**/*.{avif,gif,jpeg,jpg,png,webp}", {
  eager: true,
  import: "default",
});

async function imageMap(): Promise<LlmsImageMap> {
  const entries = await Promise.all(
    Object.entries(docImages).map(async ([key, image]) => {
      const optimized = await getImage({ src: image });
      return [key, { src: optimized.src }] as const;
    }),
  );
  return Object.fromEntries(entries);
}

export async function GET() {
  const entries = await getCollection("docs");
  const graph = createDocumentGraph(entries, siteConfig);
  const content = createLlmsFull(graph, siteConfig, await imageMap());
  return new Response(content, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
