import { getImage } from "astro:assets";
import type { ImageMetadata } from "astro";
import type { LlmsImageMap } from "./llms";

const docImages = import.meta.glob<ImageMetadata>("/docs/**/*.{avif,gif,jpeg,jpg,png,webp}", {
  eager: true,
  import: "default",
});

export async function createDocImageMap(): Promise<LlmsImageMap> {
  const entries = await Promise.all(
    Object.entries(docImages).map(async ([key, image]) => {
      const optimized = await getImage({ src: image });
      return [key, { src: optimized.src }] as const;
    }),
  );
  return Object.fromEntries(entries);
}
